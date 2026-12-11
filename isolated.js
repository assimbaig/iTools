(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const scene=$('#scene'),tabs=all('.modes button'),controls=all('.iso input[type=number]');
const money=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const colors=['#c4ae84','#a6bdd8','#85dbb6','#f5a75b','#c6ef78'];
let angle=.61,mode=0,data;
function draw(){
 if(!data)return;
 const [l,w,mm,n,d,m,b,diam,end,nx,ny]=data.values;
 const h=mm/1000,base=b/1000,split=$('#layers').checked&&mode===0;
 const a=mode===0?angle:0,c=Math.cos(a),s=Math.sin(a);
 const elev=mode===1?1:mode===2?0:.46,up=Math.sqrt(1-elev**2);
 const span=Math.abs(c)*l+Math.abs(s)*w,depth=Math.abs(s)*l+Math.abs(c)*w;
 const gap=split ? .115*Math.max(l,w):0;
 const bottom=base+(b?gap:0),top=bottom+h,steel=top+gap;
 const scale=Math.min(465/span,236/(depth*elev+steel*up));
 const p=(x,y,z)=>[340+(x*c-y*s)*scale,165+((x*s+y*c)*elev+(steel/2-z)*up)*scale];
 const parts=[];
 const line=(A,B,color='#365f54',weight=1)=>parts.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="'+color+'" stroke-width="'+weight+'"/>');
 const poly=(v,fill)=>parts.push('<polygon points="'+v.join(' ')+'" fill="'+fill+'" stroke="#35574e" stroke-width="1.15" stroke-linejoin="round"/>');
 function label(x,y,t){
   parts.push('<g transform="translate('+x+' '+y+')"><rect x="-48" y="-13" width="96" height="26" rx="6" fill="#f8fcfa" stroke="#c4d9d0"/><text y="5" font-size="15" text-anchor="middle" fill="#123d30" font-weight="bold">'+t+'</text></g>');
 }
 function box(z,t,palette){
   const verts=k=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>p(i*l/2,j*w/2,k));
   const lower=verts(z),upper=verts(t);
   for(const i of [s>=0?1:3,c>=0?2:0]){
     const j=(i+1)%4;
     poly([lower[i],lower[j],upper[j],upper[i]],palette[i%2]);
   }
   poly(upper,palette[2]);
 }
 if(b)box(0,base,['#96a9b6','#788f9e','#dae4e9']);
 box(bottom,top,['#88b2a1','#598979','#d5e9de']);
 const x=l/2-end/1000,y=w/2-end/1000;
 const pos=(i,k,r)=>k===1?0:r*(2*i/(k-1)-1);
 const weight=Math.max(1.4,Math.min(5,diam/1000*scale));
 for(let i=0;i<nx;i++){
   const Y=pos(i,nx,y);
   line(p(-x,Y,steel),p(x,Y,steel),'#8b482b',weight);
 }
 for(let i=0;i<ny;i++){
   const X=pos(i,ny,x);
   line(p(X,-y,steel),p(X,y,steel),'#cd7136',weight);
 }
 function dim(A,B,dx,dy,text){
   const off=v=>[v[0]+dx,v[1]+dy];
   line(A,off(A),'#78988c');line(B,off(B),'#78988c');line(off(A),off(B));
   for(const [u,v] of [off(A),off(B)])line([u-4,v+4],[u+4,v-4]);
   label((A[0]+B[0])/2+dx,(A[1]+B[1])/2+dy,text);
 }
 const X=(s>=0?1:-1)*l/2,Y=(c>=0?1:-1)*w/2;
 if(mode===2){
   dim(p(-l/2,0,0),p(l/2,0,0),0,32,l+' m');
 }else{
   dim(p(-X,Y,0),p(X,Y,0),-Math.sign(c*s||1)*23,36,l+' m');
   dim(p(X,-Y,0),p(X,Y,0),mode===1?50:Math.sign(c*s||1)*36,mode===1?0:32,w+' m');
 }
 if(mode!==1){
   const u=(c>=0?1:-1)*l/2,v=-(s>=0?1:-1)*w/2;
   dim(p(u,v,top),p(u,v,bottom),55,0,mm+' mm');
 }
 scene.innerHTML=parts.join('');
 scene.setAttribute('aria-label',tabs[mode].textContent+' view, '+l+' by '+w+' metres, '+mm+' millimetres thick, '+nx+' X bars and '+ny+' Y bars');
}
function refresh(){
 data=null;
 const values=controls.slice(0,11).map(el=>el.valueAsNumber),rates=controls.slice(11).map(el=>el.valueAsNumber);
 $('#error').textContent='';
 $('#add').disabled=true;
 $('#cost').textContent=$('#subtotal').textContent='—';
 $('#figures').replaceChildren();$('#strip').replaceChildren();scene.replaceChildren();
 all('.qty,.price b').forEach(el=>el.textContent='—');
 try{
   const {lines,total}=isolatedTakeoff(values,rates);
   data={values,rates};draw();
   $('#iso-count').textContent=values[3]+' FOOTING'+(values[3]===1?'':'S')+' · BEFORE TAX';
   $('#cost').textContent=$('#subtotal').textContent='SAR '+money(total);
   all('.price:not(.heading)').forEach((row,i)=>{
     const items=lines.filter(t=>t.index===i);
     const q=items.reduce((a,t)=>a+t.quantity,0),cost=items.reduce((a,t)=>a+t.minor,0);
     const unit=items[0]?.unit||'m³';
     row.querySelector('.qty').textContent=Number(q.toFixed(3))+' '+unit;
     row.querySelector('b').textContent=money(cost);
     if(cost){
       const bar=document.createElement('span');
       bar.style.cssText='background:'+colors[i]+';width:'+100*cost/total+'%';
       $('#strip').append(bar);
     }
     const stat=document.createElement('div');
     stat.innerHTML='<small><span style="color:'+colors[i]+'">●</span> '+row.querySelector('label').textContent+'</small><b>'+row.querySelector('.qty').textContent+'</b>';
     $('#figures').append(stat);
   });
   $('#add').disabled=false;
 }catch(e){$('#iso-count').textContent='CHECK INPUTS';$('#error').textContent=e.message;}
}
function view(i){
 mode=i;
 tabs.forEach((t,k)=>t.setAttribute('aria-pressed',k===i));
 $('#layers').disabled=i!==0;
 draw();
}
tabs.forEach((t,i)=>t.onclick=()=>view(i));
$('#layers').onchange=draw;
$('#left').onclick=()=>{angle-=.25;view(0);};
$('#right').onclick=()=>{angle+=.25;view(0);};
let start;
scene.onpointerdown=e=>{start=[e.clientX,angle];scene.setPointerCapture(e.pointerId);};
scene.onpointermove=e=>{if(start&&scene.hasPointerCapture(e.pointerId)){angle=start[1]+(e.clientX-start[0])*.012;view(0);}};
scene.onlostpointercapture=()=>{start=null;};
controls.forEach(input=>input.oninput=refresh);
$('#reset').onclick=()=>{controls.forEach(el=>el.value=el.defaultValue);angle=.61;$('#layers').checked=true;view(0);refresh();};
$('#add').onclick=()=>{
 if(!data)return;
 try{
   const draft=JSON.parse(sessionStorage.getItem('itools.boq.draft.v1'));
   if(draft?.currency&&draft.currency!=='SAR')throw Error('Your BOQ uses a different currency. No items added.');
   sessionStorage.setItem('itools.isolated.pending',JSON.stringify(data));
   location.href='/boq.html#isolated';
 }catch(e){$('#error').textContent=e.message;}
};
refresh();
})();
