const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = name => fs.readFileSync(__dirname+'/'+name,'utf8');
const sources = ['tools.js','expansion.js','document-catalog.js','currency.js','keypad.js'];
const catalog = vm.runInNewContext(sources.map(read).join('\n')+'\ncatalog');
const categories = [...new Set(catalog.map(tool=>tool.category))].sort();
const slugs = new Set(catalog.map(tool=>tool.slug));
const hubs = ['engineering','documents','calculators','converters','everyday'];
const home = read('index.html');
const all = read('directory.html');
const links = text => [...text.matchAll(/\bhref="([^"]+)"/g)].map(match=>match[1]);
const localUrl = href => new URL(href,'https://itools.live/');
const pages = Object.fromEntries(hubs.map(hub => [hub,read(hub+'.html')]));

assert.equal(home.includes('<dd>'+catalog.length.toLocaleString('en-US')+'</dd>'),true);
assert.equal(home.includes('<dd>'+categories.length+'</dd>'),true);
assert.ok(links(home).includes('/directory.html'));
assert.ok(!sources.some(file=>home.includes('src="/'+file) || home.includes('src="./'+file)));
const linkedCategories = [];
for (const [hub,html] of Object.entries(pages)) {
  assert.ok(links(home).includes('/'+hub+'.html'),hub);
  for (const href of links(html)) {
    const url = localUrl(href);
    const category = url.searchParams.get('category');
    if (url.pathname === '/directory.html' && category) linkedCategories.push(category);
  }
}
assert.deepEqual([...new Set(linkedCategories)].sort(),categories);
for (const html of [home,all,...Object.values(pages)]) {
  for (const href of links(html).filter(href=>href.startsWith('/directory.html#'))) {
    assert.ok(slugs.has(localUrl(href).hash.slice(1)),href);
  }
}
console.log('All 21 categories are discoverable from the homepage collections. Counts and featured tool links match the catalog.');
