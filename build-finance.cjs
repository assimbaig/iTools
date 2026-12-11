const fs=require('node:fs');
const {models,calculate}=require('./finance-model');
const source=fs.readFileSync('tools/isolated-footing.html','utf8');
const header=source.slice(source.indexOf('<body>'),source.indexOf('<main'));
const footer=source.slice(source.indexOf('<footer'));
const entries=Object.entries(models);
const route=id=>'/tools/'+id+'.html';
const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:4});
const currencies=['SAR','PKR','AED','USD','EUR','GBP','QAR','OMR','KWD','BHD','INR'];
for(const [id,m] of entries){
  const currency=m.fields.some(([,unit])=>unit.includes('currency'));
  const example=calculate(id,m.fields.map(field=>field[2])).results
    .map(q=>q.name+' '+format(q.quantity)+' '+q.unit.replace('currency','SAR')).join(' · ');
  const fields=m.fields.map(([name,unit,value])=>
    '<label>'+name+'<span><input type="number" inputmode="decimal" min="0" step="any" value="'+value+'" required>'+unit+'</span></label>').join('\n');
  const description='Calculate '+m.name.toLowerCase()+' from your project inputs. Review the method and save your estimate.';
  const related=entries.filter(([key,entry])=>key!==id&&entry.category===m.category).slice(0,2);
  fs.writeFileSync('.'+route(id),`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${m.name} calculator | iTools</title>
<meta name="description" content="${description}">
<link rel="canonical" href="https://itools.live${route(id)}">
<link rel="icon" href="/itools-icon.svg">
<link rel="stylesheet" href="/style.css?v=ticker-1">
<link rel="stylesheet" href="/palette.css?v=1">
<link rel="stylesheet" href="/isolated.css">
<link rel="stylesheet" href="/foundation.css">
<link rel="stylesheet" href="/project.css">
<link rel="stylesheet" href="/finance.css">${id==='loan-amortization'?'\n<link rel="stylesheet" href="/interactive-visuals.css"><script defer src="/visual-controls.js"></script>':''}
<script src="/palette.js?v=1"></script>
<script defer src="/finance-model.js"></script>
<script defer src="/finance-page.js${id==='loan-amortization'?'?v=visual1':''}"></script>
</head>
${header}
<main class="wrap iso foundation project-tools finance" data-finance-tool="${id}" id="main">
<nav aria-label="Breadcrumb"><a href="/everyday.html">Everyday and work</a> / ${m.category}</nav>
<h1>${m.name}</h1>
<div class="workspace">
<section class="card left inputs" aria-labelledby="input-title">
<h2 id="input-title">Inputs</h2>
${currency?'<label class="currency-select">Currency <select id="project-currency">'+currencies.map(code=>'<option>'+code+'</option>').join('')+'</select></label>':''}
<div class="fields">${fields}</div>
<div class="row"><button type="button" id="reset">Reset example</button></div>
<p id="project-status" role="status"></p>
</section>
<div class="right">
<section class="summary"><h2>Results</h2><ul id="results" aria-live="polite"></ul></section>
${m.bars.length?'<section class="card model"><h2>Result comparison</h2><div id="project-chart"></div></section>':''}
<div class="row actions"><button type="button" id="project-csv" disabled>Export CSV</button><button type="button" id="project-print" disabled>Print or save as PDF</button></div>
</div></div>${id==='loan-amortization'?'\n<section class="card loan-visual" id="loan-visual" hidden><h2>Remaining loan balance</h2><figure><svg id="loan-curve" viewBox="0 0 460 190" role="img" aria-label="Remaining balance over time"></svg></figure><label for="loan-month">Inspect repayment month</label><input id="loan-month" type="range" min="0" max="60" value="0"><p class="month-detail" id="loan-month-detail" role="status"></p></section>':''}
${id==='loan-amortization'?'<section class="card schedule" id="schedule" hidden><h2>Monthly repayment schedule · <span id="schedule-currency"></span></h2><div class="table-scroll" tabindex="0" aria-label="Monthly repayment schedule"><table><thead><tr><th scope="col">Month</th><th scope="col">Payment</th><th scope="col">Principal</th><th scope="col">Interest</th><th scope="col">Balance</th></tr></thead><tbody id="amortization-rows"></tbody></table></div><small>Amounts are rounded for display. CSV retains added precision.</small></section>':''}
<section class="card rules"><h2>Calculation method</h2><p>${m.rule}</p>
${id==='loan-amortization'?'<p><a href="https://www.consumerfinance.gov/ask-cfpb/what-is-amortization-and-how-could-it-affect-my-auto-loan-en-771/">CFPB guide to loan amortization</a></p>':''}
${id==='target-profit-sales'?'<p><a href="https://www.sba.gov/counseling/plan-your-business/break-even-point-calculator/">SBA break-even method</a></p>':''}
<h2>Worked example</h2><p>${m.fields.map(([name,unit,value])=>name+' '+format(value)+' '+unit.replace('currency','SAR')).join(' · ')}</p><p><strong>${example}</strong></p>
<p>${related.map(([key,entry])=>'<a href="'+route(key)+'">'+entry.name+'</a>').join(' · ')}</p>
</section></main>
${footer}`);
}
fs.writeFileSync('finance-routes.json',JSON.stringify(entries.map(([id])=>route(id)),null,2)+'\n');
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
const panels=['Loans and savings','Business finance'].map(category=>'<section class="hub-panel"><h2>'+category+'</h2><ul class="hub-links">'+
  entries.filter(([,m])=>m.category===category).map(([id,m])=>'<li><a href="'+route(id)+'">'+m.name+'</a></li>').join('')+'</ul></section>').join('\n');
for(const f of ['everyday.html','sitemap.html'])insert(f,'<!-- finance pages -->','<!-- end finance pages -->',panels,'</main>');
insert('sitemap.xml','<!-- finance pages -->','<!-- end finance pages -->',entries.map(([id])=>'  <url><loc>https://itools.live'+route(id)+'</loc><lastmod>2026-12-11</lastmod></url>').join('\n'),'<!-- guides -->');
insert('expansion.js','// finance catalog','// end finance catalog',entries.map(([slug,m])=>
  'catalog.push('+JSON.stringify({slug,name:m.name,category:'Business',subcategory:m.category,href:route(slug),fields:[]})+');').join('\n'),'// end of expansion');
