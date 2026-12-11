const fs=require('node:fs');
const {models,calculate,boq}=require('./reinforcement-model');
const source=fs.readFileSync('tools/isolated-footing.html','utf8');
const header=source.slice(source.indexOf('<body>'),source.indexOf('<main'));
const footer=source.slice(source.indexOf('<footer'));
const bbs='bar-bending-schedule';
const catalog=Object.entries(models).map(([id,m])=>[id,m.name,id.startsWith('rebar-')||id.includes('bar-')||id.includes('link-')?'Reinforcement':'Concrete quantities']);
catalog.unshift([bbs,'Bar bending schedule','Reinforcement']);
const route=id=>'/tools/'+id+'.html';
const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:4});
function render(id,title,summary,body,scripts){
  fs.writeFileSync('.'+route(id),`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | iTools</title>
<meta name="description" content="${summary}">
<link rel="canonical" href="https://itools.live${route(id)}">
<link rel="icon" href="/itools-icon.svg">
<link rel="stylesheet" href="/style.css?v=ticker-1">
<link rel="stylesheet" href="/palette.css?v=1">
<link rel="stylesheet" href="/isolated.css">
<link rel="stylesheet" href="/foundation.css">
<link rel="stylesheet" href="/reinforcement.css">
<script src="/palette.js?v=1"></script>
${['reinforcement-model','reinforcement-handoff',...scripts].map(file=>'<script defer src="/'+file+'.js"></script>').join('\n')}
</head>
${header}
${body}
${footer}`);
}
const crumb='<nav aria-label="Breadcrumb"><a href="/engineering.html">Engineering and construction</a> / Reinforcement and concrete</nav>';
render(bbs,'Bar bending schedule','Build a bar bending schedule with bar marks, shape, diameter, cut length, quantity and theoretical mass. Export CSV or transfer to a BOQ.',`
<main class="wrap iso bbs" id="main">
${crumb}
<h1>Bar bending schedule</h1>
<p>Enter developed cut lengths and bar counts from your drawings. Select a shape for each bar mark.</p>
<section class="summary bbs-summary"><div class="row"><div><small>TOTAL THEORETICAL STEEL</small><strong id="bbs-total" aria-live="polite"></strong></div><span id="bbs-count"></span></div></section>
<section class="card">
<table><thead><tr><th scope="col">Bar mark</th><th scope="col">Shape</th><th scope="col">Diameter (mm)</th><th scope="col">Cut length (m)</th><th scope="col">Quantity</th><th scope="col">Mass</th><th scope="col">Action</th></tr></thead>
<tbody id="bbs-rows"></tbody></table>
<p id="bbs-status" role="status"></p>
<div class="row actions">
<button id="bbs-restore">Add bar mark</button><button id="bbs-example">Load example</button><button id="bbs-csv" disabled>Export CSV</button><button id="bbs-boq" disabled>Send to BOQ →</button>
</div>
<small>The draft stays in this tab. Export CSV to retain the schedule, or price it in the BOQ and export Excel or PDF.</small>
</section>
<section class="card rules" style="margin-top:18px"><h2>Measurement method</h2>
<p>Mass equals steel density of 7,850 kg/m³ × circular bar area × developed cut length × quantity.</p>
<p>Use the cut length for each bar, including the specified bends, hooks and laps. Select the shape as a schedule label. Measure an <a href="/tools/l-bar-cut-length.html">L-bar</a>, <a href="/tools/u-bar-cut-length.html">U-bar</a> or <a href="/tools/rectangular-link-cut-length.html">rectangular link</a> from its centreline geometry.</p></section>
</main>`,['bbs']);
for(const [id,m] of Object.entries(models)){
  const values=m.fields.map(field=>field[2]);
  const transferable=boq({id,values}).length>0;
  const example=calculate(id,values).map(r=>r.name+' '+format(r.quantity)+' '+r.unit).join(' · ');
  const fields=m.fields.map(([name,unit,value,type])=>
    '<label>'+name+'<span><input type="number" inputmode="'+(type==='count'?'numeric':'decimal')+'" min="0" step="'+(type==='count'?'1':'any')+'" value="'+value+'" required>'+unit+'</span></label>').join('\n');
  const visualization=m.sketch!=='loads';
  render(id,m.name+' calculator','Measure '+m.name.toLowerCase()+' using metric project inputs. See formulas and a worked example.',`
<main class="wrap iso foundation reinforcement" data-reinforcement="${id}" id="main">
${crumb}
<h1>${m.name}</h1><p>${m.rule.split('. ')[0]}.</p>
<div class="workspace">
<section class="card left inputs" aria-labelledby="input-title">
<h2 id="input-title">Measurements</h2><div class="fields">${fields}</div>
<div class="row"><button type="button" id="reset">Reset example</button>${transferable?'<button type="button" id="add" disabled>Add to BOQ →</button>':''}</div>
<p id="reinforcement-status" role="status"></p>
${transferable?'<small>Enter unit rates and export Excel or PDF in the BOQ.</small>':''}
</section>
<div class="right${visualization?'':' no-sketch'}">
${visualization?'<section class="card model"><h2>Measurement sketch</h2><svg id="scene" viewBox="0 0 400 204" role="img" aria-label="'+m.name+' schematic"></svg></section>':''}
<section class="summary"><h2>Calculated quantities</h2><ul id="results" aria-live="polite"></ul></section>
</div></div>
<section class="card rules"><h2>Measurement method</h2><p>${m.rule}</p>
<h2>Worked example</h2><p>${m.fields.map(([name,unit,value])=>name+' '+format(value)+' '+unit).join(' · ')}</p><p><strong>${example}</strong></p>
<p><a href="/tools/bar-bending-schedule.html">Bar bending schedule</a> · <a href="/boq.html">BOQ builder</a></p>
</section></main>`,visualization?['reinforcement-view','reinforcement-page']:['reinforcement-page']);
}
fs.writeFileSync('reinforcement-routes.json',JSON.stringify(catalog.map(([id])=>route(id)),null,2)+'\n');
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
const panels=['Reinforcement','Concrete quantities'].map(section=>'<section class="hub-panel"><h2>'+section+'</h2><ul class="hub-links">'+
  catalog.filter(([, ,group])=>group===section).map(([id,title])=>'<li><a href="'+route(id)+'">'+title+'</a></li>').join('')+'</ul></section>').join('\n');
for(const f of ['engineering.html','sitemap.html'])insert(f,'<!-- reinforcement pages -->','<!-- end reinforcement pages -->',panels,'<!-- guides -->');
insert('sitemap.xml','<!-- reinforcement pages -->','<!-- end reinforcement pages -->',catalog.map(([id])=>'  <url><loc>https://itools.live'+route(id)+'</loc><lastmod>2026-12-11</lastmod></url>').join('\n'),'<!-- guides -->');
insert('expansion.js','// reinforcement catalog','// end reinforcement catalog',catalog.map(([slug,name,subcategory])=>
  'catalog.push('+JSON.stringify({slug,name,category:'Construction estimates',subcategory,href:route(slug),fields:[]})+');').join('\n'),'// end of expansion');
