const search = document.querySelector('#search');
const directory = document.querySelector('#directory');
const directoryHeading = document.querySelector('#directory-title');
const mobileResults = document.querySelector('#mobile-results');
const resetDirectory = document.querySelector('#reset-directory');

function showResults() {
  directoryHeading.tabIndex = -1;
  directoryHeading.focus({preventScroll:true});
  directoryHeading.scrollIntoView({block:'start'});
}
mobileResults.addEventListener('click',showResults);
const categories = document.querySelector('#categories');
const dialog = document.querySelector('#tool-dialog');
const form = document.querySelector('#tool-form');
const fields = document.querySelector('#fields');
const keypad = document.querySelector('#keypad');
const feedback = document.querySelector('#feedback');
const output = document.querySelector('#tool-output');
const copy = document.querySelector('#copy');
const downloadLink = document.querySelector('#download');
const runButton = document.querySelector('#tool-run');
const resultPanel = dialog.querySelector('.result-panel');
const resultTitle = document.querySelector('#tool-result-title');
const resultEmpty = document.querySelector('#tool-result-empty');
const resultState = document.querySelector('#tool-state');
const narrowToolLayout = matchMedia('(max-width:700px)');
const standaloneToolPages = new Map([
  ['rebar-weight-calculator','/tools/rebar-weight.html'],
  ['concrete-volume-calculator','/tools/concrete-volume.html'],
  ['rectangular-excavation','/tools/excavation-volume.html'],
]);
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
const priorityCategories = ['Engineering calculators','Documents & OCR','Forex and currency','Everyday math','Unit converters','Construction estimates'];
const categoryNames = ['All tools',...priorityCategories,...[...categoryMap.keys()].filter(name=>!priorityCategories.includes(name))];
const categorySymbols = {
  'All tools':'All','Engineering calculators':'Eng','Documents & OCR':'Doc','Forex and currency':'FX',
  'Everyday math':'Math','Unit converters':'Unit','Construction estimates':'Build','Text and writing':'Text',
  Business:'Biz',Geometry:'Geo','Dates and time':'Time',Statistics:'Stat','Developer utilities':'Dev',
  'Color and design':'Color',Computing:'Data','Travel and movement':'Trip',Education:'Edu',
  'Home and cooking':'Home','Shopping and household budget':'Cost','Sports and activity':'Sport',
  'Energy and utilities':'Energy','Project management':'Plan'
};
const pageSize = 36;
let selected = 'All tools';
let selectedSubcategory = '';
let page = 0;
let active;
let opener;
let pendingReturnFocus;
let run = 0;
let downloadUrl;

const loadedToolScripts = new Map();
function loadToolScript(path) {
  if (!loadedToolScripts.has(path)) {
    const pending = new Promise((resolve,reject)=>{
      const script = document.createElement('script');
      const timer = setTimeout(()=>script.onerror(),15000);
      script.src = path;
      script.onload = ()=>{
        clearTimeout(timer);
        resolve();
      };
      script.onerror = ()=>{
        clearTimeout(timer);
        script.remove();
        reject(new Error('This tool could not load. Check your connection and try again.'));
      };
      document.head.append(script);
    });
    loadedToolScripts.set(path,pending);
    pending.catch(()=>loadedToolScripts.delete(path));
  }
  return loadedToolScripts.get(path);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function categoryIcon(category, className) {
  const icon = element('span',categorySymbols[category] || '•',className);
  icon.setAttribute('aria-hidden','true');
  return icon;
}

function toolLink(tool) {
  const link = element('a','','tool-link');
  link.href = tool.href || '#'+tool.slug;
  const arrow = element('span','','tool-arrow');
  arrow.setAttribute('aria-hidden','true');
  link.append(categoryIcon(tool.category,'tool-icon'),element('span',tool.name),arrow);
  return link;
}

const searchAliases = [
  [/\bsteel (?:bar )?weight\b/g,'rebar weight'],
  [/\bcombine pdfs?\b/g,'merge pdf'],
  [/\bunit conversions?\b/g,'unit converters'],
  [/\bexchange rates?\b/g,'currency converter']
];
const searchTerms = value => searchAliases.reduce((query,[pattern,replacement])=>
  query.replace(pattern,replacement),value.toLowerCase().trim());
let searchIndex;
const buildSearchIndex = () => new Map(catalog.map(tool=>[tool, {
  name: tool.name.toLowerCase(),
  text: [tool.name,tool.category,tool.subcategory,tool.help].join(' ').toLowerCase()
}]));

const subcategories = document.querySelector('#subcategories');
const params = new URLSearchParams(location.search);
const requestedCategory = params.get('category');
const requestedSubcategory = params.get('subcategory');
const initialQuery = (params.get('q') || '').trim().slice(0,150);
let expanded = 'Everyday math';
if (initialQuery) search.value = initialQuery;
else if (categoryMap.has(requestedCategory)) {
  selected = expanded = requestedCategory;
  if (categoryMap.get(selected).has(requestedSubcategory)) selectedSubcategory = requestedSubcategory;
}
let navigationState;
let searchFrame = 0;
function chooseCategory(name, child = '') {
  selected = name;
  selectedSubcategory = child;
  page = 0;
  search.value = '';
  renderDirectory();
}
function renderNavigation() {
  const state = [selected, selectedSubcategory, expanded].join('\n');
  if (state === navigationState) return;
  navigationState = state;
  categories.replaceChildren();
  subcategories.replaceChildren();
  for (const name of categoryNames) {
    const children = categoryMap.get(name);
    const row = element('div','','category-row');
    const item = element('button',name,'category-button');
    item.type = 'button';
    item.setAttribute('aria-pressed',String(selected===name));
    item.addEventListener('click',()=>{
      expanded = children ? name : '';
      chooseCategory(name);
      categories.querySelectorAll('.category-button')[categoryNames.indexOf(name)]?.focus();
    });
    if (children) {
      const toggle = element('button',expanded===name?'−':'+','outline-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded',String(expanded===name));
      toggle.setAttribute('aria-controls','subcategories');
      toggle.setAttribute('aria-label',(expanded===name?'Ungroup ':'Group ')+name);
      toggle.addEventListener('click',()=>{
        expanded = expanded===name?'':name;
        if (selected!==name || selectedSubcategory) chooseCategory(name);
        else renderNavigation();
        categories.querySelectorAll('.outline-toggle')[categoryNames.indexOf(name)-1]?.focus();
      });
      row.append(toggle);
    } else row.append(element('span','','outline-spacer'));
    row.append(item);
    categories.append(row);
  }

  document.querySelector('#subcategory-context').textContent = expanded || 'Choose a main category';
  if (!expanded) {
    subcategories.append(element('p','Use + to expand a category.','pane-empty'));
    return;
  }
  const children = categoryMap.get(expanded);
  const all = [...children.values()].reduce((sum,count)=>sum+count,0);
  for (const [name,count] of [['',all],...children]) {
    const button = element('button','','subcategory-button');
    button.type = 'button';
    button.setAttribute('aria-pressed',String(selected===expanded && selectedSubcategory===name));
    button.append(element('span',name||'All in category'),element('span',String(count),'category-count'));
    button.addEventListener('click',()=>{
      chooseCategory(expanded,name);
      subcategories.querySelector('[aria-pressed="true"]')?.focus();
    });
    subcategories.append(button);
  }
}

function updateDirectoryUrl() {
  const url = new URL(location.href);
  const input = search.value.trim();
  url.searchParams.delete('q');
  url.searchParams.delete('category');
  url.searchParams.delete('subcategory');
  if (input) url.searchParams.set('q',input);
  else if (selected !== 'All tools') {
    url.searchParams.set('category',selected);
    if (selectedSubcategory) url.searchParams.set('subcategory',selectedSubcategory);
  }
  if (url.search !== location.search) history.replaceState(history.state,'',url);
}

function renderDirectory() {
  if (searchFrame) {
    cancelAnimationFrame(searchFrame);
    searchFrame = 0;
  }
  const query = searchTerms(search.value);
  updateDirectoryUrl();
  if (query) searchIndex ??= buildSearchIndex();
  const terms = query ? query.split(/\s+/) : [];
  const categoryIsFiltered = selected !== 'All tools' || Boolean(selectedSubcategory);
  resetDirectory.hidden = !query && !categoryIsFiltered;
  renderNavigation();
  const matches = query
    ? catalog.filter(tool=>terms.every(term=>searchIndex.get(tool).text.includes(term)))
    : categoryIsFiltered
      ? catalog.filter(tool=>tool.category===selected && (!selectedSubcategory || selectedSubcategory===tool.subcategory))
      : catalog;
  if (query) {
    const rank = tool => {
      const {name} = searchIndex.get(tool);
      return (name.includes(query) ? 100 : 0) + terms.filter(term=>name.includes(term)).length;
    };
    const scores = new Map(matches.map(tool=>[tool,rank(tool)]));
    matches.sort((a,b)=>scores.get(b)-scores.get(a));
  }
  directoryHeading.textContent = query?'Search results':selectedSubcategory||selected;
  const count = matches.length.toLocaleString()+' '+(matches.length===1?'tool':'tools');
  document.querySelector('#count').textContent = count;
  mobileResults.textContent = matches.length?'View '+count:'View search results';
  mobileResults.hidden = false;
  directory.replaceChildren();
  if (!matches.length) directory.append(element('p','No matching tools. Try a shorter search, or use Reset filters to return to all tools.','no-tools'));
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
        showResults();
      });
      return button;
    };
    pagination.append(step('Previous',-1),element('span','Page '+(page+1)+' of '+totalPages),step('Next',1));
  }
}

function setResultState(state, compact = false) {
  resultPanel.dataset.state = state;
  resultPanel.dataset.format = compact ? 'compact' : 'default';
  resultState.textContent = {
    idle:'Ready to run', busy:'Processing', ready:'Complete', error:'Needs attention'
  }[state];
  resultEmpty.hidden = state !== 'idle';
  output.hidden = state !== 'ready';
  output.rows = compact ? 1 : 5;
  runButton.disabled = state === 'busy';
}

function revealMobileResult() {
  if (!narrowToolLayout.matches || !dialog.open || !form.contains(document.activeElement)
      && document.activeElement !== document.body) return;
  const scroller = dialog.querySelector('.tool-scroll');
  const bounds = scroller.getBoundingClientRect();
  const headingBounds = resultTitle.getBoundingClientRect();
  if (headingBounds.top < bounds.top || headingBounds.bottom > bounds.bottom) {
    resultTitle.tabIndex = -1;
    resultTitle.focus({preventScroll:true});
    scroller.scrollTop += headingBounds.top - bounds.top - 12;
  }
}

function clearResult() {
  run++;
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = undefined;
  downloadLink.hidden = true;
  downloadLink.removeAttribute('href');
  output.value = '';
  const visual = document.querySelector('#visual-result');
  visual.replaceChildren();
  visual.hidden = true;
  feedback.textContent = '';
  copy.disabled = true;
  copy.hidden = true;
  setResultState('idle');
}

function openTool(tool) {
  active = tool;
  document.querySelector('#tool-category').textContent = tool.category;
  document.querySelector('#tool-title').textContent = tool.name;
  document.querySelector('#tool-help').textContent = tool.help;
  const standaloneLink = document.querySelector('#tool-page-link');
  const pageUrl = standaloneToolPages.get(tool.slug);
  standaloneLink.hidden = !pageUrl;
  if (pageUrl) standaloneLink.href = pageUrl;
  else standaloneLink.removeAttribute('href');
  fields.replaceChildren();
  keypad.replaceChildren();
  keypad.hidden = tool.scientific === undefined;
  for (const [index,[name,type,preset]] of tool.fields.entries()) {
    const label = element('label','');
    const caption = element('span',name);
    caption.id = 'tool-field-caption-'+index;
    label.append(caption);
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
    control.setAttribute('aria-labelledby',caption.id);
    label.append(control);
    fields.append(label);
  }
  runButton.textContent = keypad.hidden ? 'Run tool' : 'Calculate';
  if (!keypad.hidden) renderKeypad(tool);
  clearResult();
  if (!dialog.open) {
    document.documentElement.classList.add('itools-tool-open');
    dialog.showModal();
  }
  dialog.querySelector('.tool-scroll').scrollTop = 0;
  if (tool.currencyPicker) populateCurrencySelectors();
}

function populateCurrencySelectors() {
  const selectors = [...fields.querySelectorAll('select')];
  listCurrencies().then(currencies=>{
    if (selectors.some(select=>!select.isConnected)) return;
    const options = Object.entries(currencies)
      .filter(([code,label])=>/^[a-z0-9]{2,15}$/i.test(code) && typeof label==='string')
      .sort(([a],[b])=>a.localeCompare(b));
    for (const select of selectors) {
      const current = select.value;
      const defaultCode = select.options[1]?.defaultSelected?'PKR':'SAR';
      const entries = options.map(([code,label])=>{
        const upper = code.toUpperCase();
        const option = element('option',label?upper+' · '+label:upper);
        option.value = upper;
        option.defaultSelected = upper===defaultCode;
        return option;
      });
      select.replaceChildren(...entries);
      if (entries.some(option=>option.value===current)) select.value = current;
    }
  }).catch(()=>{
    if (selectors.every(select=>select.isConnected) && !feedback.textContent)
      feedback.textContent = 'Full currency list unavailable. You can still try one of the default currencies.';
  });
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
  if (match?.href) {
    location.replace(match.href);
    return;
  }
  if (match) {
    if (active !== match || !dialog.open) openTool(match);
  } else if (dialog.open) dialog.close();
  else if (pendingReturnFocus) {
    const target = pendingReturnFocus;
    pendingReturnFocus = undefined;
    requestAnimationFrame(()=>(target.isConnected ? target : search).focus({preventScroll:true}));
  }
}
document.addEventListener('click',event=>{
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href]');
  if (!link || link.target || link.hasAttribute('download')) return;
  const target = new URL(link.href);
  if (target.origin !== location.origin || target.pathname !== location.pathname
      || target.search !== location.search || !target.hash) return;
  const tool = catalog.find(item=>!item.href && '#' + item.slug === target.hash);
  if (!tool) return;

  event.preventDefault();
  opener = link;
  if (location.hash !== target.hash) {
    history.pushState({...history.state,itoolsToolEntry:true},'',target.hash);
  }
  openTool(tool);
});
dialog.addEventListener('close',()=>{
  const stillAtTool = active && location.hash === '#' + active.slug;
  document.documentElement.classList.remove('itools-tool-open');
  clearResult();
  active = undefined;
  const returnFocus = opener?.isConnected ? opener : search;
  opener = undefined;
  if (stillAtTool && history.state?.itoolsToolEntry) {
    // History restoration can move focus to the destination anchor.
    pendingReturnFocus = returnFocus;
    history.back();
    return;
  }
  if (stillAtTool) history.replaceState(history.state,'',location.pathname+location.search);
  requestAnimationFrame(()=>(returnFocus.isConnected ? returnFocus : search).focus({preventScroll:true}));
});
document.querySelector('#close').addEventListener('click',()=>dialog.close());
search.addEventListener('input',()=>{
  page = 0;
  if (!searchFrame) searchFrame = requestAnimationFrame(renderDirectory);
});
document.querySelector('#home-search').addEventListener('submit',event=>{
  event.preventDefault();
  if (searchFrame) renderDirectory();
  showResults();
});
resetDirectory.addEventListener('click',()=>{
  expanded = 'Everyday math';
  chooseCategory('All tools');
  showResults();
});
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
    const tool = active;
    const angle = keypad.querySelector('select');
    const value = angle ? tool.calculate(...values,angle.value==='Degrees') : tool.calculate(...values);
    if (value instanceof Promise) {
      setResultState('busy');
      feedback.textContent = 'Processing…';
    }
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
      loadToolScript('visuals.js?v=perf-1').then(()=>{
        if (submitted === run) renderToolVisual(tool,values,resolved);
      }).catch(()=>{ /* The result stays available if the optional chart cannot load. */ });
    }
    copy.hidden = copy.disabled;
    const compact = !resolved?.blob && output.value.length <= 32 && /^[+−-]?[0-9]/.test(output.value)
      && !output.value.includes('\n');
    setResultState('ready',compact);
    feedback.textContent = 'Result ready.';
    revealMobileResult();
  } catch (error) {
    if (submitted !== run) return;
    feedback.textContent = error instanceof SyntaxError
      ? 'Enter valid JSON.'
      : error instanceof URIError ? 'Enter a valid URL component.'
      : error instanceof DOMException || error instanceof TypeError
        ? 'Check that the input uses the expected format.'
        : error.message;
    setResultState('error');
    revealMobileResult();
  }
});
copy.addEventListener('click',async()=>{
  const copiedRun = run;
  try {
    await navigator.clipboard.writeText(output.value);
    if (copiedRun === run) feedback.textContent = 'Copied.';
  } catch {
    if (copiedRun !== run) return;
    output.focus();
    output.select();
    feedback.textContent = 'Result selected. Use your device’s copy command.';
  }
});
renderDirectory();
syncHash();
if (initialQuery && !location.hash) showResults();
