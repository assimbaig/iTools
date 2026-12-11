const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const ctx=vm.runInNewContext(
  fs.readFileSync('tools.js','utf8')+'\n'+fs.readFileSync('documents.js','utf8')+
  '\n({parsePdfPageList,documentTools})'
);
const {parsePdfPageList,documentTools}=ctx;
assert.deepEqual([...parsePdfPageList('4, 1-3',6)],[3,0,1,2]);
assert.deepEqual([...parsePdfPageList(' 2 - 4 , 1 ',4)],[1,2,3,0]);
for(const text of ['0,1','4-1','1,1','3, 2-4','1,,2','1-7','1-1-2']){
  assert.throws(()=>parsePdfPageList(text,6));
}
assert.throws(()=>parsePdfPageList('1-121',121));
const routes=require('./document-routes.json');
assert.equal(routes.length,22);
assert.equal(documentTools.size,21);
const sitemap=fs.readFileSync('sitemap.xml','utf8');
for(const route of routes){
  const canonical='https://itools.live'+route;
  assert.ok(sitemap.includes('<loc>'+canonical+'</loc>'));
  assert.ok(fs.readFileSync('.'+route,'utf8').includes('rel="canonical" href="'+canonical+'"'));
}
console.log('PDF page list validation and all 22 dedicated document routes passed.');
