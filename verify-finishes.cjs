const assert=require('node:assert/strict');
const fs=require('node:fs');
const {models,calculate,boq}=require('./finishes-model');
const expected={
  'room-finishes':[22,20,46.4,17],'masonry-block-order':[21,276],'double-leaf-wall':[2.4,3.08],
  'block-cell-grout':[.42336],'masonry-mortar-volume':[.275],'thin-bed-adhesive':[140.616,6],
  'wall-ties-count':[94],'gable-masonry':[7.4,1.11],'render-material':[1.092],'pointing-mortar':[.04554],
  'floor-screed-order':[2.4075,186],'self-leveling-compound':[436.59,22],'tile-adhesive-bags':[287.1,15],
  'tile-grout-estimate':[6.211,2],'tile-trim-stock':[8],'paint-pack-planner':[17.712,4],
  'primer-coverage-packs':[16.38,4],'wallpaper-roll-count':[27,9],'skirting-stock-lengths':[27.5,13],
  'drywall-sheet-order':[104,41],'ceiling-panel-order':[98],'partition-stud-count':[23,22.05],
  'waterproofing-membrane-rolls':[5],'joint-sealant-cartridges':[4515.84,16],'cabinet-panel-takeoff':[7.552512,8.6853888]
};
assert.deepEqual(Object.keys(models),Object.keys(expected));
for(const [id,m] of Object.entries(models)){
  const values=m.fields.map(field=>field[2]);
  const results=calculate(id,values).map(row=>row.quantity);
  assert.equal(results.length,expected[id].length);
  assert.ok(results.every((q,i)=>Math.abs(q-expected[id][i])<.001),id+': '+results);
  assert.throws(()=>calculate(id,values.slice(1)));
  assert.throws(()=>calculate(id,values.map((value,i)=>i===0?Infinity:value)));
  assert.ok(boq({id,values}).every(row=>row.dimensions.measured>0));
}
assert.throws(()=>calculate('room-finishes',[5,4,2.8,51,1,10]));
assert.throws(()=>calculate('wallpaper-roll-count',[8,4,.5,3,0]));
assert.throws(()=>calculate('cabinet-panel-takeoff',[60,1000,450,40,2,1,0]));
assert.throws(()=>calculate('partition-stud-count',[10,600,1.5,0]));
assert.equal(calculate('wall-ties-count',[30,2.5,0,0])[0].quantity,75);
assert.equal(calculate('paint-pack-planner',[100,10,1,5,0])[1].quantity,2);
assert.equal(boq({id:'tile-grout-estimate',values:[28,600,300,3,8,1.7,5,10]}).length,1);
assert.deepEqual(boq({id:'room-finishes',values:[5,4,2.8,4,1,10]}).map(row=>[row.dimensions.unit,+row.dimensions.measured.toFixed(2)]),
  [['m²',22],['m²',20],['m²',46.4],['m',17]]);
const sitemap=fs.readFileSync('sitemap.xml','utf8');
for(const route of require('./finishes-routes.json')){
  const absolute='https://itools.live'+route;
  assert.ok(sitemap.includes('<loc>'+absolute+'</loc>'));
  assert.ok(fs.readFileSync('.'+route,'utf8').includes('rel="canonical" href="'+absolute+'"'));
}
console.log('25 worked cases, invalid geometry, rounding, BOQ quantities and routes passed.');
