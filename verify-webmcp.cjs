const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = name => fs.readFileSync(__dirname + '/' + name, 'utf8');
const catalogFiles = ['tools.js','expansion.js','document-catalog.js','currency.js','keypad.js','guide-links.js'];
const data = catalogFiles.map(read).join('\n');
const source = read('tool-discovery.js')+'\n'+read('webmcp.js');

async function testContext(which, withCatalog = true, failFirst = false) {
  const tools = [];
  const notices = [];
  const otherTools = [];
  let ready;
  const api = {
    registerTool(tool) { tools.push(tool); },
    waitForToolsUntil(promise) { ready = promise; }
  };
  const other = {registerTool(tool) { otherTools.push(tool); }};
  const requests = [];
  const context = vm.createContext({
    document: {
      modelContext: which === 'document' ? api : which === 'navigator' ? {} : undefined,
      createElement() { return {remove() {}}; },
      head: {append(script) {
        const file = script.src.split('?')[0].slice(1);
        requests.push(file);
        if (failFirst && requests.length === 1) script.onerror();
        else {
          vm.runInContext(read(file),context);
          script.onload();
        }
      }}
    },
    navigator: {modelContext: which === 'navigator' ? api : which === 'document' ? other : undefined},
    Blob, URL, TextEncoder, TextDecoder, atob, btoa, setTimeout, clearTimeout,
    console: {warn(...args) { notices.push(args); }}
  });
  vm.runInContext((withCatalog ? data + '\n' : '') + source,context);
  await ready;
  assert.equal(notices.length, 0);
  assert.equal(otherTools.length, 0, 'Do not register on both APIs');
  assert.equal(requests.length, 0, 'No catalog fetch when registering');
  return {tools, requests};
}

(async () => {
  for (const adapter of ['document','navigator']) {
    const {tools} = await testContext(adapter);
    assert.deepEqual(tools.map(tool => tool.name), ['search_itools_catalog','calculate_percentage']);
    for (const tool of tools) {
      assert.ok(tool.description);
      assert.equal(tool.inputSchema.type, 'object');
    }
    assert.equal((await tools[0].execute({query:'BOQ'})).matches[0].url, 'https://itools.live/boq.html');
    assert.equal(tools[1].execute({percentage:15,value:200}).result, 30);
    assert.throws(() => tools[1].execute({percentage:'15',value:200}), /finite numbers/);
  }
  assert.equal((await testContext('unsupported')).tools.length, 0);
  const {tools:[search], requests} = await testContext('document', false);
  const [first, second] = await Promise.all([
    search.execute({query:'live currency'}), search.execute({query:'scanned pdf'})
  ]);
  assert.equal(first.matches[0].url,'https://itools.live/directory.html#live-currency-converter');
  assert.equal(second.matches[0].url,'https://itools.live/tools/scanned-pdf-to-text-ocr.html');
  assert.deepEqual(requests,catalogFiles);
  const {tools:[retry]} = await testContext('document',false,true);
  await assert.rejects(retry.execute({query:'BOQ'}), /catalog could not load/);
  assert.equal((await retry.execute({query:'BOQ'})).matches[0].url,'https://itools.live/boq.html');
  console.log('WebMCP registration, tool execution, legacy fallback, and unsupported browser checks passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
