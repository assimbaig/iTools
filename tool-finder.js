(() => {
  const form=document.querySelector('#finder-form');
  const input=document.querySelector('#finder-query');
  const category=document.querySelector('#finder-category');
  const results=document.querySelector('#finder-results');
  const status=document.querySelector('#finder-status');
  const reset=document.querySelector('#finder-reset');
  const labels=[...new Set(catalog.map(tool=>tool.category))].sort();
  labels.forEach(label=>category.append(new Option(label,label)));
  let term='';
  function show(query){
    term=query.trim();
    input.value=term;
    results.replaceChildren();
    if(!term){
      status.textContent='Describe a task or select an example to get started.';
      reset.hidden=true;
      return;
    }
    reset.hidden=false;
    const matches=toolDiscovery.findTools(catalog,term,{category:category.value,limit:8});
    status.textContent=matches.length?matches.length+' recommended '+(matches.length===1?'tool':'tools')+'.':
      'No clear match. Try a shorter description, change the category, or browse All Tools.';
    for(const match of matches){
      const item=document.createElement('li');
      const area=document.createElement('span');
      area.className='finder-category';
      area.textContent=match.category;
      const heading=document.createElement('h2');
      const link=document.createElement('a');
      link.href=match.href;
      link.textContent=match.name;
      if(match.lang){link.lang=match.lang;link.dir='rtl';}
      heading.append(link);
      const why=document.createElement('p');
      why.textContent=match.reason;
      if(match.lang){why.lang=match.lang;why.dir='rtl';}
      item.append(area,heading,why);
      results.append(item);
    }
  }
  form.addEventListener('submit',event=>{event.preventDefault();show(input.value);});
  category.addEventListener('change',()=>{if(term)show(term);});
  document.querySelectorAll('[data-finder-query]').forEach(button=>{
    button.addEventListener('click',()=>{
      category.value='';
      show(button.dataset.finderQuery);
    });
  });
  reset.addEventListener('click',()=>{category.value='';show('');input.focus();});
})();
