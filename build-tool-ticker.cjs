const fs=require('node:fs');
const locales=require('./locales.cjs');
const localeRoutes=require('./locale-routes.json');
const englishTools=[
  ['/tools/rebar-weight.html','Rebar Weight'],
  ['/tools/footing-estimate.html','Footing Estimate'],
  ['/tools/room-finishes.html','Room Finishes'],
  ['/tools/solar-roof-fit.html','Solar Roof Fit'],
  ['/tools/loan-amortization.html','Loan Amortization'],
  ['/tools/pdf-page-organizer.html','PDF Page Organizer'],
  ['/tools/scanned-pdf-to-text-ocr.html','Scanned PDF OCR'],
  ['/boq.html','BOQ Builder']
];
const controls={
  en:['Tools','Pause','Play','Pause moving tool names','Play moving tool names'],
  ar:['الأدوات','إيقاف','تشغيل','إيقاف حركة أسماء الأدوات','تشغيل حركة أسماء الأدوات'],
  ur:['اوزار','روکیں','چلائیں','اوزار کے ناموں کی حرکت روکیں','اوزار کے ناموں کی حرکت چلائیں']
};
const paths=['index.html','directory.html','tool-finder.html','sitemap.html','tools/footing-estimate.html',
  'tools/solar-roof-fit.html','tools/loan-amortization.html',...localeRoutes.map(path=>path.slice(1)+(path.endsWith('/')?'index.html':''))];
function insert(contents,marker,section,anchor){
  const open='<!-- '+marker+' -->',close='<!-- end '+marker+' -->';
  const block=open+'\n'+section+'\n'+close+'\n';
  const index=contents.indexOf(open);
  if(index>=0){
    return contents.slice(0,index)+block+contents.slice(contents.indexOf(close,index)+close.length).replace(/^\n/,'');
  }
  if(!contents.includes(anchor))throw Error('Ticker markup needs '+anchor);
  return contents.replace(anchor,anchor+block);
}
const escape=text=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
for(const path of paths){
  const lang=/^(ar|ur)\//.exec(path)?.[1]??'en';
  const [label,pause,play,pauseLabel,playLabel]=controls[lang];
  const links=lang==='en'?englishTools:Object.entries(locales[lang].pages).map(([id,page])=>[
    '/'+lang+'/tools/'+id+'.html',page.title
  ]);
  const items=links.map(([href,title])=>'<li><a href="'+escape(href)+'">'+escape(title)+'</a></li>').join('');
  const section=`<section class="tool-ticker" aria-label="${escape(label)}" data-pause="${escape(pause)}" data-play="${escape(play)}" data-pause-label="${escape(pauseLabel)}" data-play-label="${escape(playLabel)}">
<div class="wrap tool-ticker-inner">
<span class="tool-ticker-label">${escape(label)}</span>
<div class="tool-ticker-viewport"><div class="tool-ticker-track"><ul>${items}</ul></div></div>
<button type="button" class="tool-ticker-toggle" hidden>${escape(pause)}</button>
</div>
</section>`;
  let html=fs.readFileSync(path,'utf8');
  html=insert(html,'tool ticker assets','<link rel="stylesheet" href="/tool-ticker.css">\n<script defer src="/tool-ticker.js"></script>','<meta charset="utf-8">');
  html=insert(html,'tool ticker',section,'</header>\n');
  fs.writeFileSync(path,html);
}
