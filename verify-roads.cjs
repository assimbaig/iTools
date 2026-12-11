const assert=require('node:assert/strict');
const fs=require('node:fs');
const {models,calculate,boq}=require('./roads-model');
const examples={
  'pavement-layer-takeoff':[108,283.5,342],
  'road-shoulder-wedge':[97.5],
  'road-spray-binder':[2600,1228.5],
  'precast-curb-units':[104,219],
  'crossing-protection-slab':[4.725,8.325],
  'pipe-bedding-surround':[9.6,44.877],
  'rectangular-manhole-concrete':[3.318,1.061],
  'culvert-barrel-units':[10,20],
  'road-marking-paint':[72,32.4],
  'guardrail-layout-quantity':[80,42]
};
assert.deepEqual(Object.keys(models),Object.keys(examples));
for(const [id,model] of Object.entries(models)){
  const values=model.fields.map(field=>field[2]);
  const quantities=calculate(id,values).map(row=>+row.quantity.toFixed(3));
  assert.deepEqual(quantities,examples[id],id);
  assert.throws(()=>calculate(id,values.slice(1)));
  assert.throws(()=>calculate(id,values.map((value,i)=>i===0?Infinity:value)));
}
assert.throws(()=>calculate('pipe-bedding-surround',[10,0.4,100,450,150]));
assert.throws(()=>calculate('precast-curb-units',[100,100,.5,0]));
assert.throws(()=>calculate('road-marking-paint',[600,100,2,101,2,1,0]));
assert.throws(()=>calculate('culvert-barrel-units',[18,2,1.5]));
assert.deepEqual(calculate('culvert-barrel-units',[18,2,2]).map(row=>row.quantity),[9,18]);
const values=models['pavement-layer-takeoff'].fields.map(field=>field[2]);
const lines=boq({id:'pavement-layer-takeoff',values});
assert.equal(lines.length,3);
assert.ok(lines.every(line=>line.dimensions.unit==='t'));
const total=lines.reduce((sum,item,i)=>sum+item.dimensions.measured*[300,65,48][i],0);
assert.equal(total,67243.5);
assert.equal(boq({id:'road-marking-paint',values:[600,100,2,60,2.4,1,8]}).length,1);
const sitemap=fs.readFileSync('sitemap.xml','utf8');
for(const route of require('./roads-routes.json')){
  const canonical='https://itools.live'+route;
  assert.ok(sitemap.includes('<loc>'+canonical+'</loc>'));
  assert.ok(fs.readFileSync('.'+route,'utf8').includes('rel="canonical" href="'+canonical+'"'));
}
console.log('10 road examples, geometry validation, BOQ quantities and sitemap routes passed.');
