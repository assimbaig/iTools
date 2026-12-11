const assert=require('node:assert/strict');
const fs=require('node:fs');
const {models,calculate,schedule,boq}=require('./reinforcement-model');
const expected={
  'rebar-weight-per-metre':[1.578], 'rebar-stock-length':[8,18,151.520], 'rebar-mesh-grid':[16,21,112.752],
  'rebar-lap-allowance':[19.2,47.350], 'link-spacing-count':[90], 'l-bar-cut-length':[1.613,40.729],
  'u-bar-cut-length':[2.026,38.366], 'z-bar-cut-length':[1.655,14.693], 'rectangular-link-cut-length':[1.617,27.916],
  'circular-link-cut-length':[1.721,25.462], 'spiral-rebar-length':[25.510,90.594], 'rebar-bend-arc':[94.248],
  'rebar-delivery-bundle':[6,120,3551.256], 'circular-column-concrete':[3.054,3.206], 'hollow-core-concrete':[5.52],
  'tapered-member-concrete':[1.275], 'concrete-stair-flight':[.708,.343], 'concrete-curb-run':[2.5875,2.717],
  'concrete-truck-loads':[4,3], 'bagged-concrete-yield':[44], 'concrete-cement-bags':[3840,77],
  'concrete-mix-quantities':[3300,6800,10800,1750], 'concrete-pour-duration':[3,3.75], 'concrete-sampling-plan':[4,12]
};
assert.deepEqual(Object.keys(models),Object.keys(expected));
for(const [id,m] of Object.entries(models)){
  const values=m.fields.map(field=>field[2]);
  const quantities=calculate(id,values).map(x=>x.quantity);
  assert.equal(quantities.length,expected[id].length);
  assert.ok(quantities.every((q,i)=>Math.abs(q-expected[id][i])<=.000501),id+': '+quantities);
  assert.throws(()=>calculate(id,values.slice(1)));
  assert.throws(()=>calculate(id,values.map((value,i)=>i===0?Infinity:value)));
}
assert.equal(boq({id:'concrete-sampling-plan',values:[92,25,3,2]}).length,1);
assert.equal(boq({id:'rebar-weight-per-metre',values:[16]}).length,0);
assert.throws(()=>calculate('rebar-stock-length',[5,10,12,16]));
assert.throws(()=>calculate('hollow-core-concrete',[1.5,1.2,2,.8,6]));
assert.throws(()=>calculate('rectangular-link-cut-length',[10,1,.2,.6,100,0]));
assert.deepEqual(calculate('concrete-truck-loads',[24,8]).map(row=>row.quantity),[3,8]);
assert.equal(calculate('rebar-mesh-grid',[4,3,200,200,12])[0].quantity,16);
const rows=[
  {mark:'F01',shape:'Straight',diameter:16,cut:2.9,bars:24},
  {mark:'F02',shape:'U',diameter:12,cut:1.6,bars:12},
  {mark:'F03',shape:'Link',diameter:10,cut:1.52,bars:28}
];
assert.deepEqual(schedule(rows).map(x=>+x.quantity.toFixed(3)),[109.852,17.046,26.240]);
assert.equal(+schedule(rows).reduce((sum,r)=>sum+r.quantity,0).toFixed(3),153.138);
assert.throws(()=>schedule([...rows,{...rows[0],mark:'f01'}]));
assert.throws(()=>schedule([{...rows[0],mark:'=SUM(3)'}]));
assert.throws(()=>schedule([{...rows[0],bars:1.2}]));
assert.deepEqual(boq({id:'bar-bending-schedule',rows})[0],{group:2,description:'F01 · Straight',dimensions:{diameter:16,length:2.9,count:24}});
for(const route of require('./reinforcement-routes.json')){
  const abs='https://itools.live'+route;
  assert.ok(fs.readFileSync('sitemap.xml','utf8').includes('<loc>'+abs+'</loc>'));
  assert.ok(fs.readFileSync('.'+route,'utf8').includes('rel="canonical" href="'+abs+'"'));
}
console.log('24 worked examples, BBS quantities, validation, transfers and routes passed.');
