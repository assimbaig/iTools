(() => {
  const page=document.querySelector('[data-services]');
  const id=page.dataset.services;
  const model=services.models[id];
  const inputs=[...page.querySelectorAll('.fields input')];
  const output=page.querySelector('#results');
  const drawing=page.querySelector('#service-drawing');
  const send=page.querySelector('#add');
  const status=page.querySelector('#service-status');
  const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
  let payload;
  const rotate=page.querySelector('#rotate-modules');
  const alternate=page.querySelector('#roof-alternate');
  function draw(values,results){
    if(!drawing)return;
    const svg='http://www.w3.org/2000/svg';
    function add(tag,attrs,text){
      const node=document.createElementNS(svg,tag);
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
      if(text)node.textContent=text;
      drawing.append(node);
    }
    function label(y,text){add('text',{x:220,y,'text-anchor':'middle','font-size':14,fill:'#173f30'},text);}
    function rect(x,y,width,height,fill){add('rect',{x,y,width,height,fill,stroke:'#31584b','stroke-width':1});}

    if(model.sketch==='solar-grid'){
      const [l,w,a,b,g,r]=values;
      const scale=Math.min(366/l,129/w);
      const left=220-l*scale/2,top=16;
      rect(left,top,l*scale,w*scale,'#e1ede5');
      const [columns,rows]=results.map(q=>q.quantity);
      if(columns*rows>0&&columns*rows<=400){
        for(let j=0;j<rows;j++){
          for(let i=0;i<columns;i++)rect(left+i*(b+g)*scale,top+j*(a+r)*scale,b*scale,a*scale,'#6d9c9b');
        }
      }else if(columns*rows>400){
        rect(left,top,(columns*b+(columns-1)*g)*scale,(rows*a+(rows-1)*r)*scale,'#6d9c9b');
      }
      label(175,columns+' modules per row · '+rows+' rows · '+format(l)+' × '+format(w)+' m');
    }else if(model.sketch==='duct'){
      const [w,h]=values;
      const scale=Math.min(300/w,115/h);
      const width=w*scale,height=h*scale;
      rect(220-width/2,80-height/2,width,height,'#9fc9c0');
      label(175,format(w)+' × '+format(h)+' mm');
    }else{
      const diameter=values[0];
      add('circle',{cx:220,cy:78,r:59,fill:'#b6d6ce',stroke:'#416558','stroke-width':2});
      if(id==='pipe-insulation-jacket'){
        add('circle',{cx:220,cy:78,r:59*diameter/(diameter+2*values[1]),fill:'#f7fbf9',stroke:'#416558','stroke-width':2});
        label(175,'Ø '+format(diameter+2*values[1])+' mm insulated outside diameter');
      }else{
        label(175,'Ø '+format(diameter)+' mm internal bore');
      }
    }
  }
  function refresh(){
    status.textContent='';
    output.replaceChildren();
    drawing?.replaceChildren();
    if(send)send.disabled=true;
    if(rotate){rotate.disabled=true;alternate.textContent='';}
    payload=null;
    try{
      const values=inputs.map(input=>input.valueAsNumber);
      const results=services.calculate(id,values);
      for(const {name,quantity,unit} of results){
        const item=document.createElement('li');
        const figure=document.createElement('strong');
        figure.textContent=format(quantity)+' '+unit;
        item.append(name,figure);
        output.append(item);
      }
      draw(values,results);
      if(rotate){
        const rotated=values.slice();
        [rotated[2],rotated[3]]=[rotated[3],rotated[2]];
        const [, ,fit,capacity]=services.calculate(id,rotated);
        alternate.textContent='Rotating fits '+format(fit.quantity)+' modules · '+format(capacity.quantity)+' kWp.';
        rotate.disabled=false;
      }
      if(send&&services.boq({id,values}).length){
        payload={id,values};
        send.disabled=false;
      }
    }catch(error){status.textContent=error.message;}
  }
  inputs.forEach(input=>input.addEventListener('input',refresh));
  page.querySelector('#reset').addEventListener('click',()=>{
    inputs.forEach(input=>{input.value=input.defaultValue;});
    refresh();
  });
  rotate?.addEventListener('click',()=>{
    [inputs[2].value,inputs[3].value]=[inputs[3].value,inputs[2].value];
    refresh();
  });
  send?.addEventListener('click',()=>{
    if(!payload)return;
    try{
      sessionStorage.setItem('itools.services.pending',JSON.stringify(payload));
      location.href='/boq.html#services';
    }catch{status.textContent='Enable session storage to transfer quantities to the BOQ.';}
  });
  refresh();
})();
