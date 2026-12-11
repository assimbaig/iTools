const fs=require('node:fs');
const vm=require('node:vm');
const locales=require('./locales.cjs');
const services=require('./services-model');
const finance=require('./finance-model');
const beamSource=['tools.js','expansion.js','guide-model.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
const footing=vm.runInNewContext(beamSource+'\nmodel("footing-estimate")');
const definitions={
  'footing-estimate':{defaults:[4,3,1.5,200,12,8,10],units:['m','m','m','mm','mm','m','qty'],results:['m³','m³','kg']},
  'solar-roof-fit':{defaults:services.models['solar-roof-fit'].fields.map(field=>field[2]),units:['m','m','m','m','m','m','W'],results:['qty','qty','qty','kWp']},
  'loan-amortization':{defaults:finance.models['loan-amortization'].fields.map(field=>field[2]),units:['currency','%','months'],results:['currency','currency','currency']}
};
if(footing.fields.length!==definitions['footing-estimate'].units.length)throw Error('Check the translated footing fields.');
const targets=['home',...Object.keys(definitions)];
const site='https://itools.live';
const route=(key,id)=>{
  const root=key==='en'?'':'/'+key;
  return id==='home'?root+'/':root+'/tools/'+id+'.html';
};
const languages={en:'English',ar:'العربية',ur:'اردو'};
function tags(id){
  return [...Object.keys(languages),'x-default'].map(code=>'<link rel="alternate" hreflang="'+code+'" href="'+site+route(code==='x-default'?'en':code,id)+'">').join('\n');
}
function switcher(current,id,label){
  return '<nav class="language-links" aria-label="'+label+'">'+Object.entries(languages).map(([lang,text])=>
    '<a lang="'+lang+'" hreflang="'+lang+'" href="'+route(lang,id)+'"'+(current===lang?' aria-current="page"':'')+'>'+text+'</a>').join('')+'</nav>';
}
function shell(key,id,title,description,body,scripts=''){
  const data=locales[key];
  return `<!doctype html>
<html lang="${key}" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${site+route(key,id)}">
${tags(id)}
<link rel="stylesheet" href="/style.css?v=ticker-1">
<link rel="stylesheet" href="/localized.css">
<link rel="icon" href="/itools-icon.svg">
${scripts}
</head>
<body>
<a href="#main" class="locale-skip">${data.skip}</a>
<header class="site-header"><div class="wrap locale-header">
<a class="logo" href="${route(key,'home')}" aria-label="${data.home}"><img src="/itools-logo.svg" width="180" height="61" alt="iTools"></a>
${switcher(key,id,data.switcher)}
</div></header>
<main class="wrap local-page" id="main">
${body}
</main>
<footer class="wrap locale-footer"><span>${data.footer}</span><a href="/sitemap.html">${data.siteMap}</a><a href="/privacy.html">${data.privacy}</a></footer>
</body></html>
`;
}
const exported=[];
for(const [key,data] of Object.entries(locales)){
  fs.mkdirSync(key+'/tools',{recursive:true});
  const localLinks=Object.entries(data.pages).map(([id,page])=>'<li><a href="'+route(key,id)+'"><strong>'+page.title+'</strong><span>'+page.description+'</span></a></li>').join('\n');
  fs.writeFileSync(key+'/index.html',shell(key,'home',data.home,data.tagline,`
<section class="locale-hero"><h1>${data.home}</h1><p>${data.tagline}</p><p>${data.intro}</p></section>
<section aria-labelledby="local-tools-title"><h2 id="local-tools-title">${data.tools}</h2><ul class="local-tools">${localLinks}</ul></section>
<p><a href="/directory.html">${data.englishDirectory}</a></p>`));
  exported.push(route(key,'home'));
  for(const [id,page] of Object.entries(data.pages)){
    const setup=definitions[id],loan=id==='loan-amortization',roof=id==='solar-roof-fit';
    if(page.fields.length!==setup.defaults.length||page.names.length!==setup.results.length)throw Error('Locale fields out of sync for '+id);
    const fields=page.fields.map((label,index)=>{
      const unit=setup.units[index];
      return '<label><span>'+label+'</span><span class="local-input"><input dir="ltr" type="text" inputmode="'+
        (unit==='qty'||unit==='months'?'numeric':'decimal')+'" maxlength="32" value="'+setup.defaults[index]+'" required><span>'+
        (unit==='currency'?data.currency:data.units[unit])+'</span></span></label>';
    }).join('\n');
    const scripts=loan?['finance-model']:roof?['services-model']:['tools','expansion','guide-model'];
    const currency=loan?'<label class="local-currency">'+data.currencyLabel+' <select id="localized-currency">'+
      ['SAR','PKR','AED','USD','EUR','GBP','QAR','OMR','KWD','BHD','INR'].map(code=>'<option value="'+code+'"'+(code===data.currency?' selected':'')+'>'+code+'</option>').join('')+'</select></label><small>'+data.currencyNote+'</small>':'';
    const config={id,locale:data.locale,values:setup.defaults,resultUnits:setup.results,labels:page.names,units:data.units,
      missing:data.missing,invalid:data.invalid,noFit:data.noFit,scheduleCols:data.scheduleCols};
    const schedule=loan?'<section class="local-panel local-schedule" id="localized-schedule" hidden><h2>'+data.schedule+
      '</h2><div class="local-table" tabindex="0"><table><thead><tr>'+data.scheduleCols.map(c=>'<th scope="col">'+c+'</th>').join('')+
      '</tr></thead><tbody id="localized-months"></tbody></table></div><button type="button" id="localized-csv">'+data.csv+'</button></section>':'';
    const controls=loan?'':'<a class="local-primary" id="localized-boq" hidden>'+data.send+'</a><small>'+data.boqNote+'</small>';
    const diagram=roof?'<svg id="localized-layout" viewBox="0 0 420 164" role="img" aria-label="'+page.title+'"></svg>':'';
    fs.writeFileSync(key+route('en',id),shell(key,id,page.title+' | iTools',page.description,`
<nav class="local-crumb"><a href="${route(key,'home')}">${data.home}</a></nav>
<h1>${page.title}</h1><p>${page.description}</p>
<div class="local-workspace">
<section class="local-panel"><h2>${data.inputs}</h2>
${currency}
<div class="local-fields">${fields}</div>
<div class="local-actions"><button id="localized-example" type="button">${data.example}</button>${roof?'<button id="localized-rotate" type="button">'+data.rotate+'</button>':''}</div>
</section>
<section class="local-panel local-results"><h2>${data.results}</h2>
<ul id="localized-results" aria-live="polite"></ul>${diagram}
<p id="localized-status" role="status"></p>
${controls}
</section></div>
${schedule}
<section class="local-panel local-method"><h2>${data.method}</h2><p>${page.method}</p><h2>${data.working}</h2><p>${page.example}</p><small>${data.estimated}</small></section>
<script type="application/json" id="localized-config">${JSON.stringify(config)}</script>`,
      [...scripts,'localized-number','localized-page'].map(name=>'<script defer src="/'+name+'.js"></script>').join('\n')));
    exported.push(route(key,id));
  }
}
function marker(file,name,block,anchor){
  const start='<!-- '+name+' -->',end='<!-- end '+name+' -->';
  const old=fs.readFileSync(file,'utf8'),section=start+'\n'+block+'\n'+end+'\n';
  const index=old.indexOf(start);
  if(index>=0){
    fs.writeFileSync(file,old.slice(0,index)+section+old.slice(old.indexOf(end,index)+end.length).replace(/^\n/,''));
  }else{
    if(!old.includes(anchor))throw Error('Missing '+anchor+' in '+file);
    fs.writeFileSync(file,old.replace(anchor,section+anchor));
  }
}
for(const id of targets){
  const file=id==='home'?'index.html':'.'+route('en',id);
  marker(file,'language alternates',tags(id),'</head>');
  marker(file,'language picker','<link rel="stylesheet" href="/localized.css">','</head>');
  marker(file,'language navigation','<div class="wrap english-language-links">'+switcher('en',id,'Choose a language')+'</div>','<main');
}
marker('sitemap.html','localized pages','<section class="hub-panel"><h2>Arabic and Urdu</h2><ul class="hub-links">'+
  Object.entries(locales).map(([code,data])=>targets.map(id=>'<li><a href="'+route(code,id)+'" lang="'+code+'">'+(id==='home'?data.home:data.pages[id].title)+'</a></li>').join('')).join('')+'</ul></section>','</main>');
marker('sitemap.xml','localized pages',exported.map(path=>'  <url><loc>'+site+path+'</loc><lastmod>2026-12-11</lastmod></url>').join('\n'),'</urlset>');
fs.writeFileSync('locale-routes.json',JSON.stringify(exported,null,2)+'\n');
