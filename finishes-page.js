(() => {
  const page=document.querySelector('[data-finishes]');
  const id=page.dataset.finishes;
  const inputs=[...page.querySelectorAll('.fields input')];
  const output=page.querySelector('#results');
  const drawing=page.querySelector('#finish-drawing');
  const send=page.querySelector('#add');
  const status=page.querySelector('#finish-status');
  const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
  let payload;
  let roomView=0;
  const roomButtons=[...page.querySelectorAll('[data-room-view]')];
  const roomNote=page.querySelector('#room-view-note');
  roomButtons.forEach((button,index)=>button.addEventListener('click',()=>{
    roomView=index;
    visualControls.select(roomButtons,index);
    refresh();
  }));
  function drawRoom(values){
    const [l,w,h,openings]=values;
    const width=roomView===2?w:l, height=roomView===0?w:h;
    const scale=Math.min(320/width,115/height);
    const boxWidth=width*scale,boxHeight=height*scale;
    const x=220-boxWidth/2,y=83-boxHeight/2;
    visualControls.rect(drawing,x,y,boxWidth,boxHeight,'#dbefe4');
    for(let i=1;i<6;i++){
      const position=x+i*boxWidth/6;
      visualControls.line(drawing,position,y,position,y+boxHeight,'#bbd3c5');
    }
    visualControls.label(drawing,220,171,format(width)+' m × '+format(height)+' m');
    const title=['Floor plan','Long wall elevation','Short wall elevation'][roomView];
    drawing.setAttribute('aria-label',title+' '+format(width)+' by '+format(height)+' metres');
    roomNote.textContent=roomView===0?'Net room perimeter: '+format(2*(l+w)-values[4])+' m after door widths.':
      title+' · gross face '+format(width*height)+' m². The combined '+format(openings)+' m² opening deduction applies to all walls.';
  }
  function draw(values){
    if(!drawing)return;
    if(roomButtons.length){drawRoom(values);return;}
    const ns='http://www.w3.org/2000/svg';
    const shape=finishes.models[id].sketch;
    function add(tag,attributes,text){
      const node=document.createElementNS(ns,tag);
      for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
      if(text)node.textContent=text;
      drawing.append(node);
    }
    const style={fill:'#dbefe4',stroke:'#416558','stroke-width':2};
    if(shape==='room'||shape==='wall'){
      const [l,w,h]=values;
      const scale=Math.min(305/l,115/w);
      const width=l*scale,depth=w*scale;
      const x=220-width/2,y=89-depth/2;
      add('rect',{x,y,width,height:depth,rx:2,...style});
      for(let step=1;step<5;step++){
        const lineX=x+step*width/5;
        add('path',{d:'M'+lineX+' '+y+' v '+depth,stroke:'#bbd3c5',fill:'none'});
      }
      const depthLabel=y+depth+19;
      add('text',{x:220,y:depthLabel,'text-anchor':'middle',fill:'#244438','font-size':14},format(l)+' m × '+format(w)+' m');
      if(shape==='room')add('text',{x:220,y:185,'text-anchor':'middle',fill:'#244438','font-size':14},format(h)+' m wall height');
      return;
    }
    const paths={
      gable:'M65 139 L220 45 L375 139 Z M115 108 H325 M165 78 H275',
      tiles:'M65 44 H375 V143 H65 Z M65 93 H375 M169 44 V143 M272 44 V143',
      studs:'M65 45 H375 V143 H65 Z M78 45 V143 M135 45 V143 M192 45 V143 M248 45 V143 M305 45 V143 M362 45 V143',
      cabinet:'M100 41 H340 V151 H100 Z M100 96 H340 M112 41 V151 M328 41 V151'
    };
    add('path',{d:paths[shape],...style});
    let detail;
    if(shape==='gable')detail=format(values[0])+' m base · '+format(values[1])+' m rise';
    if(shape==='tiles')detail=format(values[1])+' × '+format(values[2])+' mm';
    if(shape==='studs')detail=format(values[0])+' m run · '+format(values[1])+' mm spacing';
    if(shape==='cabinet')detail=format(values[0])+' × '+format(values[1])+' mm face';
    add('text',{x:220,y:181,'text-anchor':'middle',fill:'#244438','font-size':14},detail);
  }
  function refresh(){
    status.textContent='';
    output.replaceChildren();
    drawing?.replaceChildren();
    if(roomNote)roomNote.textContent='';
    send.disabled=true;
    payload=null;
    try{
      const values=inputs.map(input=>input.valueAsNumber);
      const quantities=finishes.calculate(id,values);
      for(const {name,quantity,unit} of quantities){
        const item=document.createElement('li');
        const figure=document.createElement('strong');
        figure.textContent=format(quantity)+' '+unit;
        item.append(name,figure);
        output.append(item);
      }
      draw(values);
      if(finishes.boq({id,values}).length){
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
  send.addEventListener('click',()=>{
    if(!payload)return;
    try{
      sessionStorage.setItem('itools.finishes.pending',JSON.stringify(payload));
      location.href='/boq.html#finishes';
    }catch{status.textContent='Enable session storage to transfer quantities to the BOQ.';}
  });
  refresh();
})();
