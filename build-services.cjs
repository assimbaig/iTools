const fs=require('node:fs');
const {models,calculate,boq}=require('./services-model');
const source=fs.readFileSync('tools/isolated-footing.html','utf8');
const header=source.slice(source.indexOf('<body>'),source.indexOf('<main'));
const footer=source.slice(source.indexOf('<footer'));
const catalog=Object.entries(models);
const route=id=>'/tools/'+id+'.html';
const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
for(const [id,m] of catalog){
  const values=m.fields.map(field=>field[2]);
  const transferable=boq({id,values}).length>0;
  const example=calculate(id,values).map(q=>q.name+' '+format(q.quantity)+' '+q.unit).join(' · ');
  const roofControls='<div class="visual-toolbar"><button type="button" id="rotate-modules">Rotate modules 90°</button></div><small class="visual-note" id="roof-alternate" role="status"></small>';
  const fields=m.fields.map(([name,unit,value,type])=>
    '<label>'+name+'<span><input type="number" inputmode="'+(type==='integer'?'numeric':'decimal')+'" min="0" step="'+(type==='integer'?'1':'any')+'" value="'+value+'" required>'+unit+'</span></label>').join('\n');
  const description='Estimate '+m.name.toLowerCase()+' using metric measurements. Review the method and transfer order quantities into a priced BOQ.';
  const related=catalog.filter(([key,entry])=>key!==id&&entry.category===m.category).slice(0,2);
  fs.writeFileSync('.'+route(id),`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${m.name} calculator | iTools</title>
<meta name="description" content="${description}">
<link rel="canonical" href="https://itools.live${route(id)}">
<link rel="icon" href="/itools-icon.svg">
<link rel="stylesheet" href="/style.css?v=ticker-1">
<link rel="stylesheet" href="/palette.css?v=1">
<link rel="stylesheet" href="/isolated.css">
<link rel="stylesheet" href="/foundation.css">
<link rel="stylesheet" href="/finishes.css">
<link rel="stylesheet" href="/services.css">${id==='solar-roof-fit'?'\n<link rel="stylesheet" href="/interactive-visuals.css">':''}
<script src="/palette.js?v=1"></script>
<script defer src="/services-model.js"></script>
<script defer src="/services-page.js${id==='solar-roof-fit'?'?v=visual1':''}"></script>
</head>
${header}
<main class="wrap iso foundation finishes services" data-services="${id}" id="main">
<nav aria-label="Breadcrumb"><a href="/engineering.html">Engineering and construction</a> / ${m.category}</nav>
<h1>${m.name}</h1>
<div class="workspace">
<section class="card left inputs" aria-labelledby="input-title">
<h2 id="input-title">Measurements</h2><div class="fields">${fields}</div>
<div class="row"><button type="button" id="reset">Reset example</button>${transferable?'<button type="button" id="add" disabled>Add to BOQ →</button>':''}</div>
<p id="service-status" role="status"></p>
${transferable?'<small>Transfer quantities for pricing and Excel or PDF export.</small>':''}
</section>
<div class="right">
${m.sketch?'<section class="card model"><h2>Measurement sketch</h2><svg id="service-drawing" viewBox="0 0 440 200" role="img" aria-label="'+m.name+' schematic"></svg>'+(id==='solar-roof-fit'?roofControls:'')+'<small>Schematic · dimensions and allowances follow the entered detail.</small></section>':''}
<section class="summary"><h2>Calculated quantities</h2><ul id="results" aria-live="polite"></ul></section>
</div></div>
<section class="card rules"><h2>Measurement method</h2><p>${m.rule}</p>
<h2>Worked example</h2><p>${m.fields.map(([name,unit,value])=>name+' '+format(value)+' '+unit).join(' · ')}</p><p><strong>${example}</strong></p>
<p>${related.map(([key,entry])=>'<a href="'+route(key)+'">'+entry.name+'</a>').join(' · ')} · <a href="/boq.html">BOQ builder</a></p>
</section></main>
${footer}`);
}
fs.writeFileSync('services-routes.json',JSON.stringify(catalog.map(([id])=>route(id)),null,2)+'\n');
function insert(file,open,close,content,target){
  const old=fs.readFileSync(file,'utf8');
  const block=open+'\n'+content+'\n'+close;
  if(old.includes(open)){
    fs.writeFileSync(file,old.slice(0,old.indexOf(open))+block+old.slice(old.indexOf(close)+close.length));
  }else{
    if(!old.includes(target))throw Error('Missing insertion marker in '+file);
    fs.writeFileSync(file,old.replace(target,block+'\n'+target));
  }
}
const panels=['Electrical estimating','Mechanical and plumbing','Solar estimation'].map(category=>'<section class="hub-panel"><h2>'+category+'</h2><ul class="hub-links">'+
  catalog.filter(([,m])=>m.category===category).map(([id,m])=>'<li><a href="'+route(id)+'">'+m.name+'</a></li>').join('')+'</ul></section>').join('\n');
for(const f of ['engineering.html','sitemap.html'])insert(f,'<!-- services pages -->','<!-- end services pages -->',panels,'<!-- guides -->');
insert('sitemap.xml','<!-- services pages -->','<!-- end services pages -->',catalog.map(([id])=>'  <url><loc>https://itools.live'+route(id)+'</loc><lastmod>2026-12-11</lastmod></url>').join('\n'),'<!-- guides -->');
insert('expansion.js','// services catalog','// end services catalog',catalog.map(([slug,m])=>
  'catalog.push('+JSON.stringify({slug,name:m.name,category:'Construction estimates',subcategory:m.category,href:route(slug),fields:[]})+');').join('\n'),'// end of expansion');
