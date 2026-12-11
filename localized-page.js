(() => {
  const config=JSON.parse(document.querySelector('#localized-config').textContent);
  const inputs=[...document.querySelectorAll('.local-fields input')];
  const output=document.querySelector('#localized-results');
  const status=document.querySelector('#localized-status');
  const currency=document.querySelector('#localized-currency');
  const send=document.querySelector('#localized-boq');
  const rotate=document.querySelector('#localized-rotate');
  const schedule=document.querySelector('#localized-schedule');
  const layout=document.querySelector('#localized-layout');
  const numbers=new Intl.NumberFormat(config.locale,{maximumFractionDigits:3});
  const initialCurrency=currency?.value;
  let payments;
  function format(value,unit){
    if(unit!=='currency')return numbers.format(value);
    const digits=['KWD','OMR','BHD'].includes(currency.value)?3:2;
    return value.toLocaleString(config.locale,{minimumFractionDigits:digits,maximumFractionDigits:digits});
  }
  function calculate(values){
    if(config.id==='footing-estimate')return model(config.id).solve(values);
    if(config.id==='solar-roof-fit')return services.calculate(config.id,values).map(row=>row.quantity);
    const loan=financeTools.calculate(config.id,values);
    payments=loan.schedule;
    return loan.results.map(row=>row.quantity);
  }
  function drawRoof(values,results){
    const [l,w,a,b,g,r]=values;
    const [columns,rows]=results;
    const ns='http://www.w3.org/2000/svg';
    const scale=Math.min(375/l,140/w);
    const left=(420-l*scale)/2,top=(164-w*scale)/2;
    function rectangle(x,y,width,height,fill){
      const item=document.createElementNS(ns,'rect');
      for(const [key,value] of Object.entries({x,y,width,height,fill,stroke:'#527769','stroke-width':1}))item.setAttribute(key,value);
      layout.append(item);
    }
    rectangle(left,top,l*scale,w*scale,'#ebf4ed');
    if(rows*columns>400){
      rectangle(left,top,(columns*b+(columns-1)*g)*scale,(rows*a+(rows-1)*r)*scale,'#5c9290');
    }else if(rows&&columns){
      for(let y=0;y<rows;y++){
        for(let x=0;x<columns;x++)rectangle(left+x*(b+g)*scale,top+y*(a+r)*scale,b*scale,a*scale,'#5c9290');
      }
    }
  }
  function refresh(){
    output.replaceChildren();
    layout?.replaceChildren();
    status.textContent='';
    payments=undefined;
    if(schedule){schedule.hidden=true;document.querySelector('#localized-months').replaceChildren();}
    if(send){send.hidden=true;send.removeAttribute('href');}
    if(rotate)rotate.disabled=true;
    if(currency)inputs[0].nextElementSibling.textContent=currency.value;
    const values=inputs.map(input=>parseLocalizedNumber(input.value));
    if(values.some(value=>!Number.isFinite(value))){status.textContent=config.missing;return;}
    try{
      const results=calculate(values);
      if(!results.every(value=>Number.isFinite(value)&&value>=0))throw Error('Invalid result');
      for(const [index,value] of results.entries()){
        const item=document.createElement('li');
        const count=document.createElement('strong');
        const unit=config.resultUnits[index];
        count.textContent=format(value,unit)+' '+(unit==='currency'?currency.value:config.units[unit]);
        item.append(config.labels[index],count);
        output.append(item);
      }
      if(rotate)rotate.disabled=false;
      if(layout)drawRoof(values,results);
      if(config.id==='footing-estimate'){
        send.href='/boq.html#takeoff?'+new URLSearchParams({id:config.id,values:values.join(',')});
        send.hidden=false;
      }else if(config.id==='solar-roof-fit'){
        if(results[2]>0){
          send.href='/boq.html#services';
          send.hidden=false;
        }else status.textContent=config.noFit;
      }
      if(payments){
        const body=document.querySelector('#localized-months');
        const fragment=document.createDocumentFragment();
        for(const payment of payments){
          const tr=document.createElement('tr');
          for(const [i,value] of payment.entries()){
            const item=document.createElement(i===0?'th':'td');
            if(i===0)item.scope='row';
            item.textContent=format(value,i===0?'qty':'currency');
            tr.append(item);
          }
          fragment.append(tr);
        }
        body.append(fragment);
        schedule.hidden=false;
      }
    }catch{status.textContent=config.invalid;}
  }
  inputs.forEach(input=>input.addEventListener('input',refresh));
  currency?.addEventListener('change',refresh);
  document.querySelector('#localized-example').addEventListener('click',()=>{
    inputs.forEach((input,index)=>{input.value=config.values[index];});
    if(currency)currency.value=initialCurrency;
    refresh();
  });
  rotate?.addEventListener('click',()=>{
    [inputs[2].value,inputs[3].value]=[inputs[3].value,inputs[2].value];
    refresh();
  });
  if(send&&config.id==='solar-roof-fit')send.addEventListener('click',event=>{
    try{
      const values=inputs.map(input=>parseLocalizedNumber(input.value));
      sessionStorage.setItem('itools.services.pending',JSON.stringify({id:config.id,values}));
    }catch{
      event.preventDefault();
      status.textContent=config.invalid;
    }
  });
  document.querySelector('#localized-csv')?.addEventListener('click',()=>{
    if(!payments)return;
    const headers=config.scheduleCols.map((text,index)=>index?text+' ('+currency.value+')':text);
    const lines=[headers,...payments.map(row=>row.map(value=>Number(value.toPrecision(12))))];
    const csv=lines.map(row=>row.map(value=>'"'+value+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff',csv,'\r\n'],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='loan-schedule-'+currency.value+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  refresh();
})();
