const search = document.querySelector('#search');
const directory = document.querySelector('#directory');
const categories = document.querySelector('#categories');
const dialog = document.querySelector('#tool-dialog');
const form = document.querySelector('#tool-form');
const fields = document.querySelector('#fields');
const feedback = document.querySelector('#feedback');
const output = document.querySelector('#tool-output');
const copy = document.querySelector('#copy');
const categoryNames = ['All tools',...new Set(catalog.map(tool=>tool.category))];
let selected = 'All tools';
let active;
let opener;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const categorySymbols = ['⊞', '%', '↔', 'Aa', '◈', '▥', '△', '◷', '▤', '{}', '◐'];

function categoryIcon(category, className) {
  const index = categoryNames.indexOf(category);
  const icon = element('span',categorySymbols[index],className+' tone-'+index);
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
for (const slug of ['percentage-calculator','length-converter','concrete-volume-calculator','json-formatter']) {
  const tool = catalog.find(item=>item.slug === slug);
  featured.append(toolLink(tool));
}

for (const categoryName of categoryNames) {
  const button = element('button','','category-button');
  button.dataset.category = categoryName;
  button.append(categoryIcon(categoryName,'category-icon'),element('span',categoryName));
  button.type = 'button';
  button.addEventListener('click',()=>{
    selected = categoryName;
    renderDirectory();
  });
  categories.append(button);
}

function renderDirectory() {
  const query = search.value.trim().toLowerCase();
  for (const button of categories.children) {
    button.setAttribute('aria-pressed',String(button.dataset.category === selected));
  }
  const matches = catalog.filter(({name,category,help})=>
    (selected === 'All tools' || selected === category) &&
    (name+' '+category+' '+help).toLowerCase().includes(query));
  document.querySelector('#directory-title').textContent = selected;
  document.querySelector('#count').textContent = matches.length+' '+(matches.length === 1 ? 'tool' : 'tools');
  directory.replaceChildren();
  if (!matches.length) directory.append(element('p','No tools match your search.'));
  for (const name of new Set(matches.map(tool=>tool.category))) {
    const section = element('section','','group');
    if (selected === 'All tools') section.append(element('h3',name));
    const grid = element('div','','grid');
    for (const tool of matches.filter(tool=>tool.category === name)) {
      grid.append(toolLink(tool));
    }
    section.append(grid);
    directory.append(section);
  }
}

function clearResult() {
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
      control.defaultValue = preset || '';
    }
    label.append(control);
    fields.append(label);
  }
  clearResult();
  if (!dialog.open) dialog.showModal();
  fields.querySelector('input,select,textarea').focus();
}

function syncHash() {
  const match = catalog.find(tool=>'#'+tool.slug === location.hash);
  if (match) {
    if (active !== match || !dialog.open) openTool(match);
  } else if (dialog.open) dialog.close();
}
dialog.addEventListener('close',()=>{
  if (location.hash === '#'+active?.slug) history.replaceState(null,'',location.pathname+location.search);
  opener?.focus();
  opener = undefined;
});
document.querySelector('#close').addEventListener('click',()=>dialog.close());
search.addEventListener('input',renderDirectory);
addEventListener('hashchange',syncHash);
form.addEventListener('reset',clearResult);
fields.addEventListener('input',clearResult);
form.addEventListener('submit',event=>{
  event.preventDefault();
  clearResult();
  try {
    const values = Array.from(fields.querySelectorAll('input,select,textarea'),control=>
      control.type === 'number'?control.valueAsNumber:control.value);
    const value = active.calculate(...values);
    output.value = typeof value === 'number' ? number(value) : value;
    copy.disabled = output.value === '';
    feedback.textContent = 'Result ready.';
  } catch (error) {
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
