const documentLibraries = {
  pdf: ['PDFLib','https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'],
  docx: ['mammoth','https://cdn.jsdelivr.net/npm/mammoth@1.9.0/mammoth.browser.min.js'],
  ocr: ['Tesseract','https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js']
};
const loadingLibraries = new Map();
function library(name) {
  const [globalName,url] = documentLibraries[name];
  if (globalThis[globalName]) return Promise.resolve(globalThis[globalName]);
  if (!loadingLibraries.has(name)) {
    const pending = new Promise((resolve,reject)=>{
      const script = document.createElement('script');
      script.src = url;
      const timer = setTimeout(()=>script.onerror(),30000);
      script.onload = ()=>{
        clearTimeout(timer);
        if (globalThis[globalName]) resolve(globalThis[globalName]);
        else reject(new Error('The processing library did not initialize.'));
      };
      script.onerror = ()=>{
        clearTimeout(timer);
        script.remove();
        reject(new Error('The processing library could not load. Check your connection and retry.'));
      };
      document.head.append(script);
    });
    loadingLibraries.set(name,pending);
    pending.catch(()=>loadingLibraries.delete(name));
  }
  return loadingLibraries.get(name);
}
const fileField = (label,accept,multiple = false) => [label,'file',{accept,multiple}];
const download = (filename,bytes,type) => ({filename,blob:new Blob([bytes],{type})});
const textFile = (filename,body) => download(filename,body,'text/plain;charset=utf-8');
const documentTools = new Map();
function documentTool(name,subcategory,fields,calculate,help = '') {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  documentTools.set(slug,{name,category:'Documents & OCR',subcategory,slug,fields,calculate,help});
}
const images = '.png,.jpg,.jpeg,.webp,.bmp,.gif,.tif,.tiff';
documentTool('Free image OCR','Text recognition',[fileField('Image',images),['Language',['English','Arabic','Urdu','English + Arabic']]],async (file,language)=>{
  const worker = await startOcr(language);
  try {
    const scan = await worker.recognize(file);
    const result = scan.data.text.trim();
    return result ? {...textFile('ocr-result.txt',result),text:result} : 'No text was recognized. Try a clearer image.';
  } finally {
    await worker.terminate();
  }
},'Extract text from an image. Internet is required to load the OCR engine and language files. The selected image is processed on your device.');

async function startOcr(language) {
  const {createWorker} = await library('ocr');
  const languages = {English:'eng',Arabic:'ara',Urdu:'urd','English + Arabic':['eng','ara']};
  let expire;
  let expired = false;
  const workerBoot = new Promise((_,reject)=>{
    expire = setTimeout(()=>{
      expired = true;
      reject(new Error('The OCR engine took too long to start. Check your connection and retry.'));
    },60000);
  });
  const pending = createWorker(languages[language],1,{errorHandler:()=>{}}).then(async worker=>{
    if (expired) await worker.terminate();
    return worker;
  });
  return Promise.race([pending,workerBoot]).finally(()=>clearTimeout(expire));
}

documentTool('DOCX to plain text','Document conversion',[fileField('Word document','.docx')], async file=>{
  const docx = await library('docx');
  const {value} = await docx.extractRawText({arrayBuffer:await file.arrayBuffer()});
  return {...textFile('document.txt',value),text:value};
},'Extracts text from DOCX. Formatting and embedded images are omitted.');

documentTool('Plain text to HTML document','Document conversion',[fileField('Text document','.txt')],async file=>{
  const body = (await file.text()).replace(/[&<>]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[ch]);
  return download('document.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>Converted document</title><pre style="white-space:pre-wrap">'+body+'</pre></html>','text/html;charset=utf-8');
});

function readCsv(source) {
  const rows = [];
  const text = source.replace(/^\uFEFF/,'');
  let row = [], value = '', quoted = false, afterQuote = false;
  for (let i=0; i<text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') value += ch;
      else if (text[i+1] === '"') { value += '"'; i++; }
      else { quoted = false; afterQuote = true; }
    } else if (ch === ',' || ch === '\n' || ch === '\r') {
      row.push(value); value = ''; afterQuote = false;
      if (ch !== ',') {
        if (ch === '\r' && text[i+1] === '\n') i++;
        rows.push(row); row = [];
      }
    } else if (ch === '"' && !value && !afterQuote) quoted = true;
    else if (afterQuote || ch === '"') fail('Invalid quote placement in the CSV.');
    else value += ch;
  }
  if (quoted) fail('The CSV contains an unclosed quoted field.');
  if (row.length || value || afterQuote) rows.push([...row,value]);
  return rows;
}
documentTool('CSV file to JSON','Spreadsheet conversion',[fileField('CSV file','.csv')],async file=>{
  const [headers,...rows] = readCsv(await file.text());
  if (!headers?.length || headers.some(header=>!header.trim()) || new Set(headers).size !== headers.length)
    fail('Use a header row with unique, non-empty column names.');
  if (rows.some(row=>row.length !== headers.length)) fail('Every row must have the same number of columns as the header.');
  const text = JSON.stringify(rows.map(row=>Object.fromEntries(headers.map((key,i)=>[key,row[i]]))),null,2);
  return {...download('converted.json',text,'application/json'),text};
});
documentTool('JSON file to CSV','Spreadsheet conversion',[fileField('JSON file','.json')],async file=>{
  const rows = JSON.parse(await file.text());
  if (!Array.isArray(rows) || !rows.length || rows.some(row=>!row || typeof row !== 'object' || Array.isArray(row))) fail('Use a non-empty JSON array of objects.');
  const columns = [...new Set(rows.flatMap(Object.keys))];
  if (!columns.length) fail('The objects have no columns to export.');
  const cell = value=>{
    let string = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    if (typeof value === 'string' && /^[\s]*[=+@-]|^[\t\r\n]/.test(string)) string = "'"+string;
    return '"'+string.replaceAll('"','""')+'"';
  };
  const text = [columns.map(cell),...rows.map(row=>columns.map(key=>cell(Object.hasOwn(row,key)?row[key]:'')))].map(row=>row.join(',')).join('\r\n');
  return {...download('converted.csv',text,'text/csv;charset=utf-8'),text};
});

documentTool('Merge PDF files','PDF tools',[fileField('PDFs in merge order','.pdf',true)],async files=>{
  if (files.length < 2) fail('Select at least two PDF files.');
  const {PDFDocument} = await library('pdf');
  const output = await PDFDocument.create();
  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const pages = await output.copyPages(source,source.getPageIndices());
    pages.forEach(page=>output.addPage(page));
  }
  return download('merged.pdf',await output.save(),'application/pdf');
},'The file picker’s selection order determines the merge order. Use unencrypted PDFs.');
documentTool('Extract PDF page range','PDF tools',[fileField('PDF file','.pdf'),['First page','number','1'],['Last page','number','1']],async (file,start,end)=>{
  positive(integer(start)); integer(end);
  const {PDFDocument} = await library('pdf');
  const source = await PDFDocument.load(await file.arrayBuffer());
  if (end < start || end > source.getPageCount()) fail('Choose an ordered range within the document’s page count.');
  const output = await PDFDocument.create();
  const indices = Array.from({length:end-start+1},(_,i)=>i+start-1);
  (await output.copyPages(source,indices)).forEach(page=>output.addPage(page));
  return download('pages.pdf',await output.save(),'application/pdf');
});
documentTool('JPG or PNG to PDF','PDF tools',[fileField('Images','.jpg,.jpeg,.png',true)],async files=>{
  const {PDFDocument} = await library('pdf');
  const output = await PDFDocument.create();
  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const image = /\.png$/i.test(file.name) ? await output.embedPng(bytes) : await output.embedJpg(bytes);
    const scale = Math.min(595/image.width,842/image.height);
    const width = image.width*scale, height = image.height*scale;
    output.addPage([595,842]).drawImage(image,{x:(595-width)/2,y:(842-height)/2,width,height});
  }
  return download('images.pdf',await output.save(),'application/pdf');
},'Places one image per A4 page.');

async function convertImage(file,type,maxWidth,quality) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  try {
    const scale = maxWidth ? Math.min(1,maxWidth/image.width) : 1;
    if (Math.round(image.width*scale)*Math.round(image.height*scale)>25000000) fail('Use an image below 25 megapixels or choose a smaller output width.');
    canvas.width = Math.max(1,Math.round(image.width*scale));
    canvas.height = Math.max(1,Math.round(image.height*scale));
    const context = canvas.getContext('2d');
    if (type === 'image/jpeg') {
      context.fillStyle = '#fff';
      context.fillRect(0,0,canvas.width,canvas.height);
    }
    context.drawImage(image,0,0,canvas.width,canvas.height);
    const blob = await new Promise(resolve=>canvas.toBlob(resolve,type,quality));
    if (!blob || blob.type !== type) fail('Your browser could not export this image format.');
    return {blob,filename:'image.'+type.split('/')[1].replace('jpeg','jpg')};
  } finally {
    image.close();
  }
}
documentTool('Convert image format','Image tools',[fileField('Image','.jpg,.jpeg,.png,.webp,.bmp'),['Output format',['PNG','JPG','WebP']]],(file,format)=>
  convertImage(file,{PNG:'image/png',JPG:'image/jpeg',WebP:'image/webp'}[format],null,.9));
documentTool('Resize and compress image','Image tools',[fileField('Image','.jpg,.jpeg,.png,.webp'),['Maximum width (px)','number','1600'],['JPG quality (%)','number','80']],
  (file,width,quality)=>convertImage(file,'image/jpeg',positive(integer(width)),percent(quality)),'Exports JPG. Images are scaled down only.');

const pdfJsRelease = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38';
let pdfReader;
async function readPdf(file, operation) {
  if (!pdfReader) {
    pdfReader = import(pdfJsRelease+'/build/pdf.min.mjs').then(engine=>{
      engine.GlobalWorkerOptions.workerSrc = pdfJsRelease+'/build/pdf.worker.min.mjs';
      return engine;
    }).catch(()=>{
      pdfReader = undefined;
      fail('The PDF reader could not load. Check your connection and retry.');
    });
  }
  const {getDocument} = await pdfReader;
  const loading = getDocument({
    data:new Uint8Array(await file.arrayBuffer()),
    isEvalSupported:false,
    cMapUrl:pdfJsRelease+'/cmaps/',
    cMapPacked:true,
    standardFontDataUrl:pdfJsRelease+'/standard_fonts/'
  });
  try {
    return await operation(await loading.promise);
  } finally {
    await loading.destroy();
  }
}

function pageRange(pdf, first, last, limit) {
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first<1 || last<first || last>pdf.numPages)
    fail('Choose a page range from 1 to '+pdf.numPages+'.');
  if (last-first+1>limit) fail('Choose up to '+limit+' pages per run.');
}

async function pdfCanvas(pdf, index, maxSide) {
  const page = await pdf.getPage(index);
  const original = page.getViewport({scale:1});
  const viewport = page.getViewport({scale:Math.min(4,maxSide/Math.max(original.width,original.height))});
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1,Math.ceil(viewport.width));
  canvas.height = Math.max(1,Math.ceil(viewport.height));
  try {
    await page.render({canvasContext:canvas.getContext('2d'),viewport,background:'#ffffff'}).promise;
    return canvas;
  } finally {
    page.cleanup();
  }
}

const pdfField = fileField('PDF document','.pdf');
const firstPage = ['First page','number','1'];
const lastPage = ['Last page','number','1'];
documentTool('Scanned PDF to text OCR','Text recognition',[pdfField,firstPage,lastPage,['Language',['English','Arabic','Urdu','English + Arabic']]],async (file,first,last,language)=>
  readPdf(file,async pdf=>{
    pageRange(pdf,first,last,12);
    const worker = await startOcr(language);
    const pages = [];
    try {
      for (let index=first;index<=last;index++) {
        const canvas = await pdfCanvas(pdf,index,2400);
        try {
          const {data} = await worker.recognize(canvas);
          pages.push({index,content:data.text.trim()});
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
    } finally {
      await worker.terminate();
    }
    if (!pages.some(page=>page.content)) return 'No text was recognized in the selected pages.';
    const text = pages.map(page=>'Page '+page.index+'\n'+page.content).join('\n\n');
    return {...textFile('pdf-ocr.txt',text),text};
  }), 'Recognizes text from scanned PDF pages. Select up to 12 pages per run. Downloads a text file.');

documentTool('PDF to plain text','Document conversion',[pdfField,firstPage,lastPage],(file,first,last)=>
  readPdf(file,async pdf=>{
    pageRange(pdf,first,last,100);
    const pages = [];
    for (let index=first;index<=last;index++) {
      const page = await pdf.getPage(index);
      const {items} = await page.getTextContent();
      pages.push(items.map(item=>item.str===undefined?'':item.str+(item.hasEOL?'\n':' ')).join('').trim());
      page.cleanup();
    }
    if (!pages.some(Boolean)) return 'No embedded text was found. Try Scanned PDF to text OCR.';
    const text = pages.join('\n\n');
    return {...textFile('pdf-text.txt',text),text};
  }), 'Extracts the embedded text layer from up to 100 pages. Use OCR for scanned pages.');

documentTool('PDF page to PNG','Image tools',[pdfField,['Page number','number','1']],(file,index)=>
  readPdf(file,async pdf=>{
    pageRange(pdf,index,index,1);
    const canvas = await pdfCanvas(pdf,index,2000);
    try {
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if (!blob) fail('The browser could not export this page.');
      return {blob,filename:'page-'+index+'.png'};
    } finally {
      canvas.width = 0;
    }
  }), 'Exports one page as a PNG image.');

documentTool('Count PDF pages','PDF tools',[pdfField],file=>readPdf(file,pdf=>pdf.numPages+' pages'));
documentTool('Rotate PDF pages','PDF tools',[pdfField,firstPage,lastPage,['Clockwise rotation',['90°','180°','270°']]],async (file,first,last,rotation)=>{
  const {PDFDocument,degrees} = await library('pdf');
  const pdf = await PDFDocument.load(await file.arrayBuffer());
  pageRange({numPages:pdf.getPageCount()},first,last,100);
  for (let i=first;i<=last;i++) {
    const page = pdf.getPage(i-1);
    page.setRotation(degrees((page.getRotation().angle+parseInt(rotation,10))%360));
  }
  return download('rotated.pdf',await pdf.save(),'application/pdf');
},'Rotates only the selected page range.');

documentTool('Plain text to PDF','Document conversion',[fileField('Text document','.txt')],async file=>{
  const {PDFDocument,StandardFonts} = await library('pdf');
  const pdf = await PDFDocument.create();
  const text = (await file.text()).replace(/\r\n?/g,'\n').replace(/\t/g,'    ');
  if (text.length>200000) fail('Use a text document containing up to 200,000 characters.');
  const font = await pdf.embedFont(StandardFonts.Courier);
  try { font.encodeText(text.replaceAll('\n','')); }
  catch { fail('This PDF converter supports Western European characters. Save other scripts as TXT.'); }
  let page = pdf.addPage([595,842]);
  let y = 796;
  for (const paragraph of text.split('\n')) {
    for (const line of paragraph.match(/.{1,84}/gu)||['']) {
      if (y<46) { page=pdf.addPage([595,842]); y=796; }
      if (line) page.drawText(line,{x:45,y,size:10,font});
      y-=14;
    }
  }
  return download('text-document.pdf',await pdf.save(),'application/pdf');
},'Creates an A4 PDF from a UTF-8 text file using Western European characters.');
