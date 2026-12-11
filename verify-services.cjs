const assert=require('node:assert/strict');
const fs=require('node:fs');
const {models,calculate,boq}=require('./services-model');
const examples={
  'single-phase-current':[24.155],'three-phase-current':[50.35],'dc-cable-drop':[2.31,4.813],
  'balanced-three-phase-demand':[29.4,31.957,46.125],'motor-input-energy':[12.222,97.778],'battery-load-runtime':[7.2],
  'electrical-cable-order':[155.52],'tray-support-count':[44],'conduit-stock-lengths':[22],'lighting-fixture-quantity':[10],
  'duct-air-velocity':[.15,3.333],'rectangular-duct-wrap':[35.2],'pipe-insulation-jacket':[17.693],
  'full-pipe-water-volume':[301.593],'pump-input-energy':[2.884,23.074],'water-heating-runtime':[6.512,2.412],
  'water-tank-fill-time':[30,80],'chilled-water-flow':[1.672],'hydronic-expansion-volume':[16,416],'pipe-hanger-count':[40],
  'solar-roof-fit':[9,2,18,9.9],'solar-target-module-count':[37,20.35],'solar-yield-estimate':[67.86,2035.8],
  'solar-dc-ac-ratio':[1.2],'solar-self-consumption':[1260,60,74.118],'solar-energy-value':[264,40,304],
  'solar-simple-payback':[7300,6.575],'solar-battery-autonomy':[12,16.304],
  'solar-array-rail-order':[90,24],'solar-module-clamp-order':[21,74]
};
assert.deepEqual(Object.keys(models),Object.keys(examples));
for(const [id,model] of Object.entries(models)){
  const values=model.fields.map(field=>field[2]);
  const quantities=calculate(id,values).map(row=>+row.quantity.toFixed(3));
  assert.deepEqual(quantities,examples[id],id);
  assert.throws(()=>calculate(id,values.slice(1)));
  assert.throws(()=>calculate(id,values.map((value,i)=>i===0?Infinity:value)));
}
assert.throws(()=>calculate('single-phase-current',[4,230,1.1]));
assert.throws(()=>calculate('motor-input-energy',[4,101,8]));
assert.throws(()=>calculate('water-tank-fill-time',[1000,10,11]));
assert.throws(()=>calculate('solar-yield-estimate',[15,25,80,30]));
assert.throws(()=>calculate('solar-self-consumption',[10,11,10]));
assert.throws(()=>calculate('solar-simple-payback',[500,120,120]));
assert.equal(boq({id:'solar-roof-fit',values:[1,1,2.1,1.13,.09,.65,550]}).length,0);
assert.deepEqual(calculate('solar-roof-fit',[2.5,4.1,2,1.2,.1,.1,500]).map(x=>x.quantity),[2,2,4,2]);
const solar=boq({id:'solar-roof-fit',values:[12,7,2.1,1.13,.09,.65,550]});
assert.equal(solar.length,1);
assert.deepEqual(solar[0].dimensions,{measured:18,unit:'modules'});
assert.equal(boq({id:'solar-module-clamp-order',values:[1,1,2,0]}).length,1);
assert.equal(boq({id:'three-phase-current',values:[30,400,.86]}).length,0);
const sitemap=fs.readFileSync('sitemap.xml','utf8');
const directory=fs.readFileSync('engineering.html','utf8');
for(const route of require('./services-routes.json')){
  const canonical='https://itools.live'+route;
  assert.ok(sitemap.includes('<loc>'+canonical+'</loc>'));
  assert.ok(directory.includes('href="'+route+'"'));
  assert.ok(fs.readFileSync('.'+route,'utf8').includes('rel="canonical" href="'+canonical+'"'));
}
console.log('30 electrical, mechanical and solar examples, invalid inputs, layout edges and BOQ rules passed.');
