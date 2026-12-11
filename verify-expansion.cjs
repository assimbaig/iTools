const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = ['tools.js','expansion.js','documents.js','document-catalog.js','currency.js','keypad.js'].map(name=>fs.readFileSync(__dirname+'/'+name,'utf8')).join('\n');
const {catalog,expandedCalculators,formulaChecks,readCsv,evaluateExpression,currencyConversion} = vm.runInNewContext(source+'\n({catalog,expandedCalculators,formulaChecks,readCsv,evaluateExpression,currencyConversion})',{Blob,TextEncoder,TextDecoder,atob,btoa,loadToolScript:async()=>{}});
const units = expandedCalculators.filter(tool=>tool.conversion);
assert.equal(catalog.length,1332);
assert.equal(new Set(catalog.map(tool=>tool.slug)).size,catalog.length);
assert.equal(units.length,960);
assert.equal(new Set(units.map(tool=>tool.subcategory)).size,20);
assert.equal(formulaChecks.length,107);
assert.equal(catalog.filter(tool=>tool.category==='Documents & OCR').length,22);
for (const {tool,sample,expected} of formulaChecks) {
  assert.equal(tool.fields.length,sample.length,tool.slug);
  assert.ok(Math.abs(tool.calculate(...sample)-expected)<1e-9,tool.slug);
}
for (const tool of units) {
  const {from,to} = tool.conversion;
  assert.notEqual(from[0],to[0],tool.slug);
  assert.match(tool.calculate(0),/^0 /);
  const amount = tool.calculate(7).split(' ')[0].replaceAll(',','');
  assert.ok(Math.abs(Number(amount)*to[1]/from[1]/7-1)<1e-8,tool.slug);
}
assert.equal(units.find(tool=>tool.name==='m to cm converter').calculate(1),'100 cm');
assert.equal(units.find(tool=>tool.name==='Pa to psi converter').calculate(6894.757293168),'1 psi');
assert.equal(JSON.stringify(readCsv('A,B\r\n"x,y","two\nlines"')),JSON.stringify([['A','B'],['x,y','two\nlines']]));
assert.equal(JSON.stringify(readCsv('A,B\n"""quote""",x')),JSON.stringify([['A','B'],['"quote"','x']]));
assert.throws(()=>readCsv('A,B\n"unclosed'));
assert.equal(evaluateExpression('2 + 3 × 4'),14);
assert.equal(evaluateExpression('2^3^2'),512);
assert.equal(evaluateExpression('-2^2'),-4);
assert.equal(evaluateExpression('200 × 15%'),30);
assert.ok(Math.abs(evaluateExpression('sin(30)')-.5)<1e-10);
assert.ok(Math.abs(evaluateExpression('sin(pi/2)',false)-1)<1e-10);
assert.throws(()=>evaluateExpression('1 ÷ 0'));
assert.throws(()=>evaluateExpression('2(3)'));
assert.throws(()=>evaluateExpression('tan(90)'));
const fx = currencyConversion(100,'SAR','PKR',{sar:3.75,pkr:300});
assert.equal(fx.amount,8000);
assert.throws(()=>currencyConversion(1,'SAR','ZZZ',{sar:3.75}));
const find = name=>catalog.find(tool=>tool.name===name);
(async ()=>{
  const csv = await find('JSON file to CSV').calculate(new Blob(['[{"a":"=3+4","b":7}]']));
  assert.equal(await csv.blob.text(),'"a","b"\r\n"\'=3+4","7"');
  const json = await find('CSV file to JSON').calculate(new Blob(['A,B\n1,2']));
  assert.equal(JSON.stringify(JSON.parse(await json.blob.text())),JSON.stringify([{A:'1',B:'2'}]));
  const html = await find('Plain text to HTML document').calculate(new Blob(['<p>&']));
  assert.match(await html.blob.text(),/&lt;p&gt;&amp;/);
  console.log('960 unit conversions, 107 calculator examples, both keypads, and CSV/JSON/HTML conversions passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
