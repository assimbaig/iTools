const fs=require('node:fs');
const {foundationModels,foundationTakeoff}=require('./foundation-model');
const source=fs.readFileSync('tools/isolated-footing.html','utf8');
const header=source.slice(source.indexOf('<body>'),source.indexOf('<main'));
const footer=source.slice(source.indexOf('<footer'));
const files=Object.entries(foundationModels);
const href=id=>'/tools/'+id+'.html';
const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
for(const [id,model] of files){
  const fields=model.fields.map(([name,unit,value,type])=>
    '<label>'+name+'<span><input type="number" inputmode="'+(type==='integer'?'numeric':'decimal')+'" min="0" step="'+(type==='integer'?'1':'any')+'" value="'+value+'" required>'+unit+'</span></label>').join('\n');
  const example=foundationTakeoff(id,model.fields.map(field=>field[2])).map(([name,q,unit])=>name+' '+format(q)+' '+unit).join(' · ');
  const description='Estimate quantities for '+model.name.toLowerCase()+'. Adjust metric dimensions, view the result and transfer quantities to your BOQ.';
  const listed=files.filter(([other,entry])=>other!==id&&entry.shape===model.shape).slice(0,3);
  const related=listed.map(([key,entry])=>'<a href="'+href(key)+'">'+entry.name+'</a>').join(' · ');
  fs.writeFileSync('.'+href(id),`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${model.name} calculator | iTools</title>
<meta name="description" content="${description}">
<link rel="canonical" href="https://itools.live${href(id)}">
<link rel="icon" href="/itools-icon.svg">
<link rel="stylesheet" href="/style.css?v=ticker-1">
<link rel="stylesheet" href="/palette.css?v=1">
<link rel="stylesheet" href="/isolated.css">
<link rel="stylesheet" href="/foundation.css">
<script src="/palette.js?v=1"></script>
<script defer src="/foundation-model.js"></script>
<script defer src="/foundation-view.js"></script>
<script defer src="/foundation-page.js"></script>
</head>
${header}
<main class="wrap iso foundation" data-foundation="${id}" id="main">
<nav aria-label="Breadcrumb"><a href="/engineering.html">Engineering and construction</a> / Foundation and earthwork</nav>
<h1>${model.name}</h1>
<p>${description}</p>
<div class="workspace">
<section class="card left inputs" aria-labelledby="input-title">
<h2 id="input-title">Measurements</h2>
<div class="fields">${fields}</div>
<div class="row"><button type="button" id="reset">Reset example</button><button type="button" id="add" disabled>Add to BOQ →</button></div>
<p id="foundation-status" role="status"></p>
<small>Enter unit rates and export Excel or PDF in the BOQ.</small>
</section>
<div class="right">
<section class="card model"><div class="row"><h2>Quantity sketch</h2>
<div class="view-controls" hidden><button id="switch-view">Show plan</button><button id="rotate">Rotate ↻</button></div></div>
<svg id="scene" viewBox="0 0 600 278" role="img" aria-label="${model.name} schematic"></svg>
<small>Schematic · One element or section is shown.</small>
</section>
<section class="summary"><h2>Calculated quantities</h2><ul id="results" aria-live="polite"></ul>
${id==='cut-fill-balance'?'<small>Exports the cut and fill quantities. Surplus or borrow is shown for comparison.</small>':''}
${id==='excavation-bulking'?'<small>Exports loose haul. Compacted yield is shown for comparison.</small>':''}
</section></div></div>
<section class="card rules"><h2>Measurement method</h2>
<p>${model.rule}</p><h2>Worked example</h2>
<p>${model.fields.map(([name,unit,value])=>name+' '+format(value)+' '+unit).join(' · ')}</p>
<p><strong>${example}</strong></p>
<p>For quantity and cost estimation. Use geometry and construction assumptions from approved project documents.</p>
<p><a href="/tools/isolated-footing.html">Isolated footing</a>${related?' · '+related:''} · <a href="/boq.html">BOQ builder</a></p>
</section></main>
${footer}`);
}
const routes=files.map(([id])=>href(id));
fs.writeFileSync('foundation-routes.json',JSON.stringify(routes,null,2)+'\n');
function insert(file,section,content,target) {
  const open=section==='foundation catalog'?'// foundation catalog':'<!-- '+section+' -->',close=section==='foundation catalog'?'// end foundation catalog':'<!-- end '+section+' -->';
  const current=fs.readFileSync(file,'utf8');
  const index=current.indexOf(open);
  const block=open+'\n'+content+'\n'+close;
  if(index>=0) {
    fs.writeFileSync(file,current.slice(0,index)+block+current.slice(current.indexOf(close,index)+close.length));
  } else {
    if(!current.includes(target))throw Error('Missing insertion marker in '+file);
    fs.writeFileSync(file,current.replace(target,block+'\n'+target));
  }
}
const list='<section class="hub-panel"><h2>Foundation and earthwork</h2><ul class="hub-links">'+files.map(([id,m])=>'<li><a href="'+href(id)+'">'+m.name+'</a></li>').join('')+'</ul></section>';
for(const f of ['sitemap.html','engineering.html']) insert(f,'foundation pages',list,'<!-- guides -->');
insert('sitemap.xml','foundation pages',routes.map(route=>'  <url><loc>https://itools.live'+route+'</loc><lastmod>2026-12-11</lastmod></url>').join('\n'),'<!-- guides -->');
insert('expansion.js','foundation catalog',files.map(([id,m])=>'catalog.push('+JSON.stringify({slug:id,name:m.name,category:'Construction estimates',subcategory:'Foundation and earthwork',href:href(id),fields:[]})+');').join('\n'),'// end of expansion');
