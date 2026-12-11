const assert=require('node:assert/strict');
const fs=require('node:fs');
const {foundationModels,foundationTakeoff,foundationBOQ}=require('./foundation-model');
const expected={
  'combined-footing':[10,14],'strip-footing':[6.3],'raft-foundation':[32.2],
  'stepped-footing':[4.32,1.5],'circular-footing':[6.107,10.179],
  'pile-concrete':[28.501],'pile-cap':[15.12,23.4],
  'sloped-excavation':[40.667],'sloped-trench':[57.6],'soil-replacement':[60,56.64],
  'engineering-fill':[129.6,108,4],'excavation-bulking':[150,105.6],
  'lean-blinding':[3.6],'cut-fill-balance':[300,285,15]
};
const keys=Object.keys(expected);
assert.deepEqual(Object.keys(foundationModels),keys);
const sitemap=fs.readFileSync('sitemap.xml','utf8');
for(const id of keys){
 const model=foundationModels[id];
 const values=model.fields.map(([, ,n])=>n);
 assert.deepEqual(foundationTakeoff(id,values).map(([,n])=>+n.toFixed(3)),expected[id],id);
 const path='/tools/'+id+'.html';
 assert.ok(sitemap.includes('https://itools.live'+path));
 assert.ok(fs.readFileSync('.'+path,'utf8').includes('rel="canonical" href="https://itools.live'+path+'"'));
 assert.throws(()=>foundationTakeoff(id,values.slice(1)));
}
assert.equal(foundationTakeoff('sloped-excavation',[4,3,2,0,3])[0][1],72);
assert.equal(foundationTakeoff('sloped-trench',[4,3,2,0,0])[0][1],24);
assert.throws(()=>foundationTakeoff('stepped-footing',[1,2,.3,2,1,.2,1]));
assert.throws(()=>foundationTakeoff('soil-replacement',[10,6,1,2,0]));
assert.throws(()=>foundationTakeoff('circular-footing',[3,.5,1.1]));
assert.throws(()=>foundationTakeoff('excavation-bulking',[14,10,100]));
assert.equal(foundationBOQ('cut-fill-balance',[1,0,0,0,0,0]).length,0);
assert.equal(foundationBOQ('cut-fill-balance',[30,12,8,10,9,10]).length,2);
assert.equal(foundationBOQ('excavation-bulking',[120,25,12]).length,1);
assert.equal(foundationBOQ('engineering-fill',[15,8,0.9,0.25,20]).length,2);
console.log('14 foundation examples, geometry edge cases and BOQ transfer rules passed.');
