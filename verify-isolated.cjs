const assert = require('node:assert/strict');
const estimate = require('./isolated-model.js');
const example=[3,2.4,450,2,1.5,.3,75,16,50,12,15];
const rates=[45,240,310,3.2,45];
const {lines,total}=estimate(example,rates);
assert.equal(total,486343);
assert.deepEqual(lines.map(x=>+x.quantity.toFixed(3)),[32.4,1.08,6.48,109.852,108.905,9.72]);
assert.deepEqual(lines.map(x=>x.minor),[145800,25920,200880,35153,34850,43740]);
const square=estimate([2,2,400,1,1,0,0,12,50,10,10],rates);
assert.equal(square.lines.length,5);
assert.equal(square.lines[1].quantity,1.6);
assert.equal(square.lines.at(-1).quantity,3.2);
assert.equal(estimate(example,rates.map(()=>0)).total,0);
for(const [i,value] of [[0,0],[3,1.25],[4,.5],[5,-1],[7,NaN],[8,1200],[9,0],[10,Infinity]]){
  const invalid=example.slice();
  invalid[i]=value;
  assert.throws(()=>estimate(invalid,rates));
}
assert.throws(()=>estimate(example,[45,240,310,3.2,-5]));
console.log('Isolated footing quantities, line costs, omissions and invalid inputs passed.');
