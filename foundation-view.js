function drawFoundation(scene, shape, values, lines, angle, plan) {
  const [length,width,height]=values;
  const format = n => n.toLocaleString('en-US',{maximumFractionDigits:3});
  const label = (x,y,text) => '<text x="'+x+'" y="'+y+'" fill="#214536" font-size="16" text-anchor="middle">'+text+'</text>';
  const polygon = (path,fill) => '<polygon points="'+path.map(point=>point.join(',')).join(' ')+'" fill="'+fill+'" stroke="#41685a" stroke-width="1.5"/>';
  let drawing='';
  function boxScene(tiers){
    const projected = tiers.map(([l,w,bottom,top])=>{
      const corners = [[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]];
      const project = z => corners.map(([x,y])=>{
        const side=x*Math.sin(angle)+y*Math.cos(angle);
        return [x*Math.cos(angle)-y*Math.sin(angle),(plan?1:.47)*side-(plan?0:z)];
      });
      return [project(bottom),project(top)];
    });
    const points=projected.flat(2);
    const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const scale=Math.min(450/(right-left),173/(bottom-top));
    const fit=points=>points.map(([x,y])=>[300+(x-(left+right)/2)*scale,120+(y-(bottom+top)/2)*scale]);
    for(const [floor,roof] of projected){
      const front=[Math.sin(angle)>=0?1:3,Math.cos(angle)>=0?2:0];
      if(!plan)front.forEach((i,j)=>{
        const next=(i+1)%4;
        drawing+=polygon(fit([floor[i],floor[next],roof[next],roof[i]]),['#9ac5b1','#73a790'][j]);
      });
      drawing+=polygon(fit(roof),'#d4eddf');
    }
  }
  if (shape==='block'||shape==='step'){
    const tiers=[[length,width,0,height]];
    if(shape==='step') tiers.push([values[3],values[4],height,height+values[5]]);
    boxScene(tiers);
    drawing+=label(300,246,format(length)+' m × '+format(width)+' m · '+format(height)+' m '+(shape==='step'?'lower tier':'deep'));
  } else if(shape==='cylinder'){
    const scale=Math.min(270/length,158/(width+length*.28));
    const rx=length*scale/2, ry=plan?rx*.72:rx*.28;
    const fitPlan=Math.min(1,155/(ry*2));
    drawing+='<ellipse cx="300" cy="'+(plan?120:46+ry)+'" rx="'+(plan?rx*fitPlan:rx)+'" ry="'+(plan?ry*fitPlan:ry)+'" fill="#d4eddf" stroke="#41685a"/>';
    if(!plan){
      const ceiling=46+ry, floor=ceiling+width*scale;
      drawing+='<path d="M '+(300-rx)+' '+ceiling+' v '+(floor-ceiling)+' a '+rx+' '+ry+' 0 0 0 '+(2*rx)+' 0 v '+(ceiling-floor)+' a '+rx+' '+ry+' 0 0 1 '+(-2*rx)+' 0 Z" fill="#99c4b0" stroke="#41685a"/>';
    }
    drawing+=label(300,246,'Ø '+format(length)+' m · '+format(width)+' m deep');
  } else if(shape==='trench'||shape==='pit'){
    const bottom=shape==='trench'?width:length;
    const left=height*values[3],right=height*(shape==='trench'?values[4]:values[3]);
    const top=bottom+left+right,scale=400/top;
    const x=100,b=201;
    drawing=polygon([[x,52],[x+400,52],[x+(left+bottom)*scale,b],[x+left*scale,b]],'#d2b891');
    drawing+=label(300,34,format(top)+' m top width')+label(x+(left+bottom/2)*scale,225,format(bottom)+' m bottom');
    drawing+=label(300,259,format(height)+' m vertical depth');
  } else if(shape==='layers'||shape==='lift'){
    const layerCount=shape==='lift'?Math.min(18,lines[2][1]):2;
    const ratio=shape==='layers'?values[3]/height:1;
    drawing+='<rect x="100" y="45" width="400" height="147" rx="5" fill="#f1ebe0" stroke="#a69a83"/>';
    const fillHeight=147*ratio;
    for(let i=0;i<layerCount;i++){
      drawing+='<rect x="100" y="'+(192-fillHeight+(fillHeight/layerCount)*i)+'" width="400" height="'+(fillHeight/layerCount)+'" fill="'+(i%2===0?'#d5be98':'#c3a87b')+'" stroke="#9b7b52"/>';
    }
    drawing+=label(300,227,format(height)+' m '+(shape==='lift'?'compacted thickness':'removal depth'));
    drawing+=label(300,252,shape==='lift'?format(lines[2][1])+' compacted lifts':format(values[3])+' m compacted replacement');
  } else {
    const max=Math.max(1,...lines.map(([,q])=>q));
    lines.forEach(([name,quantity,unit],i)=>{
      const y=34+i*76;
      drawing+=label(300,y,name+' · '+format(quantity)+' '+unit);
      drawing+='<rect x="100" y="'+(y+10)+'" width="400" height="16" rx="6" fill="#e6efe9"/><rect x="100" y="'+(y+10)+'" width="'+400*quantity/max+'" height="16" rx="6" fill="'+['#6eac90','#9eb78f','#b89b72'][i]+'"/>';
    });
  }
  scene.innerHTML=drawing;
}
