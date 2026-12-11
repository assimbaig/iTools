(() => {
  const main=document.querySelector('[data-foundation]');
  const id=main.dataset.foundation;
  const config=foundationModels[id];
  const inputs=[...main.querySelectorAll('.fields input')];
  const scene=document.querySelector('#scene');
  const output=document.querySelector('#results');
  const status=document.querySelector('#foundation-status');
  const send=document.querySelector('#add');
  const viewButton=document.querySelector('#switch-view');
  let angle=.54,plan=false,pending=[];
  function refresh(){
    status.textContent='';
    output.replaceChildren();
    scene.replaceChildren();
    send.disabled=true;
    pending=[];
    try{
      const values=inputs.map(input=>input.valueAsNumber);
      const lines=foundationTakeoff(id,values);
      const eligible=foundationBOQ(id,values);
      for(const [label,quantity,unit] of lines){
        const row=document.createElement('li');
        const amount=document.createElement('strong');
        amount.textContent=quantity.toLocaleString('en-US',{maximumFractionDigits:3})+' '+unit;
        row.append(label,amount);
        output.append(row);
      }
      drawFoundation(scene,config.shape,values,lines,angle,plan);
      pending=eligible.length?values:[];
      send.disabled=!pending.length;
    }catch(error){status.textContent=error.message;}
  }
  inputs.forEach(input=>input.addEventListener('input',refresh));
  document.querySelector('#reset').addEventListener('click',()=>{
    inputs.forEach(input=>input.value=input.defaultValue);
    refresh();
  });
  if(['step','block','cylinder'].includes(config.shape)){
    document.querySelector('.view-controls').hidden=false;
    viewButton.addEventListener('click',()=>{
      plan=!plan;
      viewButton.textContent=plan?'Show 3D':'Show plan';
      refresh();
    });
    const rotate=document.querySelector('#rotate');
    rotate.hidden=config.shape==='cylinder';
    rotate.addEventListener('click',()=>{angle+=.35;refresh();});
  }
  send.addEventListener('click',()=>{
    try{
      sessionStorage.setItem('itools.foundation.pending',JSON.stringify({id,values:pending}));
      location.href='/boq.html#foundation';
    }catch{status.textContent='Enable session storage to transfer quantities, or copy them into the BOQ.';}
  });
  refresh();
})();
