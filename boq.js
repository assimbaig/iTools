const steelDensity = 7850;
const size = (key,label,whole = false) => ({key,label,whole});
const boqGroups = [
  {name:'Excavation',unit:'m³',help:'Rectangular excavation before bulking.',
    fields:[size('length','Length (m)'),size('width','Width (m)'),size('depth','Depth (m)'),size('count','Count',true)],
    quantity:({length,width,depth,count})=>length*width*depth*count},
  {name:'Concrete',unit:'m³',help:'Rectangular pours before waste or deductions.',
    fields:[size('length','Length (m)'),size('width','Width (m)'),size('thickness','Thickness (mm)'),size('count','Count',true)],
    quantity:({length,width,thickness,count})=>length*width*thickness/1000*count},
  {name:'Rebar',unit:'kg',help:'Theoretical mass using steel density of 7,850 kg/m³.',
    fields:[size('diameter','Diameter (mm)'),size('length','Length / bar (m)'),size('count','Bars',true)],
    quantity:({diameter,length,count})=>Math.PI/4*(diameter/1000)**2*steelDensity*length*count},
  {name:'Materials',unit:'unit',help:'Enter the measured quantity and price per unit. Imported quantities use metric units.',
   fields:[size('measured','Measured quantity')],quantity:({measured})=>measured}
];
const demoLines = [
  ['Foundation trenches',{length:12,width:.8,depth:1.2,count:4},42],
  ['Footing concrete',{length:12,width:.8,thickness:300,count:4},310],
  ['Longitudinal reinforcement',{diameter:16,length:12,count:24},3.2]
];
const groups = document.querySelector('#boq-groups');
const currency = document.querySelector('#currency');
const projectName = document.querySelector('#project');
const summary = document.querySelector('#subtotals');
const note = document.querySelector('#summary-note');
const totalOutput = document.querySelector('#total');
const status = document.querySelector('#export-status');
const excelButton = document.querySelector('#excel');
const pdfButton = document.querySelector('#pdf');
const tenderButton = document.querySelector('#boq-tender');
let exporting = false;
let nextRow = 0;
const draftKey = 'itools.boq.draft.v1';
let syncedDraft = null;
const importStatus = document.querySelector('#boq-import-status');

function make(tag,text = '',className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}
function field(label,key,type,value,whole = false) {
  const wrapper = make('label',label,key==='description'?'description':'');
  const input = make('input');
  input.id = 'line-'+nextRow+'-'+key;
  wrapper.htmlFor = input.id;
  input.type = type;
  input.value = value ?? '';
  input.dataset.key = key;
  if (type==='number') {
    input.step = whole?'1':'any';
    input.min = key==='rate'?'0':whole?'1':'0';
    input.inputMode = whole?'numeric':'decimal';
  } else input.maxLength = 95;
  wrapper.append(input);
  return wrapper;
}
function outputField(label,className) {
  const wrapper = make('div','','boq-value');
  wrapper.append(make('span',label),make('output','—',className));
  return wrapper;
}
function addRow(index, example = [], focus = true) {
  const group = boqGroups[index];
  const [description,dimensions = {},rate] = example;
  const row = make('div','','boq-row');
  row.style.setProperty('--fields',index===3?2:group.fields.length);
  row.dataset.group = index;
  nextRow++;
  row.append(field('Description','description','text',description));
  for (const {key,label,whole} of group.fields)
    row.append(field(label,key,'number',dimensions[key] ?? (key==='count'?1:null),whole));
  if(index===3){
    const unit=field('Unit','unit','text',dimensions.unit);
    unit.querySelector('input').maxLength=10;
    row.append(unit);
  }
  row.append(field('Rate / '+group.unit,'rate','number',rate),
    outputField('Quantity ('+group.unit+')','quantity'),outputField('Amount','amount'));
  const remove = make('button','Remove','remove');
  remove.type = 'button';
  remove.setAttribute('aria-label','Remove '+group.name+' line '+nextRow);
  remove.addEventListener('click',()=>{
    row.closest('.boq-group').querySelector('button').focus();
    row.remove();
    recalculate();
    saveDraft();
  });
  const error = make('p','','row-error');
  error.hidden = true;
  row.append(remove,error);
  groups.querySelectorAll('.boq-row-body')[index].append(row);
  if (focus) row.querySelector('input').focus();
  recalculate();
  if (focus) saveDraft();
  return row;
}

for (const [index,group] of boqGroups.entries()) {
  const card = make('section','','boq-group');
  const header = make('div','','boq-group-header');
  const caption = make('div');
  caption.append(make('h2',group.name),make('p',group.help));
  const button = make('button','Add '+group.name.toLowerCase()+' line');
  button.type = 'button';
  button.addEventListener('click',()=>addRow(index));
  header.append(caption,button);
  card.append(header,make('div','','boq-row-body'));
  groups.append(card);
}

const quantityFormat = new Intl.NumberFormat(undefined,{maximumFractionDigits:3,maximumSignificantDigits:undefined});
function precision() {
  return ['OMR','KWD','BHD'].includes(currency.value)?3:2;
}
function money(value,digits = precision()) {
  return new Intl.NumberFormat(undefined,{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
}
function recalculate() {
  const lines = [], subtotals = boqGroups.map(()=>0);
  const scale = 10**precision();
  let incomplete = 0;
  for (const row of groups.querySelectorAll('.boq-row')) {
    const index = Number(row.dataset.group);
    const group = boqGroups[index];
    const inputs = [...row.querySelectorAll('input')];
    const values = Object.fromEntries(inputs.map(input=>[input.dataset.key,input.type==='number'?input.valueAsNumber:input.value.trim()]));
    const used = inputs.some(input=>input.dataset.key!=='count' && (input.value.trim()!==''||input.validity.badInput));
    const valid = (index!==3||Boolean(values.unit)) && group.fields.every(({key,whole})=>Number.isFinite(values[key]) && values[key]>0 && (!whole||Number.isSafeInteger(values[key])));
    const quantity = valid?group.quantity(values):NaN;
    const amount = quantity*values.rate;
    const minor = Math.round((amount+Number.EPSILON)*scale);
    const priced = Number.isFinite(values.rate) && values.rate>=0 && Number.isSafeInteger(minor);
    const validTotal = priced && Number.isSafeInteger(subtotals.reduce((a,b)=>a+b,0)+minor);
    row.querySelector('.quantity').textContent = Number.isFinite(quantity)?quantityFormat.format(quantity):'—';
    row.querySelector('.amount').textContent = validTotal?money(minor/scale):'—';
    const error = row.querySelector('.row-error');
    error.hidden = true;
    if (used && (!Number.isFinite(quantity)||!validTotal)) {
      incomplete++;
      error.hidden = false;
      error.textContent = !valid?'Enter positive dimensions, a whole count or a measured quantity and unit.':!Number.isFinite(values.rate)||values.rate<0
        ?'Enter a nonnegative unit rate.':'The quantity or cost is outside the supported range.';
    } else if (used) {
      const description = values.description || group.name+' line '+(lines.length+1);
      lines.push({index,group:index===3?{...group,unit:values.unit}:group,description,values,quantity,amount:minor/scale});
      subtotals[index] += minor;
    }
  }
  const total = subtotals.reduce((a,b)=>a+b,0)/scale;
  summary.replaceChildren(...boqGroups.map((group,index)=>{
    const item = make('div','','subtotal');
    item.append(make('dt',group.name),make('dd',money(subtotals[index]/scale)));
    return item;
  }));
  totalOutput.textContent = currency.value+' '+money(total);
  note.textContent = incomplete ? incomplete+' incomplete '+(incomplete===1?'line is':'lines are')+' excluded from the total.'
    : lines.length ? lines.length+' priced '+(lines.length===1?'line':'lines') : 'Enter dimensions and rates to price your estimate.';
  excelButton.disabled = pdfButton.disabled = tenderButton.disabled = exporting || !lines.length || incomplete>0;
  return {lines,total,subtotals:subtotals.map(value=>value/scale),project:projectName.value.trim()||'Construction estimate',currency:currency.value,precision:precision()};
}
function saveDraft() {
  try {
    const rows = [...groups.querySelectorAll('.boq-row')].map(row => ({
      group:Number(row.dataset.group),
      values:Object.fromEntries([...row.querySelectorAll('input')].map(input => [input.dataset.key,input.value]))
    }));
    const serialized = JSON.stringify({project:projectName.value,currency:currency.value,rows});
    sessionStorage.setItem(draftKey,serialized);
    syncedDraft = serialized;
  } catch {
    // The worksheet still works when the browser disables or exhausts storage.
  }
}

function loadDraft(replace = false) {
  try {
    const serialized = sessionStorage.getItem(draftKey);
    if (replace && serialized === syncedDraft) return true;
    const draft = JSON.parse(serialized);
    if (!draft || typeof draft.project !== 'string' || !Array.isArray(draft.rows)
        || !draft.rows.every(row => Number.isInteger(row?.group) && boqGroups[row.group]
          && row.values && typeof row.values === 'object')) return false;
    if (replace) groups.querySelectorAll('.boq-row-body').forEach(body => body.replaceChildren());
    projectName.value = draft.project.slice(0,projectName.maxLength);
    if ([...currency.options].some(option => option.value === draft.currency)) currency.value = draft.currency;
    for (const {group,values} of draft.rows) {
      const keep = key => typeof values[key] === 'string' ? values[key] : '';
      const dimensions = Object.fromEntries(boqGroups[group].fields.map(({key}) => [key,keep(key)]));
      if(group===3)dimensions.unit=keep('unit').slice(0,10);
      addRow(group,[keep('description').slice(0,95),dimensions,keep('rate')],false);
    }
    syncedDraft = serialized;
    return true;
  } catch {
    return false;
  }
}

function receiveCalculatorLine() {
  if(location.hash==='#services'){
    history.replaceState(history.state,'',location.pathname+location.search);
    try{
      const payload=JSON.parse(sessionStorage.getItem('itools.services.pending'));
      sessionStorage.removeItem('itools.services.pending');
      const lines=services.boq(payload);
      if(!lines.length)throw Error('No quantities to transfer.');
      lines.forEach(insertLine);
      importStatus.textContent=lines.length+' electrical, mechanical or solar item(s) added. Enter unit rates in the project currency.';
    }catch{importStatus.textContent='Could not import quantities. Return to the calculator and try again.';}
    return;
  }
  if(location.hash==='#roads'){
    history.replaceState(history.state,'',location.pathname+location.search);
    try{
      const payload=JSON.parse(sessionStorage.getItem('itools.roads.pending'));
      sessionStorage.removeItem('itools.roads.pending');
      const lines=roads.boq(payload);
      if(!lines.length)throw Error('No quantities to transfer.');
      lines.forEach(insertLine);
      importStatus.textContent=lines.length+' pavement or infrastructure item(s) added. Enter unit rates in the project currency.';
    }catch{importStatus.textContent='Could not import quantities. Return to the calculator and try again.';}
    return;
  }
  if(location.hash==='#finishes'){
    history.replaceState(history.state,'',location.pathname+location.search);
    try{
      const payload=JSON.parse(sessionStorage.getItem('itools.finishes.pending'));
      sessionStorage.removeItem('itools.finishes.pending');
      const lines=finishes.boq(payload);
      if(!lines.length)throw Error('No quantities to transfer.');
      lines.forEach(insertLine);
      importStatus.textContent=lines.length+' masonry or finish item(s) added. Enter unit rates in the project currency.';
    }catch{importStatus.textContent='Could not import quantities. Return to the calculator and try again.';}
    return;
  }
  if(location.hash==='#reinforcement'){
    history.replaceState(history.state,'',location.pathname+location.search);
    try{
      const payload=JSON.parse(sessionStorage.getItem('itools.reinforcement.pending'));
      sessionStorage.removeItem('itools.reinforcement.pending');
      const lines=reinforcement.boq(payload);
      if(!lines.length)throw Error('No quantities to transfer.');
      lines.forEach(insertLine);
      importStatus.textContent=lines.length+' reinforcement or concrete item(s) added. Enter unit rates in the project currency.';
    }catch{importStatus.textContent='Could not import quantities. Return to the calculator and try again.';}
    return;
  }
  if(location.hash==='#foundation'){
    history.replaceState(history.state,'',location.pathname+location.search);
    try{
      const payload=JSON.parse(sessionStorage.getItem('itools.foundation.pending'));
      sessionStorage.removeItem('itools.foundation.pending');
      const lines=foundationBOQ(payload.id,payload.values);
      if(!lines.length)throw Error('No quantities to transfer.');
      lines.forEach(insertLine);
      importStatus.textContent=lines.length+' foundation and earthwork item(s) added. Enter unit rates in the project currency.';
    }catch{importStatus.textContent='Could not import quantities. Return to the calculator and try again.';}
    return;
  }
  if(location.hash==='#isolated'){
    history.replaceState(history.state,'',location.pathname+location.search);
    try{
      const payload=JSON.parse(sessionStorage.getItem('itools.isolated.pending'));
      sessionStorage.removeItem('itools.isolated.pending');
      const {lines}=isolatedTakeoff(payload.values,payload.rates);
      if(currency.value!=='SAR'){
        importStatus.textContent='This estimate uses a different currency. No SAR items were added.';
        return;
      }
      lines.forEach(insertLine);
      importStatus.textContent=lines.length+' isolated footing lines added with SAR rates.';
    }catch{importStatus.textContent='Could not import footing. Return to the calculator and retry.';}
    return;
  }
  if(location.hash.startsWith('#takeoff?')){
    const records=readTakeoff(location.hash);
    history.replaceState(history.state,'',location.pathname+location.search);
    if(!records){importStatus.textContent='Check the takeoff inputs and try again.';return;}
    records.forEach(insertLine);
    importStatus.textContent=(records.length===1?'1 line added.':records.length+' lines added.')+' Enter rates in the project currency.';
    return;
  }
  const transfer = boqHandoff.parse(location.hash);
  if (transfer === undefined) return;
  history.replaceState(history.state,'',location.pathname+location.search);
  if (!transfer || !Number.isFinite(boqGroups[transfer.group].quantity(transfer.dimensions))) {
    importStatus.textContent = 'Could not add that calculator line. Recalculate it and try again.';
    return;
  }
  insertLine(transfer);
}
function insertLine({group,description,dimensions,rate}) {
  const section = groups.querySelectorAll('.boq-row-body')[group];
  const unused = [...section.querySelectorAll('.boq-row')].find(row =>
    [...row.querySelectorAll('input')].every(input => !input.validity.badInput
      && (input.dataset.key === 'count' ? input.value === '1' : input.value === '')));
  const row = unused || addRow(group,[description,dimensions],false);
  if (unused) {
    unused.querySelector('[data-key="description"]').value = description;
    for (const [key,value] of Object.entries(dimensions)) unused.querySelector('[data-key="'+key+'"]').value = value;
  }
  if(rate!==undefined)row.querySelector('[data-key="rate"]').value=rate;
  const message = boqGroups[group].name+(rate===undefined?' line added. Enter a unit rate to price it.':' added with SAR rate.');
  row.dataset.imported = '';
  row.prepend(make('p',message,'boq-import-note'));
  importStatus.textContent = message;
  recalculate();
  saveDraft();
  row.tabIndex = -1;
  requestAnimationFrame(()=>{
    row.focus({preventScroll:true});
    row.scrollIntoView({block:'nearest'});
  });
}

function editDraft() {
  recalculate();
  saveDraft();
}
groups.addEventListener('input',editDraft);
currency.addEventListener('change',editDraft);
projectName.addEventListener('input',saveDraft);
document.querySelector('#sample').addEventListener('click',()=>{
  const edited = [...groups.querySelectorAll('input')].some(input=>
    input.dataset.key==='count'?input.value!=='1':input.value.trim()!=='');
  if ((edited||projectName.value.trim()) && !window.confirm('Replace the current estimate with the example?')) return;
  projectName.value = 'Foundation works example';
  currency.value = 'SAR';
  [...groups.querySelectorAll('.boq-row-body')].forEach(body=>body.replaceChildren());
  demoLines.forEach((line,index)=>addRow(index,line,false));
  status.textContent = 'Example loaded.';
  importStatus.textContent = '';
  saveDraft();
});
if (!loadDraft()) boqGroups.forEach((_,index)=>addRow(index,[],false));
recalculate();
receiveCalculatorLine();
addEventListener('hashchange',receiveCalculatorLine);
addEventListener('pageshow',event => {
  if (!event.persisted) return;
  loadDraft(true);
  recalculate();
  receiveCalculatorLine();
});

const exportLibraries = {
  ExcelJS:'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js',
  PDFLib:'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'
};
function exportLibrary(name) {
  if (globalThis[name]) return Promise.resolve(globalThis[name]);
  return new Promise((resolve,reject)=>{
    const script = make('script');
    const failed = ()=>{
      clearTimeout(timer);
      script.remove();
      reject(new Error('The export engine could not load. Check your connection and try again.'));
    };
    const timer = setTimeout(failed,18000);
    script.onload = ()=>{
      if (!globalThis[name]) return failed();
      clearTimeout(timer);
      resolve(globalThis[name]);
    };
    script.onerror = failed;
    script.src = exportLibraries[name];
    document.head.append(script);
  });
}
function triggerDownload(bytes,mime,filename) {
  const link = make('a');
  link.href = URL.createObjectURL(new Blob([bytes],{type:mime}));
  link.download = filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
async function exportExcel(estimate) {
  const {Workbook} = await exportLibrary('ExcelJS');
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Construction BOQ',{views:[{state:'frozen',ySplit:5}]});
  sheet.columns = [16,34,12,12,12,14,14,10,15,9,14,17].map(width=>({width}));
  sheet.mergeCells('A1:L1');
  sheet.getCell('A1').value = 'Construction BOQ';
  sheet.getCell('A1').font = {bold:true,size:18,color:{argb:'FF205339'}};
  sheet.getRow(1).height = 30;
  sheet.getCell('A2').value = 'Project';
  sheet.getCell('B2').value = estimate.project;
  sheet.getCell('A3').value = 'Currency';
  sheet.getCell('B3').value = estimate.currency;
  sheet.getRow(5).values = ['Category','Description','Length (m)','Width (m)','Depth (m)','Thickness (mm)','Diameter (mm)','Count','Quantity','Unit','Unit rate','Amount'];
  sheet.getRow(5).eachCell(cell=>{
    cell.fill = {type:'pattern',pattern:'solid',fgColor:{argb:'FF205339'}};
    cell.font = {bold:true,color:{argb:'FFFFFFFF'}};
  });
  const costFormat = '#,##0.'+'0'.repeat(estimate.precision);
  for (const line of estimate.lines) {
    const {length,width,depth,thickness,diameter,count,rate} = line.values;
    const row = sheet.addRow([line.group.name,line.description,length,width,depth,thickness,diameter,count,null,line.group.unit,rate]);
    const n = row.number;
    const formulas = [`C${n}*D${n}*E${n}*H${n}`,`C${n}*D${n}*F${n}*H${n}/1000`,`PI()/4*(G${n}/1000)^2*${steelDensity}*C${n}*H${n}`];
    row.getCell(9).value = line.index===3 ? line.quantity : {formula:formulas[line.index],result:line.quantity};
    row.getCell(12).value = {formula:`ROUND(I${n}*K${n},${estimate.precision})`,result:line.amount};
    row.getCell(9).numFmt = '#,##0.000';
    row.getCell(11).numFmt = row.getCell(12).numFmt = costFormat;
  }
  const last = sheet.rowCount;
  sheet.autoFilter = `A5:L${last}`;
  sheet.addRow([]);
  for (const [index,group] of boqGroups.entries()) {
    const row = sheet.addRow([group.name+' subtotal']);
    row.getCell(12).value = {formula:`SUMIF(A6:A${last},"${group.name}",L6:L${last})`,result:estimate.subtotals[index]};
    row.getCell(12).numFmt = costFormat;
  }
  const total = sheet.addRow(['Estimated total ('+estimate.currency+')']);
  total.font = {bold:true};
  total.getCell(12).value = {formula:`SUM(L6:L${last})`,result:estimate.total};
  total.getCell(12).numFmt = costFormat;
  sheet.addRow(['Amounts exclude taxes, waste and allowances unless reflected in rates or dimensions.']);
  triggerDownload(await workbook.xlsx.writeBuffer(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','construction-boq.xlsx');
}

async function exportPdf(estimate) {
  const {PDFDocument} = await exportLibrary('PDFLib');
  const formatCost = value=>money(value,estimate.precision);
  const pdf = await PDFDocument.create();
  pdf.setTitle('Construction BOQ');
  const canvas = make('canvas');
  canvas.width = 1588;
  canvas.height = 1124;
  const ctx = canvas.getContext('2d');
  const left = 60, right = 1528;
  let y, pageNo = 0;
  const write = (value,x,baseline,bold = false,fontSize = 22)=>{
    ctx.font = (bold?'bold ':'')+fontSize+'px Arial, sans-serif';
    ctx.fillStyle = '#18251e';
    ctx.fillText(value,x,baseline);
  };
  function wrap(value,width) {
    ctx.font = '22px Arial, sans-serif';
    const lines = [];
    let line = '';
    for (const char of value) {
      if (line && ctx.measureText(line+char).width>width) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
    if (line) lines.push(line);
    return lines;
  }
  function startPage() {
    pageNo++;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#205339';
    ctx.fillRect(0,0,canvas.width,15);
    write('iTools  /  Construction BOQ',left,78,true,38);
    let headerY = 119;
    for (const line of wrap(estimate.project+'  ·  '+estimate.currency,right-left)) {
      write(line,left,headerY);
      headerY+=29;
    }
    y = headerY+9;
    ctx.fillStyle = '#e7f4e9';
    ctx.fillRect(left,y,right-left,44);
    ['Category / description','Measurement inputs','Quantity','Unit rate','Amount'].forEach((label,i)=>
      write(label,[left+12,570,990,1165,1343][i],y+28,true,20));
    y+=55;
  }
  async function finishPage() {
    write('iTools · Construction quantity and cost estimate',left,1080,false,18);
    write('Page '+pageNo,1435,1080,false,18);
    const png = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if (!png) throw new Error('Could not generate the PDF page.');
    const image = await pdf.embedPng(await png.arrayBuffer());
    pdf.addPage([842,595]).drawImage(image,{x:0,y:0,width:842,height:595});
  }
  startPage();
  for (const line of estimate.lines) {
    const description = wrap(line.description,485);
    const measurements = line.group.fields.map(({key,label})=>label+': '+quantityFormat.format(line.values[key]));
    const height = Math.max(1+description.length,measurements.length,2)*26+19;
    if (y+height>1015) {
      await finishPage();
      startPage();
    }
    write(line.group.name,left+12,y+21,true);
    description.forEach((part,i)=>write(part,left+12,y+47+i*26));
    measurements.forEach((part,i)=>write(part,570,y+21+i*26,false,20));
    write(quantityFormat.format(line.quantity)+' '+line.group.unit,990,y+21,false,19);
    write(formatCost(line.values.rate),1165,y+21,false,19);
    write(formatCost(line.amount),1343,y+21,true,19);
    y+=height;
    ctx.fillStyle = '#d8e2db';
    ctx.fillRect(left,y-5,right-left,2);
  }
  if (y+200>1020) {
    await finishPage();
    startPage();
  }
  estimate.subtotals.forEach((amount,index)=>{
    write(boqGroups[index].name+' subtotal',990,y+26+index*27);
    write(formatCost(amount),1343,y+26+index*27);
  });
  write('Estimated total · '+estimate.currency,990,y+142,true);
  write(formatCost(estimate.total),1343,y+142,true);
  write('Taxes, waste and allowances are excluded unless reflected in rates or dimensions.',left,y+181,false,19);
  await finishPage();
  triggerDownload(await pdf.save(),'application/pdf','construction-boq.pdf');
}
async function runExport(operation,label) {
  if (exporting || excelButton.disabled) return;
  const estimate = recalculate();
  exporting = true;
  recalculate();
  status.textContent = 'Preparing '+label+'…';
  try {
    await operation(estimate);
    status.textContent = label+' exported.';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    exporting = false;
    recalculate();
  }
}
tenderButton.addEventListener('click',()=>{
  const {total,currency:code}=recalculate();
  if(tenderButton.disabled)return;
  try{
    sessionStorage.setItem('itools.tender.pending',JSON.stringify({total,currency:code}));
    location.href='/tools/tender-price-breakdown.html#boq-total';
  }catch{status.textContent='Session storage is unavailable. Enter the BOQ total directly in the tender calculator.';}
});
excelButton.addEventListener('click',()=>runExport(exportExcel,'Excel workbook'));
pdfButton.addEventListener('click',()=>runExport(exportPdf,'PDF'));
