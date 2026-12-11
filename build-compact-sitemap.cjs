const fs=require('node:fs');

const xml=fs.readFileSync('sitemap.xml','utf8');
const paths=[...xml.matchAll(/<loc>https:\/\/itools\.live([^<]*)<\/loc>/g)].map(match=>match[1]);
if(!paths.length||new Set(paths).size!==paths.length)throw Error('Check the XML sitemap URLs.');
const readRoutes=id=>require('./'+id+'-routes.json');
const groups=[
  ['Start here',['/','/directory.html','/tool-finder.html','/sitemap.html','/boq.html']],
  ['Tool collections',['/engineering.html','/documents.html','/calculators.html','/converters.html','/everyday.html']],
  ['Site information',['/about.html','/contact.html','/terms.html','/privacy.html','/partnerships.html']],
  ['Foundation and earthwork',['/tools/isolated-footing.html',...readRoutes('foundation')]],
  ['Reinforcement and concrete',readRoutes('reinforcement')],
  ['Masonry and finishes',readRoutes('finishes')],
  ['Roads and infrastructure',readRoutes('roads')],
  ['Electrical, mechanical and solar',readRoutes('services')],
  ['Project and commercial',readRoutes('project')],
  ['Finance and business',readRoutes('finance')],
  ['PDF, OCR and document tools',readRoutes('document')],
  ['Engineering reference calculators',['/tools/rebar-weight.html','/tools/concrete-volume.html','/tools/excavation-volume.html',...readRoutes('guide')]],
  ['العربية',readRoutes('locale').filter(path=>path.startsWith('/ar/')),'ar'],
  ['اردو',readRoutes('locale').filter(path=>path.startsWith('/ur/')),'ur']
];
const decoded=value=>value.replace(/&(?:amp|lt|gt|quot|#39);/g,entity=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"}[entity]));
const escaped=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const named={
  '/':'Home','/directory.html':'All Tools','/engineering.html':'Engineering & Construction',
  '/boq.html':'Construction BOQ Builder','/tool-finder.html':'Tool Finder'
};
function label(url){
  if(named[url])return named[url];
  const file='.'+url+(url.endsWith('/')?'index.html':'');
  const match=fs.readFileSync(file,'utf8').match(/<title>(.*?)<\/title>/s);
  if(!match)throw Error('Missing page title in '+file);
  return decoded(match[1].replace(/\s+\|\s+iTools$/i,'')).trim();
}
const used=new Set();
const body=groups.map(([heading,urls,language],i)=>{
  const entries=urls.filter(path=>{
    if(!paths.includes(path)||used.has(path))return false;
    used.add(path);
    return true;
  });
  const list=entries.map(path=>'<li><a href="'+escaped(path)+'">'+escaped(label(path))+'</a></li>').join('\n');
  return '<details class="map-group"'+(i<3?' open':'')+(language?' lang="'+language+'" dir="rtl"':'')+'><summary><span>'+
    escaped(heading)+'</span><span class="map-count">'+entries.length+'</span></summary><ul>\n'+list+'\n</ul></details>';
});
const missing=paths.filter(path=>!used.has(path));
if(missing.length) {
  body.push('<details class="map-group"><summary><span>Other pages</span><span class="map-count">'+missing.length+'</span></summary><ul>'+
    missing.map(path=>'<li><a href="'+escaped(path)+'">'+escaped(label(path))+'</a></li>').join('\n')+'</ul></details>');
}
const before=fs.readFileSync('sitemap.html','utf8');
const main=`<main class="wrap compact-map" id="main">
<div class="map-heading"><h1>Site Map</h1><a href="/sitemap.xml">XML sitemap</a></div>
<div class="map-toolbar" hidden>
<label for="map-filter">Filter pages</label><input id="map-filter" type="search" maxlength="100" placeholder="e.g. footing or PDF">
<button type="button" id="map-expand">Expand all</button><button type="button" id="map-collapse">Collapse all</button>
</div>
<p id="map-status" role="status" hidden></p>
<div id="map-groups">
${body.join('\n')}
</div>
</main>`;
let output=before.replace(/<main[\s\S]*?<\/main>/,()=>main);
output=output.replace(/^<link rel="stylesheet" href="\/(?:home-layout|navigation)\.css[^"]*">\n/gm,'');
if(!output.includes('/compact-sitemap.css')){
  output=output.replace('</head>','<link rel="stylesheet" href="/compact-sitemap.css">\n<script defer src="/compact-sitemap.js"></script>\n</head>');
}
fs.writeFileSync('sitemap.html',output);
