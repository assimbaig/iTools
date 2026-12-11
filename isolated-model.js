// Dimensions are in metres except thickness, bar diameter and end deductions (mm).
function isolatedTakeoff(values,rates) {
  if (!Array.isArray(values)||values.length!==11||!Array.isArray(rates)||rates.length!==5||
      !values.concat(rates).every(x=>Number.isFinite(x)&&x>=0)) throw Error('Complete all dimensions and rates with nonnegative numbers.');
  const [l,w,h,n,d,m,b,diam,end,nx,ny]=values;
  if (![l,w,h,d,diam].every(x=>x>0)) throw Error('Enter positive footing dimensions, excavation depth and bar diameter.');
  if (![n,nx,ny].every(x=>Number.isSafeInteger(x)&&x>0)) throw Error('Use positive whole numbers for counts.');
  if (nx>500||ny>500) throw Error('This preview supports up to 500 bars per direction.');
  if ((h+b)/1000>d+1e-12) throw Error('Excavation depth must include both the footing and blinding.');
  if (2*end>=1000*Math.min(l,w)) throw Error('End deductions must leave positive bar lengths.');
  const length=l+2*m,width=w+2*m;
  const lines=[];
  function add(group,description,dimensions,quantity,index,unit){
    const minor=Math.round((quantity*rates[index]+Number.EPSILON)*100);
    if (!Number.isFinite(quantity)||quantity<.0005||!Number.isSafeInteger(minor)) throw Error('Quantity or cost outside the supported display range.');
    lines.push({group,description,dimensions,quantity,index,unit,rate:rates[index],minor});
  }
  add(0,'Footing excavation',{length,width,depth:d,count:n},length*width*d*n,0,'m³');
  if (b) add(1,'Blinding concrete',{length:l,width:w,thickness:b,count:n},l*w*b/1000*n,1,'m³');
  add(1,'Footing concrete',{length:l,width:w,thickness:h,count:n},l*w*h/1000*n,2,'m³');
  for (const [axis,span,count] of [['X',l,nx],['Y',w,ny]]){
    const run=span-2*end/1000;
    if(!Number.isSafeInteger(n*count))throw Error('Bar count outside the supported range.');
    add(2,'Straight bars · '+axis,{diameter:diam,length:run,count:n*count},Math.PI/4*(diam/1000)**2*7850*run*(n*count),3,'kg');
  }
  const measured=2*(l+w)*h/1000*n;
  add(3,'Side formwork',{measured,unit:'m²'},measured,4,'m²');
  const total=lines.reduce((s,line)=>s+line.minor,0);
  if(!Number.isSafeInteger(total))throw Error('Reduce the quantities or rates.');
  return {lines,total};
}
if(typeof module!=='undefined') module.exports=isolatedTakeoff;
