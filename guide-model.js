// Keep every calculation in SI, converting only at the input and display boundaries.
const unitsUS = {
  'm²/L':['ft²/US gal',0.3048**2/3.785411784],
  m:['ft',0.3048],mm:['in',25.4],'m²':['ft²',0.3048**2],'m³':['ft³',0.3048**3],
  kg:['lb',0.45359237],L:['US gal',3.785411784],'kg/m³':['lb/ft³',0.45359237/0.3048**3],
  'm/s':['ft/s',0.3048],'L/s':['US gpm',3.785411784/60],'m³/h':['cfm',0.3048**3*60],
  'N m':['lb·ft',1.3558179483314],t:['US tons',0.90718474],kPa:['psi',6.894757293168],
  'W/m² K':['Btu/(h·ft²·°F)',5.678263],K:['°F change',5/9],'µm/m K':['µin/in °F',1.8]
};
function model(slug){
  const item=catalog.find(t=>t.slug===slug);
  const footing=slug==='footing-estimate';
  const fields=footing?['Length (m)','Width (m)','Excavation depth (m)','Pour thickness (mm)','Bar diameter (mm)','Length per bar (m)','Bars']:
    item.fields.map(f=>f[0].replace(/^Base length$/,'Base length (m)').replace('Coverage per litre (m²)','Coverage (m²/L)'));
  function solve(v){
    if(v.length!==fields.length||!v.every(Number.isFinite)) fail('Complete every input.');
    if(footing){
      v.forEach(positive);
      integer(v[6]);
      if(v[3]>v[2]*1000) fail('Pour thickness exceeds excavation depth.');
      const [l,w,d,h,b,s,n]=v;
      return [l*w*d,l*w*h/1000,Math.PI/4*(b/1000)**2*7850*s*n];
    }
    return [(rawTakeoff[item.name]||item.calculate)(...v)];
  }
  return {item,fields,solve,footing};
}
function measure(label,us){
  const match=label.match(/^(.*) \(([^()]+)\)$/);
  const unit=match?match[2]:label;
  const [suffix,factor]=us&&unitsUS[unit]||[unit,1];
  return [match?match[1]+' ('+suffix+')':suffix,factor];
}
function display(n){
  return n!==0 && Math.abs(n)<.0001?n.toExponential(4):n.toLocaleString('en-US',{maximumFractionDigits:6});
}
