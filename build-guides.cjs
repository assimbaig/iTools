const fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const write=(p,text)=>fs.writeFileSync(p,text);
const guides=require('./guide-data');
const {model,formulaChecks,display}=vm.runInNewContext(['tools.js','expansion.js','guide-model.js'].map(read).join('\n')+'\n({model,formulaChecks,display})');
const examples={
 'footing-estimate':[4,3,1.5,200,12,8,10],'slab-concrete':[5,4,200,1],'beam-concrete':[4,300,500,2],
 'column-concrete':[3,400,400,4],'paint-coverage':[50,10,2],'brick-wall-quantity':[12,250,100],'tile-quantity':[10,500,500,10]
};
const source=read('tools/concrete-volume.html');
const header=source.slice(source.indexOf('<body>'),source.indexOf('<main'));
const footer=source.slice(source.indexOf('<footer'));
const url=id=>'/tools/'+id+'.html';
const title=id=>model(id).item.name.replace('Ohm law','Ohm’s law');
const footingTitle='Concrete Footing Calculator';
const footingDescription='Calculate concrete volume, excavation volume and rebar weight for a rectangular footing. Send quantities to the BOQ builder to add rates and export Excel or PDF.';
const groups=new Map();
for(const [id] of guides){
 const {item}=model(id);
 const key=item.category==='Engineering calculators'?item.subcategory:item.category;
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(id);
}
const isQuantity=id=>groups.get('Construction estimates').includes(id)||['road-surfacing-quantity','trench-backfill-volume','earthwork-by-average-end-area'].includes(id);
const link=id=>'<a href="'+url(id)+'">'+title(id)+'</a>';
for(const [id,unit,formula,b,description,note] of guides){
 const {item,fields,solve,footing}=model(id);
 const a=examples[id]||formulaChecks.find(f=>f.tool.slug===id).sample;
 const cases=[a,b];
 const units=footing?['m³','m³','kg']:[unit];
 const section=[...groups.keys()].find(k=>groups.get(k).includes(id));
 const related=groups.get(section).filter(s=>s!==id).slice(0,3);
 const pageTitle=footing?footingTitle:title(id);
 const pageDescription=footing?footingDescription:description;
 const canonical='https://itools.live'+url(id);
 const application={'@type':'WebApplication',name:pageTitle,url:canonical,description:pageDescription,applicationCategory:'UtilitiesApplication',operatingSystem:'Any',offers:{'@type':'Offer',price:0,priceCurrency:'USD'}};
 if(footing){
   application['@id']=canonical+'#application';
   application.isPartOf={'@id':'https://itools.live/#website'};
 }
 const schema={'@context':'https://schema.org','@graph':[application]};
 const config={id,units,cases,boq:isQuantity(id)};
 const visualMember=['slab-concrete','beam-concrete','column-concrete'].includes(id);
 const html=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${footing?footingTitle+' for Volume &amp; Rebar':pageTitle+' calculator'} | iTools</title>
<meta name="description" content="${pageDescription}">
<link rel="canonical" href="${canonical}">
<link rel="icon" href="/itools-icon.svg">
<link rel="stylesheet" href="/style.css?v=ticker-1">
<link rel="stylesheet" href="/palette.css?v=1">
<link rel="stylesheet" href="/guides.css?v=1">${visualMember?'\n<link rel="stylesheet" href="/interactive-visuals.css"><script defer src="/visual-controls.js"></script>':''}
<script src="/palette.js?v=1"></script>
<script type="application/ld+json">${JSON.stringify(schema)}</script>
<script type="application/json" id="guide-config">${JSON.stringify(config)}</script>
${['tools','expansion','guide-model','guides'].map(name=>'<script defer src="/'+name+'.js?v='+(visualMember&&name==='guides'?'visual1':'stage2')+'"></script>').join('\n')}
</head>
${header}
<main class="wrap guide" id="main">
<nav aria-label="Breadcrumb"><a href="/engineering.html">Engineering &amp; construction</a> &nbsp; / &nbsp; ${section}</nav>
<h1>${pageTitle}</h1><p>${pageDescription}</p>
<div class="panes"><section class="sheet">
<div class="bar"><h2>Inputs</h2><select aria-label="Unit system" id="system"><option>Metric</option><option>US customary</option></select></div>
<div class="inputs">${fields.map((label,i)=>'<label><span>'+label+'</span><input type="number" required inputmode="decimal" step="any" value="'+a[i]+'"></label>').join('')}</div>
<div class="bar"><small id="edited">Example 1 loaded</small><button id="clear">Clear</button></div>
</section>
<section class="answer"><div class="bar"><h2>${footing?'Quantity takeoff':'Result'}</h2><small>LIVE ESTIMATE</small></div>
<output aria-live="polite" id="answers"></output><div id="diagram"></div>${visualMember?'\n<div class="visual-toolbar" id="member-controls" aria-label="Concrete member view"><button type="button" id="member-plan" aria-pressed="false">Plan view</button><button type="button" id="member-left">Rotate left</button><button type="button" id="member-right">Rotate right</button></div>':''}
<div class="actions">${config.boq?'<a id="send">Add to BOQ →</a>':''}<button id="copy-result">Copy result</button><button id="print">Print / PDF</button></div>
${config.boq?'<small>Enter rates and export Excel or PDF in the BOQ.</small>':''}
</section></div>
<noscript>Enable JavaScript for live results. Both worked examples are available below.</noscript>
<section class="method"><h2>${footing?'How to calculate concrete for a footing':'How it works'}</h2><p class="equation">${footing?'Excavation (m³) = ':''}${formula} ${footing?'<br>Concrete (m³) = length × width × thickness in mm ÷ 1,000<br>Rebar (kg) = π × (diameter in mm ÷ 2,000)² × 7,850 × length per bar × bar count':''}</p>${footing?'\n<p>Measure length, width and excavation depth in metres. The first example uses a 4 m × 3 m footing, 200 mm thick, so the pour is 4 × 3 × 0.2 = 2.400 m³. The excavation uses its own depth of 1.5 m and comes to 18.000 m³.</p>':''}
<small>Formulas and examples use metric inputs. Quantities are for estimating only.</small></section>
<h2>Worked examples</h2><div class="panes">${cases.map((v,i)=>{
 const answers=solve(v);
 if(!answers.every(Number.isFinite))throw Error(id);
 return '<article class="sheet"><div class="bar"><strong>Example '+(i+1)+'</strong><button data-case="'+i+'">Load inputs ↗</button></div><p>'+fields.map((f,j)=>f+' = '+display(v[j])).join(' · ')+'</p><b>'+answers.map((x,j)=>(footing?['Excavation ','Concrete ','Rebar '][j]:'')+(footing?x.toFixed(3):display(x))+' '+units[j]).join(' · ')+'</b></article>';
}).join('')}</div>
<h2>Common questions</h2>
<details><summary>What should I check before using this result?</summary><p>${note}</p></details>
<details><summary>${config.boq?'How can I price this quantity?':'Can I save this calculation?'}</summary><p>${config.boq?'Choose Add to BOQ. Review the metric quantities and enter your own unit rates. The BOQ keeps existing lines in this tab and exports Excel and PDF.':'Choose Print / PDF and select Save as PDF in your browser, or copy the result to your notes.'}</p></details>
<h2>Related tools</h2><nav class="related">${related.map(link).join(' ')} ${footing?'<a href="/tools/rebar-weight.html">Rebar weight calculator</a> <a href="/boq.html">Construction BOQ builder</a>':'<a href="/boq.html">BOQ builder</a>'}</nav>
<aside id="sponsor" hidden aria-label="Sponsored placement"></aside></main>
${footer}`;
 write('tools/'+id+'.html',html);
}
function replace(file,marker,content,end){
 const start='<!-- '+marker+' -->',stop='<!-- end '+marker+' -->';
 const s=read(file);
 const block=start+'\n'+content+'\n'+stop;
 if(s.includes(start)){
   write(file,s.slice(0,s.indexOf(start))+block+s.slice(s.indexOf(stop)+stop.length));
   return;
 }
 if(!s.includes(end))throw Error(file);
 write(file,s.replace(end,block+'\n'+end));
}
const hubs=[...groups].map(([k,list])=>'<section class="hub-panel"><h2>'+k+'</h2><ul class="hub-links">'+list.map(id=>'<li>'+link(id)+'</li>').join('')+'</ul></section>').join('\n');
for(const file of ['engineering.html','sitemap.html'])replace(file,'guides','<div class="hub-details">'+hubs+'</div>','</main>');
replace('sitemap.xml','guides',guides.map(([id])=>'  <url><loc>https://itools.live'+url(id)+'</loc><lastmod>'+(id==='footing-estimate'?'2026-12-12':'2026-12-11')+'</lastmod></url>').join('\n'),'</urlset>');
write('takeoff.js',read('takeoff.js').replace(/const takeoffUnits = .*;/,'const takeoffUnits = '+JSON.stringify(Object.fromEntries(guides.filter(([id])=>isQuantity(id)).map(([id,u])=>[id,u])))+';'));
write('guide-links.js','const guideSlugs = new Set('+JSON.stringify(guides.map(([id])=>id))+');\nfor(const tool of catalog)if(guideSlugs.has(tool.slug))tool.href="/tools/"+tool.slug+".html";\n');
write('guide-routes.json',JSON.stringify(guides.map(([id])=>url(id)),null,2)+'\n');
