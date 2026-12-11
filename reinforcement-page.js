(() => {
  const main=document.querySelector('[data-reinforcement]');
  const id=main.dataset.reinforcement;
  const inputs=[...main.querySelectorAll('.fields input')];
  const status=document.querySelector('#reinforcement-status');
  const output=document.querySelector('#results');
  const scene=document.querySelector('#scene');
  const send=document.querySelector('#add');
  let pending;
  function refresh() {
    status.textContent='';
    output.replaceChildren();
    scene?.replaceChildren();
    pending=null;
    if(send)send.disabled=true;
    try{
      const values=inputs.map(input=>input.valueAsNumber);
      for(const {name,quantity,unit} of reinforcement.calculate(id,values)){
        const row=document.createElement('li');
        const amount=document.createElement('strong');
        amount.textContent=quantity.toLocaleString('en-US',{maximumFractionDigits:4})+' '+unit;
        row.append(name,amount);
        output.append(row);
      }
      if(scene)drawReinforcement(scene,reinforcement.models[id].sketch,values);
      if(send&&reinforcement.boq({id,values}).length){
        send.disabled=false;
        pending={id,values};
      }
    }catch(error){status.textContent=error.message;}
  }
  inputs.forEach(input=>input.addEventListener('input',refresh));
  document.querySelector('#reset').addEventListener('click',()=>{
    inputs.forEach(input=>{input.value=input.defaultValue;});
    refresh();
  });
  send?.addEventListener('click',()=>{
    if(!pending)return;
    try{openReinforcementBoq(pending);}
    catch{status.textContent='Session storage is needed to transfer quantities.';}
  });
  refresh();
})();
