const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const handoff = vm.runInNewContext(fs.readFileSync(__dirname+'/boq-handoff.js','utf8')+'\nboqHandoff',{URLSearchParams});

for (const [slug,inputs,group,dimensions] of [
  ['rectangular-excavation',[4,3,1.5],0,{count:1,length:4,width:3,depth:1.5}],
  ['concrete-volume-calculator',[4,3,200],1,{count:1,length:4,width:3,thickness:200}],
  ['rebar-weight-calculator',[12,8,10],2,{count:10,diameter:12,length:8}]
]) {
  const url = new URL(handoff.href(slug,inputs),'https://itools.live');
  assert.equal(url.pathname,'/boq.html');
  assert.equal(url.search,'');
  const transfer = handoff.parse(url.hash);
  assert.equal(transfer.group,group);
  assert.deepEqual({...transfer.dimensions},dimensions);
  assert.equal('rate' in transfer,false);
}
assert.equal(handoff.parse('#browse'),undefined);
assert.equal(handoff.parse('#import?from=unknown&values=1,1,1'),null);
assert.equal(handoff.parse('#import?from=rebar-weight-calculator&values=12,8,2.5'),null);
assert.equal(handoff.parse('#import?from=rebar-weight-calculator&values=12,8,1e999'),null);
assert.equal(handoff.href('rebar-weight-calculator',[12,8,0]),'');
console.log('Three BOQ handoffs passed. Unsupported calculators and invalid dimensions are rejected.');
