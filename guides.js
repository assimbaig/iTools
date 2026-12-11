(()=>{
 const $=s=>document.querySelector(s);
 const {id,units,cases,boq}=JSON.parse($('#guide-config').textContent);
 const {item,fields,solve,footing}=model(id);
 const inputs=[...document.querySelectorAll('.inputs input')];
 const system=$('#system'),answer=$('#answers'),diagram=$('#diagram'),send=$('#send');
 const names=footing?['Excavation','Concrete','Rebar']:[item.name];
 const us=()=>system.selectedIndex===1;
 const label=i=>measure(fields[i],us());
 const metric=[];
 const values=()=>metric.slice();
 const original=solve(cases[0]);
 let resultText='';
 let memberAngle=.57,memberPlan=false;
 const memberControls=$('#member-controls');
 if(memberControls){
   $('#member-plan').onclick=()=>{
     memberPlan=!memberPlan;
     $('#member-plan').setAttribute('aria-pressed',memberPlan);
     refresh();
   };
   $('#member-left').onclick=()=>{memberAngle-=Math.PI/12;refresh();};
   $('#member-right').onclick=()=>{memberAngle+=Math.PI/12;refresh();};
 }
 function drawMember(l,w,h){
   const node=visualControls.element(diagram,'svg',{viewBox:'0 0 420 200',class:'member-diagram',role:'img'});
   const dims=[l,w,h].map(q=>display(q/(us() ? .3048 : 1))).join(' × ')+(us()?' ft':' m');
   node.setAttribute('aria-label',(memberPlan?'Plan':'3D')+' view of member measuring '+dims);
   visualControls.member(node,l,w,h,memberAngle,memberPlan);
   visualControls.label(node,210,183,dims+' per member');
 }
 if(![...fields,...units].some(s=>measure(s,true)[1]!==1))system.remove();
 function fill(v){
   inputs.forEach((el,i)=>{
     metric[i]=v[i]??NaN;
     el.previousElementSibling.textContent=label(i)[0];
     el.value=Number.isFinite(v[i])?Number((v[i]/label(i)[1]).toPrecision(14)):'';
   });
   refresh();
 }
 function draw(v,r){
   let svg='';
   if(footing||['slab-concrete','column-concrete','beam-concrete'].includes(id)){
     const [l,w,h]=footing?[v[0],v[1],v[3]/1000]:id==='column-concrete'?[v[1]/1000,v[2]/1000,v[0]]:[v[0],v[1]/(id==='beam-concrete'?1000:1),v[2]/1000];
     if(memberControls){drawMember(l,w,h);return;}
     const scale=Math.min(282/(l+w),134/(h+0.34*(l+w)));
     const a=l*scale,b=w*scale,t=Math.max(4,h*scale),x=210+(b-a)/2,y=24;
     const p=(i,j,k)=>[x+i-j,y+.34*(i+j)+k].join(',');
     const top=[p(0,0,0),p(a,0,0),p(a,b,0),p(0,b,0)];
     const bottom=[p(0,0,t),p(a,0,t),p(a,b,t),p(0,b,t)];
     svg='<polygon points="'+top.join(' ')+'" fill="#cff3d5"/><polygon points="'+[top[3],top[2],bottom[2],bottom[3]].join(' ')+'" fill="#73b494"/><polygon points="'+[top[2],top[1],bottom[1],bottom[2]].join(' ')+'" fill="#478e78"/>';
     for(let i=1;i<9;i++)svg+='<polyline points="'+p(a*i/9,0,0)+' '+p(a*i/9,b,0)+'" stroke="#347b68" opacity=".55"/><polyline points="'+p(0,b*i/9,0)+' '+p(a,b*i/9,0)+'" stroke="#347b68" opacity=".55"/>';
     svg+='<text x="210" y="191" text-anchor="middle">Pour · '+[l,w,h].map(q=>display(q/(us() ? .3048 : 1))).join(' × ')+(us()?' ft':' m')+' per member</text>';
   }else{
     const unit=measure(units[0],us());
     const base=Math.max(Math.abs(r[0]),Math.abs(original[0]),1e-30);
     svg=[r[0],original[0]].map((q,i)=>'<g transform="translate(12 '+(30+i*67)+')"><text>'+(i?'Example 1':'Current')+'</text><text x="395" text-anchor="end">'+display(q/unit[1])+' '+unit[0]+'</text><rect y="12" width="395" height="11" rx="5" fill="#ffffff25"/><rect y="12" width="'+(395*Math.abs(q)/base)+'" height="11" rx="5" fill="'+(i?'#a3ccbd':'#c0f994')+'"/></g>').join('');
     svg+='<text x="12" y="159" opacity=".8">Comparison by magnitude</text>';
   }
   diagram.innerHTML='<svg viewBox="0 0 420 200" fill="white" font-size="15" aria-hidden="true">'+svg+'</svg>';
 }
 function refresh(){
   answer.replaceChildren();diagram.replaceChildren();
   if(memberControls)memberControls.hidden=true;
   $('#copy-result').disabled=$('#print').disabled=true;
   if(send){send.hidden=true;send.removeAttribute('href');}
   try{
     const v=values(),r=solve(v);
     if(!r.every(Number.isFinite))fail('Result is outside the supported range.');
     const summary=r.map((q,i)=>{
       const [suffix,factor]=measure(units[i],us());
       const text=(footing && Math.abs(q/factor)>=.001?(q/factor).toFixed(3):display(q/factor))+' '+suffix;
       const box=document.createElement('div');
       const title=document.createElement('small'),value=document.createElement('b');
       title.textContent=names[i];value.textContent=text;box.append(title,value);answer.append(box);
       return names[i]+' '+text;
     });
     resultText=summary.join(' · ');
     draw(v,r);
     if(memberControls)memberControls.hidden=false;
     $('#copy-result').disabled=$('#print').disabled=false;
     if(boq&&r.every(q=>q>0)){
       send.href='/boq.html#takeoff?'+new URLSearchParams({id,values:v.join(',')});
       send.hidden=false;
     }
   }catch(e){answer.textContent=e.message;}
 }
 system.onchange=()=>{
   fill(values());
 };
 inputs.forEach((el,i)=>el.oninput=()=>{metric[i]=el.valueAsNumber*label(i)[1];$('#edited').textContent='Custom inputs';refresh();});
 document.querySelectorAll('[data-case]').forEach(el=>el.onclick=()=>{
   const n=Number(el.dataset.case);
   $('#edited').textContent='Example '+(n+1)+' loaded';fill(cases[n]);inputs[0].focus();
 });
 $('#clear').onclick=()=>{fill([]);$('#edited').textContent='Enter your values';inputs[0].focus();};
 $('#print').onclick=()=>window.print();
 $('#copy-result').onclick=async function(){
   try{await navigator.clipboard.writeText(resultText);this.textContent='Copied';}
   catch{this.textContent='Select result to copy';}
   setTimeout(()=>this.textContent='Copy result',2000);
 };
 fill(cases[0]);
})();
