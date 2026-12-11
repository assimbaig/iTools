const visualControls=(()=>{
  const ns='http://www.w3.org/2000/svg';
  const fmt=(n,digits=2)=>n.toLocaleString('en-US',{maximumFractionDigits:digits});
  function element(parent,tag,attributes,text){
    const node=document.createElementNS(ns,tag);
    for(const [name,value] of Object.entries(attributes))node.setAttribute(name,value);
    if(text!==undefined)node.textContent=text;
    parent.append(node);
    return node;
  }
  function label(parent,x,y,text,options={}){
    return element(parent,'text',{x,y,'text-anchor':'middle',fill:'#214b3e','font-size':14,...options},text);
  }
  function rect(parent,x,y,width,height,fill){
    return element(parent,'rect',{x,y,width,height,fill,stroke:'#416558','stroke-width':1.2});
  }
  function line(parent,x1,y1,x2,y2,stroke='#416558'){
    return element(parent,'line',{x1,y1,x2,y2,stroke,'stroke-width':1.4});
  }
  // Keep box geometry in real proportions. Choose front faces from the viewing azimuth.
  function member(parent,l,w,h,angle,plan){
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const c=Math.cos(angle),s=Math.sin(angle);
    function project(z){
      return corners.map(([i,j])=>{
        const x=i*l/2,y=j*w/2;
        return [x*c-y*s,(x*s+y*c)*(plan?1:.44)-(plan?0:z)];
      });
    }
    const bottom=project(0),top=project(h),points=[...bottom,...top];
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const scale=Math.min(320/(maxX-minX),130/(maxY-minY));
    const fit=vertices=>vertices.map(([x,y])=>[210+(x-(minX+maxX)/2)*scale,87+(y-(minY+maxY)/2)*scale].join(',')).join(' ');
    function poly(vertices,fill){element(parent,'polygon',{points:fit(vertices),fill,stroke:'#416558','stroke-width':1.2});}
    if(!plan){
      const front=[s>=0?1:3,c>=0?2:0];
      front.forEach((i,k)=>{
        const j=(i+1)%4;
        poly([bottom[i],bottom[j],top[j],top[i]],['#74a993','#99c6ae'][k]);
      });
    }
    poly(top,'#cfe7d9');
  }
  function select(buttons,active){
    buttons.forEach((button,index)=>button.setAttribute('aria-pressed',index===active?'true':'false'));
  }
  return {element,label,rect,line,fmt,member,select};
})();
