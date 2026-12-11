function drawReinforcement(svg, sketch, values) {
  svg.replaceChildren();
  const ns='http://www.w3.org/2000/svg';
  function add(tag,attrs,text) {
    const item=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs)) item.setAttribute(key,value);
    if(text) item.textContent=text;
    svg.append(item);
  }
  const style={fill:'none',stroke:'#285b48','stroke-width':7,'stroke-linecap':'round','stroke-linejoin':'round'};
  const paths={
    straight:'M55 95 H345',
    stock:'M34 70 H366 M34 131 H108 M125 131 H199 M216 131 H290',
    laps:'M34 89 H245 M156 110 H366',
    L:'M70 53 V130 Q70 154 94 154 H320',
    U:'M70 51 V136 Q70 155 89 155 H311 Q330 155 330 136 V51',
    Z:'M39 141 H117 Q134 141 146 129 L251 65 Q263 53 280 53 H361',
    link:'M200 146 H91 Q70 146 70 126 V68 Q70 48 91 48 H309 Q330 48 330 68 V126 Q330 146 309 146 H235 M235 146 L207 122 M200 146 L228 122',
    arc:'M95 136 Q96 59 177 59 H308',
    spiral:'M83 101 Q105 36 128 101 T173 101 T218 101 T263 101 T308 101',
    taper:'M51 73 L349 42 V147 L51 118 Z',
    stairs:'M47 150 H100 V128 H153 V106 H206 V84 H259 V62 H312 V40 H353 L353 59 L50 170 Z',
    curb:'M66 143 L123 60 H277 L334 143 Z',
    void:'M77 42 H323 V153 H77 Z M128 71 H272 V125 H128 Z'
  };
  if(sketch==='mesh'){
    for(let x=67;x<=333;x+=38)add('path',{d:'M'+x+' 48 V150',...style,'stroke-width':3});
    for(let y=52;y<=150;y+=19)add('path',{d:'M60 '+y+' H340',...style,'stroke-width':3});
  }else if(sketch==='ring'||sketch==='cylinder'){
    add('ellipse',{cx:200,cy:sketch==='ring'?96:61,rx:105,ry:35,...style});
    if(sketch==='cylinder')add('path',{d:'M95 61 V125 a105 35 0 0 0 210 0 V61',...style});
  }else if(paths[sketch]){
    add('path',{d:paths[sketch],...style});
  }
  const detail=sketch==='arc'?'Centreline radius '+values[0]+' mm · '+values[1]+'°':
    sketch==='cylinder'?'Diameter '+values[0]+' mm · Height '+values[1]+' m':
    'Schematic · dimensions from the input fields';
  add('text',{x:200,y:187,'text-anchor':'middle',fill:'#245341','font-size':14},detail);
}
