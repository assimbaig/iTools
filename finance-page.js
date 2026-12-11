(() => {
  const page=document.querySelector('[data-finance-tool]');
  const id=page.dataset.financeTool;
  const model=financeTools.models[id];
  const inputs=[...page.querySelectorAll('.fields input')];
  const output=page.querySelector('#results');
  const chart=page.querySelector('#project-chart');
  const schedule=page.querySelector('#amortization-rows');
  const scheduleBox=page.querySelector('#schedule');
  const status=page.querySelector('#project-status');
  const csv=page.querySelector('#project-csv');
  const print=page.querySelector('#project-print');
  const currency=page.querySelector('#project-currency');
  const headers=['Month','Payment','Principal','Interest','Balance'];
  let latest;
  const unitLabel=unit=>currency?unit.replace('currency',currency.value):unit;
  function format(quantity,unit){
    const digits=['OMR','KWD','BHD'].includes(currency?.value)?3:2;
    return quantity.toLocaleString('en-US',unit==='currency'?{minimumFractionDigits:digits,maximumFractionDigits:digits}:{maximumFractionDigits:4});
  }

  function refresh(){
    output.replaceChildren();
    chart?.replaceChildren();
    schedule?.replaceChildren();
    status.textContent='';
    if(scheduleBox)scheduleBox.hidden=true;
    csv.disabled=print.disabled=true;
    latest=null;
    try{
      const values=inputs.map(input=>input.valueAsNumber);
      const {results,schedule:payments}=financeTools.calculate(id,values);
      for(const result of results){
        const item=document.createElement('li');
        const quantity=document.createElement('strong');
        quantity.textContent=format(result.quantity,result.unit)+' '+unitLabel(result.unit);
        item.append(result.name,quantity);
        output.append(item);
      }
      if(id==='cash-runway-estimate'&&results.length===1)status.textContent='Entered inflows cover the outflows, so the estimate has no finite cash runway.';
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
      if(payments){
        const fragment=document.createDocumentFragment();
        for(const payment of payments){
          const tr=document.createElement('tr');
          payment.forEach((value,i)=>{
            const cell=document.createElement(i===0?'th':'td');
            if(i===0)cell.scope='row';
            cell.textContent=i===0?String(value):format(value,'currency');
            tr.append(cell);
          });
          fragment.append(tr);
        }
        schedule.append(fragment);
        scheduleBox.hidden=false;
        page.querySelector('#schedule-currency').textContent=currency.value;
      }
      latest={values,results,payments};
      csv.disabled=print.disabled=false;
    }catch(error){status.textContent=error.message;}
  }

  inputs.forEach(input=>input.addEventListener('input',refresh));
  currency?.addEventListener('change',refresh);
  page.querySelector('#reset').addEventListener('click',()=>{
    inputs.forEach(input=>{input.value=input.defaultValue;});
    if(currency)currency.value='SAR';
    refresh();
  });
  function saveCsv(lines){
    const records=lines.map(line=>line.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff',records,'\r\n'],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download=id+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  csv.addEventListener('click',()=>{
    if(!latest)return;
    if(latest.payments){
      saveCsv([headers.map((header,i)=>i?header+' ('+currency.value+')':header),
        ...latest.payments.map(row=>row.map((value,i)=>i?Number(value.toPrecision(12)):value))]);
      return;
    }
    saveCsv([['Section','Item','Value','Unit'],
      ...model.fields.map(([name,unit],i)=>['Input',name,latest.values[i],unitLabel(unit)]),
      ...latest.results.map(({name,quantity,unit})=>['Result',name,Number(quantity.toPrecision(12)),unitLabel(unit)])]);
  });
  print.addEventListener('click',()=>{if(latest)window.print();});
  refresh();
})();
