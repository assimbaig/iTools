const search = document.querySelector('#search');
const directory = document.querySelector('#directory');
const categories = document.querySelector('#categories');
const dialog = document.querySelector('#tool-dialog');
const form = document.querySelector('#tool-form');
const fields = document.querySelector('#fields');
const keypad = document.querySelector('#keypad');
const feedback = document.querySelector('#feedback');
const output = document.querySelector('#tool-output');
const copy = document.querySelector('#copy');
const toggleCategories = document.querySelector('#toggle-categories');
toggleCategories.addEventListener('click',()=>{
  toggleCategories.setAttribute('aria-expanded',String(toggleCategories.getAttribute('aria-expanded')!=='true'));
});
const downloadLink = document.querySelector('#download');
const legacySections = {
  'Everyday math': ['Percentages and proportions','Powers and rounding'],
  'Unit converters': ['General-purpose converters'],
  'Text and writing': ['Counts and case','Cleanup and reading'],
  'Business': ['Pricing and margins','Costs and payments'],
  'Construction estimates': ['Material quantities','Site and earthwork'],
  'Geometry': ['Plane shapes','Solids'],
  'Dates and time': ['Calendar dates','Duration planning'],
  'Statistics': ['Summary measures','Spread and frequency'],
  'Developer utilities': ['Formatting and encoding','Text and number formats'],
  'Color and design': ['Color conversion','Color and dimensions']
};
const legacyCounters = new Map();
for (const tool of catalog) {
  if (tool.subcategory) continue;
  const index = legacyCounters.get(tool.category) || 0;
  const sections = legacySections[tool.category];
  tool.subcategory = sections[Math.min(sections.length-1,Math.floor(index/5))];
  legacyCounters.set(tool.category,index+1);
}
const categoryMap = new Map();
for (const tool of catalog) {
  if (!categoryMap.has(tool.category)) categoryMap.set(tool.category,new Map());
  const group = categoryMap.get(tool.category);
  group.set(tool.subcategory,(group.get(tool.subcategory)||0)+1);
}
const categoryNames = ['All tools',...categoryMap.keys()];
const categorySymbols = ['⊞','%','↔','Aa','◈','▥','△','◷','▤','{}','◐','▣','↗','▧'];
const pageSize = 36;
let selected = 'All tools';
let selectedSubcategory = '';
let page = 0;
let active;
let opener;
let run = 0;
let downloadUrl;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function categoryIcon(category, className) {
  const index = categoryNames.indexOf(category);
  const icon = element('span',categorySymbols[index] || '•',className);
  icon.setAttribute('aria-hidden','true');
  return icon;
}

function toolLink(tool) {
  const link = element('a','','tool-link');
  link.href = '#'+tool.slug;
  const arrow = element('span','↗','tool-arrow');
  arrow.setAttribute('aria-hidden','true');
  link.append(categoryIcon(tool.category,'tool-icon'),element('span',tool.name),arrow);
  link.addEventListener('click',event=>{
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    if (location.hash !== link.hash) history.pushState(history.state,'',link.hash);
    openTool(tool);
  });
  return link;
}

const featured = document.querySelector('#featured-tools');
for (const slug of ['standard-calculator','concrete-volume-calculator','merge-pdf-files','free-image-ocr']) {
  featured.append(toolLink(catalog.find(item=>item.slug === slug)));
}

function categoryButton(name, child = '', count = 0, caption = child||name) {
  const button = element('button','',child?'subcategory-button':'category-button');
  button.type = 'button';
  button.dataset.category = name;
  button.dataset.child = child;
  if (!child && caption !== name) button.className = 'subcategory-button';
  if (!child && caption === name) button.append(categoryIcon(name,'category-icon'));
  button.append(element('span',caption));
  if (count) button.append(element('span',String(count),'category-count'));
  button.addEventListener('click',()=>{
    selected = name;
    selectedSubcategory = child;
    page = 0;
    search.value = '';
    renderDirectory();
    if (matchMedia('(max-width: 700px)').matches) {
      toggleCategories.setAttribute('aria-expanded','false');
      toggleCategories.focus();
    }
  });
  return button;
}
categories.append(categoryButton('All tools','',catalog.length));
for (const [name,children] of categoryMap) {
  const details = element('details','','category-menu');
  const summary = element('summary','');
  summary.append(categoryIcon(name,'category-icon'),element('span',name));
  details.append(summary,categoryButton(name,'',[...children.values()].reduce((a,b)=>a+b,0),'All '+name.toLowerCase()));
  for (const [child,count] of children) details.append(categoryButton(name,child,count));
  categories.append(details);
}

const cards = document.querySelector('#category-cards');
for (const [name,children] of categoryMap) {
  const count = [...children.values()].reduce((total,value)=>total+value,0);
  const card = element('button','','category-card');
  card.type = 'button';
  card.append(categoryIcon(name,'tool-icon'),element('span',name),element('small',count+' tools'));
  card.addEventListener('click',()=>{
    selected = name;
    selectedSubcategory = '';
    page = 0;
    const overviewButton = [...categories.querySelectorAll('button')].find(button=>button.dataset.category===name);
    overviewButton.closest('details').open = true;
    renderDirectory();
    const heading = document.querySelector('#directory-title');
    heading.tabIndex = -1;
    heading.focus();
  });
  cards.append(card);
}

function renderDirectory() {
  const query = search.value.trim().toLowerCase();
  document.querySelector('#category-overview').hidden = Boolean(query || selected!=='All tools' || page);
  for (const button of categories.querySelectorAll('button')) {
    button.setAttribute('aria-pressed',String(!query && button.dataset.category===selected && button.dataset.child===selectedSubcategory));
  }
  const matches = catalog.filter(({name,category,subcategory,help})=>
    (query || ((selected==='All tools'||selected===category) && (!selectedSubcategory || selectedSubcategory===subcategory))) &&
    (!query || query.split(/\s+/).every(term=>(name+' '+category+' '+subcategory+' '+help).toLowerCase().includes(term))));
  if (query) matches.sort((a,b)=>Number(b.name.toLowerCase().includes(query))-Number(a.name.toLowerCase().includes(query)));
  document.querySelector('#directory-title').textContent = query?'Search results':selectedSubcategory||selected;
  document.querySelector('#count').textContent = matches.length.toLocaleString()+' '+(matches.length===1?'tool':'tools');
  directory.replaceChildren();
  if (!matches.length) directory.append(element('p','No tools match your search.'));
  const visible = matches.slice(page*pageSize,(page+1)*pageSize);
  const groupName = tool=>selectedSubcategory&&!query?'':query||selected==='All tools'?tool.category:tool.subcategory;
  for (const name of new Set(visible.map(groupName))) {
    const section = element('section','','group');
    if (name) section.append(element('h3',name));
    const grid = element('div','','grid');
    visible.filter(tool=>groupName(tool)===name).forEach(tool=>grid.append(toolLink(tool)));
    section.append(grid);
    directory.append(section);
  }
  const pagination = document.querySelector('#pagination');
  pagination.replaceChildren();
  const totalPages = Math.ceil(matches.length/pageSize);
  if (totalPages > 1) {
    const step = (label,offset)=>{
      const button = element('button',label);
      button.type = 'button';
      button.disabled = page+offset<0 || page+offset>=totalPages;
      button.addEventListener('click',()=>{
        page += offset;
        renderDirectory();
        const heading = document.querySelector('#directory-title');
        heading.tabIndex = -1;
        heading.focus();
        heading.scrollIntoView();
      });
      return button;
    };
    pagination.append(step('Previous',-1),element('span','Page '+(page+1)+' of '+totalPages),step('Next',1));
  }
}

function clearResult() {
  run++;
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = undefined;
  downloadLink.hidden = true;
  downloadLink.removeAttribute('href');
  output.value = '';
  feedback.textContent = '';
  copy.disabled = true;
}

function openTool(tool) {
  active = tool;
  document.querySelector('#tool-category').textContent = tool.category;
  document.querySelector('#tool-title').textContent = tool.name;
  document.querySelector('#tool-help').textContent = tool.help;
  fields.replaceChildren();
  keypad.replaceChildren();
  keypad.hidden = tool.scientific === undefined;
  for (const [name,type,preset] of tool.fields) {
    const label = element('label',name);
    const isSelect = Array.isArray(type);
    const control = element(isSelect?'select':type==='textarea'?'textarea':'input','');
    if (isSelect) {
      type.forEach((option,index)=>{
        const item = element('option',option);
        item.defaultSelected = index === (name === 'To' ? 1 : 0);
        control.append(item);
      });
    } else {
      if (type === 'textarea') control.rows = 5;
      else control.type = type;
      if (type === 'number') {
        control.step = 'any';
        control.inputMode = 'decimal';
      }
      control.required = type !== 'textarea';
      if (type === 'file') {
        control.accept = preset.accept;
        control.multiple = preset.multiple;
      } else control.defaultValue = preset || '';
    }
    label.append(control);
    fields.append(label);
  }
  document.querySelector('.primary').textContent = keypad.hidden?'Run tool':'Calculate  =';
  if (!keypad.hidden) renderKeypad(tool);
  clearResult();
  if (!dialog.open) dialog.showModal();
  fields.querySelector('input,select,textarea').focus();
}

function renderKeypad(tool) {
  const input = fields.querySelector('input');
  input.maxLength = 240;
  input.autocomplete = 'off';
  const keys = [
    ['AC','Clear expression'],['⌫','Backspace'],['%','Percent'],['÷','Divide'],
    ['7','7'],['8','8'],['9','9'],['×','Multiply'],
    ['4','4'],['5','5'],['6','6'],['−','Subtract'],
    ['1','1'],['2','2'],['3','3'],['+','Add'],
    ['0','0'],['.','Decimal point'],['(','Open parenthesis'],[')','Close parenthesis']
  ];
  if (tool.scientific) {
    const angles = element('select','');
    angles.id = 'angle-unit';
    angles.setAttribute('aria-label','Trigonometric angle unit');
    angles.append(element('option','Degrees'),element('option','Radians'));
    angles.addEventListener('change',clearResult);
    keypad.append(angles);
    keys.unshift(['sin(','Sine'],['cos(','Cosine'],['tan(','Tangent'],['π','Pi'],
      ['sqrt(','Square root'],['ln(','Natural logarithm'],['log(','Base 10 logarithm'],['^','Exponent']);
  }
  const grid = element('div','','keypad-grid');
  for (const [text,label] of keys) {
    const button = element('button',text,text===label?'':'key-special');
    button.type = 'button';
    button.setAttribute('aria-label',label);
    button.addEventListener('click',()=>{
      if (text==='AC') input.value = '';
      else if (text==='⌫') {
        const start = input.selectionStart;
        const end = input.selectionEnd;
        input.setRangeText('',start===end?Math.max(0,start-1):start,end,'end');
      } else if (input.value.length-input.selectionEnd+input.selectionStart+text.length<=input.maxLength) {
        input.setRangeText(text,input.selectionStart,input.selectionEnd,'end');
      }
      clearResult();
      input.focus();
    });
    grid.append(button);
  }
  keypad.append(grid);
}

function syncHash() {
  const match = catalog.find(tool=>'#'+tool.slug === location.hash);
  if (match) {
    if (active !== match || !dialog.open) openTool(match);
  } else if (dialog.open) dialog.close();
}
dialog.addEventListener('close',()=>{
  if (location.hash === '#'+active?.slug) history.replaceState(null,'',location.pathname+location.search);
  clearResult();
  opener?.focus();
  opener = undefined;
});
document.querySelector('#close').addEventListener('click',()=>dialog.close());
search.addEventListener('input',()=>{ page = 0; renderDirectory(); });
addEventListener('hashchange',syncHash);
form.addEventListener('reset',clearResult);
fields.addEventListener('input',clearResult);
form.addEventListener('submit',async event=>{
  event.preventDefault();
  clearResult();
  const submitted = run;
  try {
    const values = Array.from(fields.querySelectorAll('input,select,textarea'),control=>{
      if (control.type === 'file') {
        const files = Array.from(control.files);
        if (files.reduce((size,file)=>size+file.size,0)>40*1024*1024) fail('Select up to 40 MB of files per run.');
        return control.multiple?files:files[0];
      }
      return control.type==='number'?control.valueAsNumber:control.value;
    });
    const angle = keypad.querySelector('select');
    const value = angle ? active.calculate(...values,angle.value==='Degrees') : active.calculate(...values);
    if (value instanceof Promise) feedback.textContent = 'Processing…';
    const resolved = await value;
    if (submitted !== run) return;
    if (resolved?.blob) {
      downloadUrl = URL.createObjectURL(resolved.blob);
      downloadLink.href = downloadUrl;
      downloadLink.download = resolved.filename;
      downloadLink.hidden = false;
      output.value = resolved.text ?? resolved.filename;
      copy.disabled = !resolved.text;
    } else {
      output.value = typeof resolved === 'number' ? number(resolved) : resolved;
      copy.disabled = output.value === '';
    }
    feedback.textContent = 'Result ready.';
  } catch (error) {
    if (submitted !== run) return;
    feedback.textContent = error instanceof SyntaxError
      ? 'Enter valid JSON.'
      : error instanceof URIError ? 'Enter a valid URL component.'
      : error instanceof DOMException || error instanceof TypeError
        ? 'Check that the input uses the expected format.'
        : error.message;
  }
});
copy.addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText(output.value);
    feedback.textContent = 'Copied.';
  } catch {
    output.focus();
    output.select();
    feedback.textContent = 'Result selected. Use your device’s copy command.';
  }
});
renderDirectory();
syncHash();
