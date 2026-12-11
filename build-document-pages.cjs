const fs=require('node:fs');
const vm=require('node:vm');

const documents=vm.runInNewContext(fs.readFileSync('documents.js','utf8')+'\nArray.from(documentTools.values())');
const organizer={name:'PDF page organizer',slug:'pdf-page-organizer',subcategory:'PDF tools',
  help:'Combine PDFs and rearrange, rotate, remove or split pages using thumbnails.'};
const tools=[organizer,...documents];
const source=fs.readFileSync('tools/isolated-footing.html','utf8');
const header=source.slice(source.indexOf('<body>'),source.indexOf('<main'));
const footer=source.slice(source.indexOf('<footer'));
const href=id=>'/tools/'+id+'.html';
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const intro='<nav aria-label="Breadcrumb"><a href="/documents.html">Documents and OCR</a> / File tools</nav>';
const organizerPanel=`
<section class="card organizer-card">
<label>Add PDF files<input id="organizer-files" type="file" accept=".pdf,application/pdf" multiple></label>
<p>Select thumbnails, then use the toolbar to change their order or orientation.</p>
<div class="toolbar" aria-label="Page actions">
<button id="organizer-earlier" disabled>Move earlier</button><button id="organizer-later" disabled>Move later</button>
<button id="organizer-rotate" disabled>Rotate 90°</button><button id="organizer-remove" disabled>Remove</button>
<button id="organizer-undo" disabled>Undo remove</button>
<button id="organizer-export" class="primary" disabled>Prepare PDF</button><button id="organizer-split" disabled>Prepare selected pages as ZIP</button>
</div>
<p id="organizer-count">0 pages · 0 selected</p>
<p id="organizer-status" role="status"></p>
<a class="output-download" id="organizer-download" hidden></a>
<ol id="organizer-grid" aria-label="PDF pages in export order"></ol>
<small>Use up to 12 unencrypted files, 40 MB and 120 total pages. A ZIP can contain up to 30 selected pages.</small>
<small>Exports preserve page content. Review form fields, signatures, bookmarks and annotations separately.</small>
</section>`;
function render(tool){
  const isOrganizer=tool===organizer;
  const description=tool.help||'Process a file in your browser and download the result.';
  const script=isOrganizer?'pdf-organizer':'document-page';
  const related=tools.filter(item=>item!==tool&&item.subcategory===tool.subcategory).slice(0,3);
  const panel=isOrganizer?organizerPanel:`
<div class="workspace">
<section class="card">
<h2>Choose a file</h2>
<form id="document-form" data-tool="${tool.slug}">
<fieldset><div class="document-inputs" id="document-inputs"></div><button type="submit" class="primary">Process file</button></fieldset>
</form>
<small>Up to 40 MB per run.</small>
</section>
<section class="card">
<h2>Result</h2>
<p id="document-status" role="status">Select your file to begin.</p>
<img class="output-preview" id="document-preview" alt="Processed image" hidden>
<textarea id="document-result" dir="auto" aria-label="Extracted result text" readonly hidden></textarea>
<div class="toolbar"><a class="output-download" id="document-download" hidden></a><button id="document-copy" type="button" hidden>Copy text</button></div>
</section>
</div>`;
  fs.writeFileSync('.'+href(tool.slug),`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(tool.name)} | iTools</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="https://itools.live${href(tool.slug)}">
<link rel="icon" href="/itools-icon.svg">
<link rel="stylesheet" href="/style.css?v=ticker-1">
<link rel="stylesheet" href="/palette.css?v=1">
<link rel="stylesheet" href="/isolated.css">
<link rel="stylesheet" href="/documents-stage.css">
<script src="/palette.js?v=1"></script>
<script defer src="/tools.js?v=stage2"></script>
<script defer src="/documents.js?v=stage5"></script>
<script defer src="/${script}.js"></script>
</head>
${header}
<main class="wrap iso doc-workspace" id="main">
${intro}
<h1>${escape(tool.name)}</h1><p>${escape(description)}</p>
<noscript><p>Enable JavaScript to process your files.</p></noscript>
${panel}
<section class="card organizer-card"><h2>File handling</h2>
<p>Files are processed in this browser. Internet access may be needed to load processing and language libraries. Review converted text and documents before use.</p>
<p>${related.map(item=>'<a href="'+href(item.slug)+'">'+escape(item.name)+'</a>').join(' · ')}</p></section>
</main>
${footer}`);
}
tools.forEach(render);
fs.writeFileSync('document-routes.json',JSON.stringify(tools.map(tool=>href(tool.slug)),null,2)+'\n');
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
const groups=[...new Set(tools.map(tool=>tool.subcategory))];
const panels=groups.map(category=>'<section class="hub-panel"><h2>'+category+'</h2><ul class="hub-links">'+
  tools.filter(tool=>tool.subcategory===category).map(tool=>'<li><a href="'+href(tool.slug)+'">'+escape(tool.name)+'</a></li>').join('')+'</ul></section>').join('\n');
for(const f of ['documents.html','sitemap.html'])insert(f,'<!-- document pages -->','<!-- end document pages -->',panels,'</main>');
insert('sitemap.xml','<!-- document pages -->','<!-- end document pages -->',tools.map(tool=>'  <url><loc>https://itools.live'+href(tool.slug)+'</loc><lastmod>2026-12-11</lastmod></url>').join('\n'),'<!-- guides -->');
