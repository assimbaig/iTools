(() => {
  const page=document.querySelector('[data-roads]');
  const id=page.dataset.roads;
  const inputs=[...page.querySelectorAll('.fields input')];
  const output=page.querySelector('#results');
  const drawing=page.querySelector('#road-drawing');
  const send=page.querySelector('#add');
  const status=page.querySelector('#road-status');
  const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
  let payload;
  const pavementButtons=[...page.querySelectorAll('[data-pavement-view]')];
  const pavementNote=page.querySelector('#pavement-view-note');
  let pavementView=0;
  pavementButtons.forEach((button,index)=>button.addEventListener('click',()=>{
    pavementView=index;
    visualControls.select(pavementButtons,index);
    refresh();
  }));

  function draw(values,quantities){
    if(!drawing)return;
    const svg='http://www.w3.org/2000/svg';
    const kind=roads.models[id].sketch;
    function add(tag,attrs,text){
      const node=document.createElementNS(svg,tag);
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
      if(text)node.textContent=text;
      drawing.append(node);
    }
    function label(y,text){add('text',{x:220,y,'text-anchor':'middle','font-size':14,fill:'#173f30'},text);}
    function rect(x,y,width,height,fill){add('rect',{x,y,width,height,fill,stroke:'#294f43','stroke-width':1.2});}
    function path(d,fill,extra={}){add('path',{d,fill,stroke:'#376759','stroke-width':2,...extra});}

    if(kind==='pavement'){
      const layers=[
        ['Asphalt',values[2],'#b1beb8'],['Base',values[4],'#cab995'],['Subbase',values[6],'#e7d9b9']
      ];
      const total=layers.reduce((sum,[,depth])=>sum+depth,0);
      if(pavementView===1){
        const max=Math.max(...quantities.map(q=>q.quantity));
        quantities.forEach((q,index)=>{
          const y=23+index*54;
          label(y,layers[index][0]+' · '+format(q.quantity)+' t');
          rect(55,y+7,max===0?0:330*q.quantity/max,14,layers[index][2]);
        });
        drawing.setAttribute('aria-label','Comparison of compacted layer material mass');
        pavementNote.textContent='Bars compare asphalt, base and subbase mass from the entered thicknesses and densities.';
        return;
      }
      drawing.setAttribute('aria-label','Pavement section with layer thickness labels');
      pavementNote.textContent='Combined compacted thickness: '+format(total)+' mm. Thin layers are enlarged for readability.';
      let top=30;
      for(const [name,depth,color] of layers){
        const height=21+57*depth/total;
        rect(50,top,340,height,color);
        label(top+height/2+5,name+' · '+format(depth)+' mm');
        top+=height;
      }
      label(177,format(values[1])+' m paved width');
      return;
    }
    if(kind==='wedge'){
      const [,,inner,outer]=values;
      const scale=94/Math.max(inner,outer);
      path('M60 '+(142-inner*scale)+' L380 '+(142-outer*scale)+' V142 H60 Z','#d2bf95');
      label(176,format(inner)+' mm → '+format(outer)+' mm across '+format(values[1])+' m');
    }
    if(kind==='slab'){
      path('M60 72 L330 53 L384 91 L113 115 Z','#dbece3');
      path('M113 115 L384 91 V118 L113 143 Z','#8eb8a3');
      path('M60 72 L113 115 V143 L60 101 Z','#74a391');
      label(176,format(values[0])+' × '+format(values[1])+' m · '+format(values[2])+' mm thick');
    }
    if(kind==='pipe'){
      const [,width,bedding,diameter,cover]=values;
      const height=bedding+diameter+cover;
      const scale=Math.min(320/(width*1000),119/height);
      const actualWidth=width*1000*scale,actualHeight=height*scale;
      const x=220-actualWidth/2,bottom=145,radius=diameter*scale/2;
      rect(x,bottom-actualHeight,actualWidth,actualHeight,'#dac8a2');
      rect(x,bottom-bedding*scale,actualWidth,bedding*scale,'#bfa272');
      add('circle',{cx:220,cy:bottom-bedding*scale-radius,r:radius,fill:'#f6fcfa',stroke:'#416558','stroke-width':2});
      label(177,'Ø '+format(diameter)+' mm · '+format(width)+' m trench');
    }
    if(kind==='chamber'){
      rect(67,39,306,102,'#a9cabb');
      rect(97,56,246,68,'#f7fbf9');
      label(92,format(values[0])+' × '+format(values[1])+' m clear opening');
      label(177,format(values[3])+' mm wall thickness');
    }
    if(kind==='culvert'){
      rect(65,50,310,92,'#d9ebe3');
      rect(78,63,284,66,'#fff');
      for(let x=125;x<360;x+=60)path('M'+x+' 50 V63 M'+x+' 129 V142','none');
      label(177,format(values[1])+' m module · '+format(values[2])+' parallel barrel(s)');
    }
    if(kind==='markings'){
      rect(45,51,350,95,'#60746b');
      const fraction=values[3]/100;
      for(let x=59;x<389;x+=58){
        path('M'+x+' 98 h'+Math.min(58*fraction,390-x),'none',{stroke:'#fff','stroke-width':5});
      }
      label(177,format(values[3])+'% painted · '+format(values[1])+' mm line width');
    }
    if(kind==='rail'){
      for(let x=62;x<=378;x+=63)path('M'+x+' 63 V142','none',{'stroke-width':9});
      rect(50,67,340,20,'#bad6ca');
      label(177,format(values[1])+' m maximum post spacing');
    }
  }

  function refresh(){
    status.textContent='';
    output.replaceChildren();
    drawing?.replaceChildren();
    if(pavementNote)pavementNote.textContent='';
    send.disabled=true;
    payload=null;
    try{
      const values=inputs.map(input=>input.valueAsNumber);
      const quantities=roads.calculate(id,values);
      for(const {name,quantity,unit} of quantities){
        const item=document.createElement('li');
        const figure=document.createElement('strong');
        figure.textContent=format(quantity)+' '+unit;
        item.append(name,figure);
        output.append(item);
      }
      draw(values,quantities);
      if(roads.boq({id,values}).length){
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
      sessionStorage.setItem('itools.roads.pending',JSON.stringify(payload));
      location.href='/boq.html#roads';
    }catch{status.textContent='Enable session storage to transfer quantities to the BOQ.';}
  });
  refresh();
})();
