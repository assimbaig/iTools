const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {findTools}=require('./tool-discovery');
const source=['tools.js','expansion.js','document-catalog.js','currency.js','keypad.js','guide-links.js']
  .map(file=>fs.readFileSync(file,'utf8')).join('\n');
const catalog=vm.runInNewContext(source+'\ncatalog');
const cases=[
  ['I need to combine several PDF files','/tools/merge-pdf-files.html'],
  ['Read a scanned PDF','/tools/scanned-pdf-to-text-ocr.html'],
  ['Rotate the pages of my PDF','/tools/pdf-page-organizer.html'],
  ['How do I extract text from photos?','/tools/free-image-ocr.html'],
  ['How much is 100 SAR in PKR','/directory.html#live-currency-converter'],
  ['How many solar panels fit on my rooftop?','/tools/solar-roof-fit.html'],
  ['Estimate the monthly repayments on my mortgage','/tools/loan-amortization.html'],
  ['Work out footing excavation and concrete quantities','/tools/footing-estimate.html'],
  ['I need a bar bending schedule for rebar','/tools/bar-bending-schedule.html'],
  ['How much asphalt base and subbase in the pavement layers?','/tools/pavement-layer-takeoff.html'],
  ['Compare room flooring and ceiling quantities','/tools/room-finishes.html'],
  ['Add overhead and profit to my tender','/tools/tender-price-breakdown.html'],
  ['BOQ','/boq.html'],
  ['حاسبة أقساط القرض','/ar/tools/loan-amortization.html'],
  ['چھت پر سولر پینل','/ur/tools/solar-roof-fit.html']
];
for(const [query,href] of cases)assert.equal(findTools(catalog,query)[0]?.href,href,query);
const upper=findTools(catalog,'MHz to µHz')[0];
const lower=findTools(catalog,'Convert 12 mHz to µHz')[0];
assert.match(upper.name,/^MHz/);
assert.match(lower.name,/^mHz/);
assert.notEqual(upper.slug,lower.slug);
assert.equal(findTools(catalog,'tell me my horoscope').length,0);
assert.equal(findTools(catalog,'').length,0);
assert.equal(findTools(catalog,'read a scanned PDF',{category:'Business'}).length,0);
assert.equal(findTools(catalog,'read a scanned PDF',{category:'Documents & OCR',limit:1}).length,1);
console.log('15 natural-language tasks, locale destinations, category filtering and unit-symbol case passed.');
