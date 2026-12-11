const fs=require('node:fs');
function insert(file,name,content,anchor){
  const old=fs.readFileSync(file,'utf8');
  const begin='<!-- '+name+' -->',end='<!-- end '+name+' -->';
  const section=begin+'\n'+content+'\n'+end+'\n';
  const index=old.indexOf(begin);
  if(index>=0){
    fs.writeFileSync(file,old.slice(0,index)+section+old.slice(old.indexOf(end,index)+end.length).replace(/^\n/,''));
    return;
  }
  if(!old.includes(anchor))throw Error('Missing '+anchor+' in '+file);
  fs.writeFileSync(file,old.replace(anchor,section+anchor));
}
for(const [path,zone] of [
  ['engineering.html','engineering'],
  ['tools/footing-estimate.html','footing'],
  ['tools/solar-roof-fit.html','solar']
]){
  insert(path,'sponsorship assets','<link rel="stylesheet" href="/partnerships.css">\n<script defer src="/sponsors-config.js"></script>\n<script defer src="/sponsors.js"></script>','</head>');
  if(zone==='footing'){
    const source=fs.readFileSync(path,'utf8');
    const prior='<aside id="sponsor" hidden aria-label="Sponsored placement"></aside>';
    if(source.includes(prior))fs.writeFileSync(path,source.replace(prior,''));
  }
  insert(path,'sponsorship placement','<aside class="sponsor-card" data-sponsor-zone="'+zone+'" aria-label="Paid sponsorship" hidden></aside>','</main>');
}
for(const path of ['index.html','contact.html','engineering.html']){
  insert(path,'partnerships link','<a href="/partnerships.html">Partnerships</a>','<a href="/sitemap.html">Site Map</a>');
}
insert('sitemap.html','partnership listing','<section class="hub-panel"><h2>Partnerships</h2><ul class="hub-links"><li><a href="/partnerships.html">Sponsor an iTools calculator</a></li></ul></section>','</main>');
insert('sitemap.xml','partnership listing','  <url><loc>https://itools.live/partnerships.html</loc><lastmod>2026-12-11</lastmod></url>','</urlset>');
