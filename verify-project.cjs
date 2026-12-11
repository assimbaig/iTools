const assert=require('node:assert/strict');
const fs=require('node:fs');
const {models,calculate}=require('./project-model');
const examples={
  'tender-price-breakdown':[105000,8400,5670,11907,130977,19646.55,150623.55],
  'earned-value-status':[-6000,-4000,.9,.931],
  'earned-value-forecast':[154000,161111.1111],
  'to-complete-performance-index':[1],
  'weighted-physical-progress':[18,30,7.5,55.5],
  'pert-activity-duration':[8,2],
  'parallel-path-duration':[24,3,0],
  'crew-size-estimate':[24,8],
  'earned-hours-productivity':[180,-30,.8571],
  'equipment-unit-cost':[67.2,1620,24.1071],
  'progress-payment-certificate':[9000,31000],
  'variation-price-estimate':[1800,4752,2952],
  'material-reconciliation':[1100,80],
  'milestone-payment-allocation':[50000,112500,62500,25000],
  'indexed-cost-escalation':[3859.375,98859.375]
};
assert.deepEqual(Object.keys(models),Object.keys(examples));
for(const [id,model] of Object.entries(models)){
  const values=model.fields.map(field=>field[2]);
  assert.deepEqual(calculate(id,values).map(row=>+row.quantity.toFixed(4)),examples[id],id);
  assert.throws(()=>calculate(id,values.slice(1)));
  assert.throws(()=>calculate(id,values.map((value,i)=>i===0?Infinity:value)));
}
assert.throws(()=>calculate('weighted-physical-progress',[20,50,40,70,30,72]));
assert.throws(()=>calculate('pert-activity-duration',[6,4,7]));
assert.throws(()=>calculate('to-complete-performance-index',[200,100,120,120]));
assert.deepEqual(calculate('earned-value-status',[0,0,5]).map(q=>q.quantity),[0,-5,0]);
assert.equal(calculate('progress-payment-certificate',[1000,10,60,0,990])[1].quantity,-50);
assert.equal(calculate('tender-price-breakdown',[9000,0,10,5,10,0]).at(-1).quantity,11434.5);
assert.equal(calculate('tender-price-breakdown',[9000,0,0,0,0,0]).at(-1).quantity,9000);
const sitemap=fs.readFileSync('sitemap.xml','utf8');
const directory=fs.readFileSync('engineering.html','utf8');
for(const route of require('./project-routes.json')){
  const canonical='https://itools.live'+route;
  assert.ok(sitemap.includes('<loc>'+canonical+'</loc>'));
  assert.ok(directory.includes('href="'+route+'"'));
  assert.ok(fs.readFileSync('.'+route,'utf8').includes('rel="canonical" href="'+canonical+'"'));
}
console.log('15 project and commercial examples, negative variance, input validation and routes passed.');
