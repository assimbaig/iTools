(() => {
  const page=document.querySelector('[data-project-tool]');
  const id=page.dataset.projectTool;
  const model=projectTools.models[id];
  const inputs=[...page.querySelectorAll('.fields input')];
  const output=page.querySelector('#results');
  const chart=page.querySelector('#project-chart');
  const status=page.querySelector('#project-status');
  const csv=page.querySelector('#project-csv');
  const print=page.querySelector('#project-print');
  const currency=page.querySelector('#project-currency');
  const source=page.querySelector('#project-source');
  const clearSource=()=>{if(source)source.textContent='';};
  let latest;
  function unitLabel(unit){
    return currency?unit.replace('currency',currency.value):unit;
  }
  function format(quantity,unit){
    const digits=['OMR','KWD','BHD'].includes(currency?.value)?3:2;
    return quantity.toLocaleString('en-US',unit==='currency'?{minimumFractionDigits:digits,maximumFractionDigits:digits}:
      {maximumFractionDigits:unit==='ratio'?4:3});
  }
  function refresh(){
    output.replaceChildren();
    chart?.replaceChildren();
    status.textContent='';
    csv.disabled=print.disabled=true;
    latest=null;
    try{
      const values=inputs.map(input=>input.valueAsNumber);
      const results=projectTools.calculate(id,values);
      for(const result of results){
        const item=document.createElement('li');
        const quantity=document.createElement('strong');
        quantity.textContent=format(result.quantity,result.unit)+' '+unitLabel(result.unit);
        item.append(result.name,quantity);
        output.append(item);
      }
      if(chart){
        const bars=model.bars.map(index=>results[index]);
        const max=Math.max(1,...bars.map(bar=>bar.quantity));
        for(const bar of bars){
          const container=document.createElement('div');
          const title=document.createElement('span');
          const meter=document.createElement('meter');
          title.textContent=bar.name;
          meter.min=0;
          meter.max=max;
          meter.value=bar.quantity;
          meter.setAttribute('aria-label',bar.name);
          container.append(title,meter);
          chart.append(container);
        }
      }
      latest={values,results};
      csv.disabled=print.disabled=false;
    }catch(error){status.textContent=error.message;}
  }
  if(id==='tender-price-breakdown'&&location.hash==='#boq-total'){
    history.replaceState(history.state,'',location.pathname+location.search);
    try{
      const pending=JSON.parse(sessionStorage.getItem('itools.tender.pending'));
      sessionStorage.removeItem('itools.tender.pending');
      if(!pending||!Number.isFinite(pending.total)||pending.total<0||
         ![...currency.options].some(option=>option.value===pending.currency))throw Error('Invalid BOQ summary');
      inputs[0].value=pending.total;
      inputs.slice(1).forEach(input=>{input.value=0;});
      currency.value=pending.currency;
      source.textContent='Direct costs imported from your BOQ in '+pending.currency+'. Enter your tender allowances.';
    }catch{source.textContent='Enter your BOQ subtotal manually.';}
  }
  inputs.forEach(input=>input.addEventListener('input',()=>{clearSource();refresh();}));
  currency?.addEventListener('change',()=>{clearSource();refresh();});
  page.querySelector('#reset').addEventListener('click',()=>{
    inputs.forEach(input=>{input.value=input.defaultValue;});
    if(currency)currency.value='SAR';
    clearSource();
    refresh();
  });
  csv.addEventListener('click',()=>{
    if(!latest)return;
    const lines=[['Section','Item','Value','Unit'],
      ...model.fields.map(([name,unit],i)=>['Input',name,latest.values[i],unitLabel(unit)]),
      ...latest.results.map(({name,quantity,unit})=>['Result',name,Number(quantity.toPrecision(12)),unitLabel(unit)])];
    const records=lines.map(line=>line.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff',records,'\r\n'],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download=id+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  print.addEventListener('click',()=>{if(latest)window.print();});
  refresh();
})();
