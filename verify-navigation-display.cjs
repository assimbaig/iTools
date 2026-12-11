const fs=require('node:fs');
const assert=require('node:assert/strict');
const read=path=>fs.readFileSync(path,'utf8');
const xml=read('sitemap.xml');
const paths=[...xml.matchAll(/<loc>https:\/\/itools\.live([^<]+)<\/loc>/g)].map(match=>match[1]);
const grouped=read('sitemap.html').split('<div id="map-groups">')[1].split('</main>')[0];
const listed=[...grouped.matchAll(/<a href="([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual([...listed].sort(),[...paths].sort());
assert.equal(new Set(listed).size,paths.length);
for(const path of ['index.html','directory.html','tool-finder.html','sitemap.html',...require('./locale-routes.json').map(path=>path.slice(1)+(path.endsWith('/')?'index.html':''))]){
  const html=read(path);
  assert.match(html,/<\/header>\n<!-- tool ticker -->/);
  assert.match(html,/<script defer src="\/tool-ticker.js"><\/script>/);
  const section=html.split('<!-- tool ticker -->')[1].split('<!-- end tool ticker -->')[0];
  const links=[...section.matchAll(/<a href="([^"]+)"/g)].map(match=>match[1]);
  const locale=path.match(/^(ar|ur)\//)?.[1];
  assert.ok(links.length>=3);
  for(const link of links){
    assert.ok(paths.includes(link),link);
    if(locale)assert.ok(link.startsWith('/'+locale+'/tools/'),link);
  }
}
console.log(paths.length+' unique HTML sitemap links and translated tool ticker links passed.');
