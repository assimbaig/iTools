(() => {
  const filter=document.querySelector('#map-filter');
  const groups=[...document.querySelectorAll('.map-group')];
  const status=document.querySelector('#map-status');
  let previous;
  const normalize=value=>value.toLowerCase().normalize('NFKC').trim();
  function apply(){
    const term=normalize(filter.value);
    if(!term){
      groups.forEach((section,index)=>{
        section.hidden=false;
        section.querySelectorAll('li').forEach(item=>{item.hidden=false;});
        if(previous)section.open=previous[index];
      });
      previous=undefined;
      status.hidden=true;
      return;
    }
    if(!previous)previous=groups.map(section=>section.open);
    let matches=0;
    groups.forEach(section=>{
      let count=0;
      const sectionName=normalize(section.querySelector('summary span').textContent);
      const items=[...section.querySelectorAll('li')];
      for(const item of items){
        const link=item.querySelector('a');
        const text=normalize(item.textContent+' '+link.getAttribute('href').replaceAll('-',' '));
        item.hidden=!(text.includes(term)||sectionName.includes(term));
        if(!item.hidden)count++;
      }
      matches+=count;
      section.hidden=count===0;
      if(count)section.open=true;
    });
    status.hidden=false;
    status.textContent=matches?matches+' matching '+(matches===1?'page.':'pages.'):'No pages match that filter.';
  }
  filter.addEventListener('input',apply);
  for(const [id,open] of [['map-expand',true],['map-collapse',false]]){
    document.querySelector('#'+id).addEventListener('click',()=>{
      groups.forEach(group=>{if(!group.hidden)group.open=open;});
    });
  }
  document.querySelector('.map-toolbar').hidden=false;
})();
