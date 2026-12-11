const assert=require('node:assert/strict');
const fs=require('node:fs');
const {models,calculate}=require('./finance-model');
const examples={
  'loan-amortization':[1933.2802,15996.8092,115996.8092],
  'simple-interest-term':[1125,16125],
  'compound-savings-plan':[70000,24111.2347,94111.2347],
  'effective-annual-interest':[6.1678],
  'monthly-savings-target':[12209.9659,569.9942],
  'target-profit-sales':[48,300,36000],
  'operating-profit-summary':[37000,19000,23.75],
  'cash-runway-estimate':[30000,5],
  'three-month-cash-flow':[28000,41000,35000,28000],
  'inventory-reorder-point':[192,232],
  'inventory-turnover-days':[45000,8,45.625],
  'receivable-days':[71000,47.9907],
  'early-payment-discount':[24500,500,21.2828],
  'shipment-landed-cost':[14400,72],
  'straight-line-depreciation':[12000,24000,51000]
};
assert.deepEqual(Object.keys(models),Object.keys(examples));
for(const [id,model] of Object.entries(models)){
  const values=model.fields.map(field=>field[2]);
  assert.deepEqual(calculate(id,values).results.map(row=>+row.quantity.toFixed(4)),examples[id],id);
  assert.throws(()=>calculate(id,values.slice(1)));
  assert.throws(()=>calculate(id,values.map((value,i)=>i===0?Infinity:value)));
}
const zero=calculate('loan-amortization',[10000,0,10]);
assert.deepEqual(zero.schedule[0],[1,1000,1000,0,9000]);
assert.deepEqual(zero.schedule.at(-1),[10,1000,1000,0,0]);
for(const [amount,rate,term] of [[1e5,6,60],[25000,100,600],[5000,.00001,12]]){
  const {results,schedule}=calculate('loan-amortization',[amount,rate,term]);
  const sum=column=>schedule.reduce((total,row)=>total+row[column],0);
  assert.equal(schedule.length,term);
  assert.ok(Math.abs(sum(2)-amount)<.000001);
  assert.ok(Math.abs(sum(1)-results[2].quantity)<.000001);
  assert.ok(schedule.every(([,p,principal,interest,b])=>Math.abs(p-principal-interest)<1e-8&&b>=0));
  assert.equal(schedule.at(-1)[4],0);
}
assert.throws(()=>calculate('loan-amortization',[100000,6,601]));
assert.throws(()=>calculate('loan-amortization',[100000,6,1.5]));
assert.throws(()=>calculate('target-profit-sales',[100,120,10000,0]));
assert.equal(calculate('cash-runway-estimate',[0,1000,1000]).results.length,1);
assert.equal(calculate('three-month-cash-flow',[0,0,30,16,2,14,2]).results.at(-1).quantity,-30);
assert.equal(calculate('straight-line-depreciation',[75000,15000,5,9]).results.at(-1).quantity,15000);
const sitemap=fs.readFileSync('sitemap.xml','utf8');
const hub=fs.readFileSync('everyday.html','utf8');
for(const route of require('./finance-routes.json')){
  const canonical='https://itools.live'+route;
  assert.ok(sitemap.includes('<loc>'+canonical+'</loc>'));
  assert.ok(hub.includes('href="'+route+'"'));
  assert.ok(fs.readFileSync('.'+route,'utf8').includes('rel="canonical" href="'+canonical+'"'));
}
console.log('15 finance examples, schedule totals, zero interest, input validation and routes passed.');
