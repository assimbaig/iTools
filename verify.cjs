const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const sandbox = {TextEncoder,TextDecoder,btoa,atob};
const catalog = vm.runInNewContext(readFileSync(__dirname+'/tools.js','utf8')+'\ncatalog',sandbox);
const samples = [
  [[15,200,30],[100,110,'10 %'],[1,4,'25 %'],[8,12,'2 : 3'],[2,6,5,15],[9,3],[-8,-2],[2,3,8],[13,5,3],[1.234,2,'1.23']],
  [[1,'ft','mm','304.8 mm'],[1,'acre','m²','4,046.856422 m²'],[1,'m³','L','1,000 L'],[1,'kg','g','1,000 g'],[36,'km/h','m/s','10 m/s'],[2,'hour','minute','120 minute'],[1,'KiB','B','1,024 B'],[180,'degrees','turns','0.5 turns'],[1,'Wh','J','3,600 J'],[32,'°F','°C','0 °C']],
  [['Two words','2 words · 9 characters'],['a b','3 characters including spaces · 2 excluding whitespace'],['abc','ABC'],['ABC','abc'],['a\n\nb','a\nb'],['a\na\nb','a\nb'],['b\na','a\nb'],['a\nb','b\na'],[' a   b ','a b'],['one two',2,'1 min']],
  [[100,75,'25 %'],[50,75,'50 %'],[60,25,80],[60,25,75],[100,25,'Final price 75 · Savings 25'],[100,15,114.99999999999999],[115,15,100.00000000000001],[100,15,5,'10 units'],[10,2,12,4,'A 5 per unit · B 3 per unit'],[90,3,'30 per person']],
  [[5,4,150,'3 m³'],[12,10,2,'17.75628168 kg'],[10,500,500,10,'44 tiles'],[20,10,2,'4 L'],[12,250,100,'480 bricks'],[5,4,2,'40 m³'],[22,10,'3 trips'],[10,2,10,'6 cartons'],[3,4,'5 m'],[100,5,'5 %']],
  [[3,4,12],[3,4,14],[1,Math.PI],[1,2*Math.PI],[3,4,6],[2,4,3,9],[1,2,2*Math.PI],[1,4/3*Math.PI],[1,3,Math.PI],[1,2,2,3]],
  [['2024-02-28','2024-03-01','2 days'],['2024-02-28',1,'2024-02-29'],['2024-03-01',1,'2024-02-29'],['2024-02-29','Thursday'],['2024-03-01',61],['2024-12-30','1 days'],['1970-01-02','86400'],[86400,'1970-01-02'],[1,15,'75 min'],[75,'1 h 15 min']],
  [['1 2 3',6],['1 2 3',2],['1 2 6 7',4],['1 2 3',1],['1 2 3',3],['1 2 3',2],['1 2 3',2/3],['1 2 3',Math.sqrt(2/3)],['1 2 3',1],['1 2 2 3','2']],
  [['{"a":1}','{\n  "a": 1\n}'],['{"a": 1}','{"a":1}'],['a b','a%20b'],['a%20b','a b'],['✓','4pyT'],['4pyT','✓'],['Café Test','cafe-test'],['<a>','&lt;a&gt;'],['42','101010'],['101010','42']],
  [['#a02','rgb(170, 0, 34)'],[170,0,34,'#AA0022'],['#123456','#EDCBA9'],['#FFFFFF','#FFFFFF'],['#000',100,'#FFFFFF'],['#FFF',100,'#000000'],['#000','#FFF',50,'#808080'],['#000','#FFF','21 : 1'],['#000','#FFFFFF'],[200,100,600,'300 new height, in the same units']]
].flat();
assert.equal(catalog.length,100);
assert.equal(new Set(catalog.map(tool=>tool.slug)).size,100);
const counts = Object.values(Object.fromEntries([...new Set(catalog.map(tool=>tool.category))].map(name=>[name,catalog.filter(tool=>tool.category===name).length])));
assert.deepEqual(counts,Array(10).fill(10));
assert.equal(samples.length,100);
for (const [index,tool] of catalog.entries()) {
  const args = samples[index].slice(0,-1);
  assert.equal(args.length,tool.fields.length,tool.name);
  const expected = samples[index].at(-1);
  const actual = tool.calculate(...args);
  if (typeof expected === 'number') assert.ok(Math.abs(actual-expected)<1e-9,tool.name+': '+actual);
  else assert.equal(actual,expected,tool.name);
}
for (const [slug,args] of [['fraction-to-percentage',[1,0]],['rebar-weight-calculator',[12,10,1.5]],['sample-standard-deviation',['3']],['temperature-converter',[-1,'K','°C']],['binary-to-decimal',['2']],['rgb-to-hex',[256,0,0]]]) {
  assert.throws(()=>catalog.find(tool=>tool.slug===slug).calculate(...args),undefined,slug);
}
console.log('100 tools across 10 categories verified against sample outputs. Six invalid-input checks passed.');

const fallback = vm.runInNewContext(
  readFileSync(__dirname+'/tools.js','utf8')+'\ncatalog',
  {...sandbox,Intl:{NumberFormat:Intl.NumberFormat}}
);
assert.equal(fallback.length,catalog.length);
assert.equal(fallback.find(tool=>tool.slug==='word-counter').calculate("Don't count punctuation!"),"3 words · 24 characters");
