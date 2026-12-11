const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const {model,readTakeoff,measure}=vm.runInNewContext(['tools.js','expansion.js','guide-model.js','takeoff.js'].map(read).join('\n')+'\n({model,readTakeoff,measure})',{URLSearchParams});
const pages=require('./guide-routes.json');
const urls=[...read('sitemap.xml').matchAll(/<loc>https:\/\/itools.live([^<]+)<\/loc>/g)].map(match=>match[1]);
assert.equal(new Set(urls).size,207);
assert.equal(urls.length,207);
assert.equal(pages.length,34);
let transfers=0;
for(const path of pages){
  const html=read(path.slice(1));
  assert.ok(urls.includes(path)&&html.includes('rel="canonical" href="https://itools.live'+path+'"'));
  for(const file of ['sitemap.html','engineering.html'])assert.ok(read(file).includes('href="'+path+'"'));
  const {id,cases,boq}=JSON.parse(html.match(/id="guide-config">([^<]+)/)[1]);
  const m=model(id);
  assert.equal(cases.length,2);
  assert.notDeepEqual(cases[0],cases[1]);
  assert.throws(()=>m.solve([]));
  for(const v of cases){
    const r=m.solve(v);
    assert.ok(r.every(Number.isFinite));
    const lines=readTakeoff('#takeoff?'+new URLSearchParams({id,values:v.join(',')}));
    if(!boq){assert.equal(lines,null);continue;}
    transfers++;
    assert.equal(lines.length,r.length);
    lines.forEach(({group,dimensions:d},i)=>{
      const q=[d.length*d.width*d.depth,d.length*d.width*d.thickness*d.count/1000,Math.PI*(d.diameter/2000)**2*7850*d.length*d.count,d.measured][group];
      assert.ok(Math.abs(q-r[i])<1e-8,id);
    });
  }
}
assert.equal(transfers,30);
assert.equal(readTakeoff('#takeoff?id=footing-estimate&values=4,3,1,200,12,8,1.5'),null);
assert.equal(readTakeoff('#takeoff?id=footing-estimate&values=4,3,1,2000,12,8,10'),null);
assert.equal(measure('Length (m)',true)[1],.3048);
assert.equal(measure('Width (mm)',true)[1],25.4);
const [e,c,s]=model('footing-estimate').solve([4,3,1.5,200,12,8,10]);
assert.equal(e,18);assert.equal(c,2.4);assert.equal(s.toFixed(3),'71.025');
assert.equal((e*45+c*310+s*3.2).toFixed(2),'1781.28');
console.log('207 unique sitemap URLs, 68 worked cases, 30 BOQ transfers and sample costs passed.');
