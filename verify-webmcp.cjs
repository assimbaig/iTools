const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = name => fs.readFileSync(__dirname + '/' + name, 'utf8');
const data = ['tools.js','expansion.js','document-catalog.js','currency.js','keypad.js'].map(read).join('\n');
const source = read('webmcp.js');

async function testContext(which, withCatalog = true) {
  const tools = [];
  const notices = [];
  const otherTools = [];
  let ready;
  const api = {
    registerTool(tool) { tools.push(tool); },
    waitForToolsUntil(promise) { ready = promise; }
  };
  const other = {registerTool(tool) { otherTools.push(tool); }};
  vm.runInNewContext((withCatalog ? data + '\n' : '') + source, {
    document: {modelContext: which === 'document' ? api : which === 'navigator' ? {} : undefined},
    navigator: {modelContext: which === 'navigator' ? api : which === 'document' ? other : undefined},
    Blob, URL, TextEncoder, TextDecoder, atob, btoa,
    console: {warn(...args) { notices.push(args); }}
  });
  await ready;
  assert.equal(notices.length, 0);
  assert.equal(otherTools.length, 0, 'Do not register on both APIs');
  return tools;
}

(async () => {
  for (const adapter of ['document','navigator']) {
    const tools = await testContext(adapter);
    assert.deepEqual(tools.map(tool => tool.name), ['search_itools_catalog','calculate_percentage']);
    for (const tool of tools) {
      assert.ok(tool.description);
      assert.equal(tool.inputSchema.type, 'object');
    }
    assert.equal(tools[0].execute({query:'BOQ'}).matches[0].url, 'https://itools.live/boq.html');
    assert.equal(tools[1].execute({percentage:15,value:200}).result, 30);
    assert.throws(() => tools[1].execute({percentage:'15',value:200}), /finite numbers/);
  }
  assert.equal((await testContext('unsupported')).length, 0);
  const [search] = await testContext('document', false);
  assert.throws(() => search.execute({query:'BOQ'}), /catalog could not load/);
  console.log('WebMCP registration, tool execution, legacy fallback, and unsupported browser checks passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
