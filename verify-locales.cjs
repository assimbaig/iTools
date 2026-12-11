const assert=require('node:assert/strict');
const fs=require('node:fs');
const parse=require('./localized-number');
for(const input of ['١٬٢٣٤٫٥٦','۱٬۲۳۴٫۵۶','1,234.56','1234.56',' ۱۲۳۴٫۵۶ '])assert.equal(parse(input),1234.56);
assert.equal(parse('٫٥'),0.5);
for(const input of ['1,2','1,200,','12 12','-1','1e5','3.4.5','',',123'])assert.ok(Number.isNaN(parse(input)),input);
const paths=require('./locale-routes.json');
assert.equal(paths.length,8);
const sitemap=fs.readFileSync('sitemap.xml','utf8');
const sitemapHtml=fs.readFileSync('sitemap.html','utf8');
for(const id of ['','tools/footing-estimate.html','tools/solar-roof-fit.html','tools/loan-amortization.html']){
  const variants=[['en','/'+id],['ar','/ar/'+id],['ur','/ur/'+id],['x-default','/'+id]];
  for(const [lang,path] of variants.slice(0,3)){
    const file='.'+path+(path.endsWith('/')?'index.html':'');
    const html=fs.readFileSync(file,'utf8');
    assert.ok(html.includes('<link rel="canonical" href="https://itools.live'+path+'">'));
    if(lang!=='en'){
      assert.ok(html.includes('<html lang="'+lang+'" dir="rtl">'));
      assert.ok(sitemap.includes('<loc>https://itools.live'+path+'</loc>'));
      assert.ok(sitemapHtml.includes('href="'+path+'"'));
    }
    for(const [other,target] of variants){
      assert.ok(html.includes('rel="alternate" hreflang="'+other+'" href="https://itools.live'+target+'"'));
    }
  }
}
console.log('Eight locale pages, reciprocal language annotations and numeral parsing passed.');
