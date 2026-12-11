// Nominal quantities from project dimensions. All densities, rates and spacings are user inputs.
const roads = (() => {
  const m=(label,value)=>[label,'m',value,'positive'];
  const mm=(label,value)=>[label,'mm',value,'positive'];
  const any=(label,unit,value)=>[label,unit,value,'positive'];
  const optional=(label,unit,value)=>[label,unit,value,'optional'];
  const count=(label,value)=>[label,'qty',value,'count'];
  const percent=(label,value)=>optional(label,'%',value);
  const row=(name,quantity,unit,transfer=true)=>({name,quantity,unit,transfer});
  const model=(name,fields,rule,solve,sketch='')=>({name,category:'Roads and infrastructure',fields,rule,solve,sketch});
  const ceil=n=>Math.max(1,Math.ceil(n-Number.EPSILON*Math.max(n,1)*4));
  const withWaste=(amount,waste)=>amount*(1+waste/100);
  const models={
    'pavement-layer-takeoff':model('Pavement layer takeoff',[
      m('Paved length',150),m('Uniform paved width',6),
      mm('Asphalt thickness',50),any('Asphalt density','kg/m³',2400),
      mm('Base thickness',150),any('Base density','kg/m³',2100),
      mm('Subbase thickness',200),any('Subbase density','kg/m³',1900)
    ],'Multiply each compacted thickness by the paved area and its specified compacted density. The three rows transfer as material tonnes. Estimate shoulders, tapers and waste separately.',
    ([l,w,a,ad,b,bd,s,sd])=>[
      row('Asphalt material',l*w*a*ad/1e6,'t'),row('Base course material',l*w*b*bd/1e6,'t'),row('Subbase material',l*w*s*sd/1e6,'t')
    ],'pavement'),
    'road-shoulder-wedge':model('Road shoulder wedge',[m('Road length',250),m('Shoulder width per side',1.5),mm('Thickness at pavement edge',180),optional('Thickness at outer edge','mm',80),count('Identical shoulders',2)],
      'Average the two edge thicknesses for a straight taper. Multiply by width, length and the number of identical shoulders.',
      ([l,w,a,b,n])=>[row('Compacted shoulder fill',l*w*(a+b)*n/2000,'m³')],'wedge'),
    'road-spray-binder':model('Road spray binder quantity',[m('Sprayed length',400),m('Sprayed width',6.5),any('Application rate as supplied','L/m²',.45),percent('Order allowance',5)],
      'Area × application rate × order allowance factor. Use the specified rate for the product as supplied. Account for dilution or residual binder requirements in the rate before entering it.',
      ([l,w,r,a])=>[row('Area to spray',l*w,'m²',false),row('Binder order volume',withWaste(l*w*r,a),'L')]),
    'precast-curb-units':model('Precast curb units',[m('Gross curb run',112),optional('Gaps and drive crossings','m',8),m('Nominal module including joint',.5),percent('Allowance for cuts and damage',5)],
      'Deduct all interruptions. Divide by the nominal module and round up after applying allowance. Check run-by-run fitting if offcuts cannot be reused.',
      ([l,g,m,w])=>{
        if(g>=l)throw Error('The gaps must be shorter than the gross run.');
        return [row('Net curb run',l-g,'m',false),row('Precast curb units',ceil(withWaste((l-g)/m,w)),'units')];
      }),
    'crossing-protection-slab':model('Utility crossing protection slab',[m('Length along protected utility',8),m('Slab width',1.25),mm('Specified thickness',150),count('Identical crossings',3),percent('Concrete allowance',5)],
      'Use the dimensions from the approved crossing detail. Gross concrete equals length × width × thickness × count. Four vertical edges are measured separately as form contact area.',
      ([l,w,t,n,a])=>[row('Protection slab concrete',withWaste(l*w*t*n/1000,a),'m³'),row('Side formwork',2*(l+w)*t*n/1000,'m²')],'slab'),
    'pipe-bedding-surround':model('Pipe bedding and surround',[m('Length',80),m('Internal trench width',1.2),mm('Bedding below pipe',100),mm('Outside diameter',450),mm('Surround above crown',150)],
      'Price the full-width bedding below the invert separately. Surround from the invert to the cover level excludes the circular outside displacement of the pipe. Assumes a vertical trench, uniform section and a single pipe.',
      ([l,w,b,d,h])=>{
        if(d/1000>=w)throw Error('Pipe diameter must be smaller than trench width.');
        return [row('Pipe bedding material',l*w*b/1000,'m³'),row('Pipe surround material',l*(w*(d+h)/1000-Math.PI*(d/2000)**2),'m³')];
      },'pipe'),
    'rectangular-manhole-concrete':model('Rectangular manhole concrete',[m('Chamber clear length',1.2),m('Chamber clear width',1),m('Wall height above base',1.8),mm('Uniform wall thickness',180),mm('Base thickness',250),count('Identical chambers',2)],
      'Wall volume equals the difference between outside and inside plan areas multiplied by wall height. The base uses the outside footprint. Roof slabs, benching and pipe penetrations are measured separately.',
      ([l,w,h,t,b,n])=>{
        const outside=(l+2*t/1000)*(w+2*t/1000);
        return [row('Manhole walls concrete',(outside-l*w)*h*n,'m³'),row('Manhole base concrete',outside*b*n/1000,'m³')];
      },'chamber'),
    'culvert-barrel-units':model('Precast culvert barrel units',[m('Required barrel length',18.6),m('Effective installed module length',2),count('Parallel barrels',2)],
      'Round up the length per barrel to full installed modules before multiplying by the number of barrels. Enter the effective module length from the product data. Headwalls and apron lengths are separate.',
      ([l,m,n])=>[row('Units per barrel',ceil(l/m),'units',false),row('Precast culvert units',ceil(l/m)*n,'units')],'culvert'),
    'road-marking-paint':model('Road marking paint',[m('Total route length',600),mm('Line width',100),count('Identical lines',2),any('Painted fraction','%',60),any('Product coverage per coat','m²/L',2.4),count('Coats',1),percent('Order allowance',8)],
      'Use 100 percent for solid lines. For dashed lines, enter stripe length divided by stripe plus gap as a percentage. Multiply painted area by coats and divide by the product coverage.',
      ([l,w,n,f,r,c,a])=>{
        if(f>100)throw Error('Painted fraction must be 100% or less.');
        const area=l*w*n*f/100000;
        return [row('Painted surface',area,'m²',false),row('Marking paint order',withWaste(area*c/r,a),'L')];
      },'markings'),
    'guardrail-layout-quantity':model('Guardrail rail and posts',[m('Net straight run excluding terminals',78),m('Maximum post spacing from detail',2),m('Effective rail panel coverage',3.8),count('Identical runs',2)],
      'Include both ends of each run in the post count. Round the panel count up per run. Check terminal, splice, transition and anchor quantities against the approved system layout.',
      ([l,s,p,n])=>[row('Standard guardrail posts',(ceil(l/s)+1)*n,'posts'),row('Standard rail panels',ceil(l/p)*n,'panels')],'rail')
  };
  function calculate(id,values){
    if(!Object.hasOwn(models,id))throw Error('Unknown calculator.');
    const item=models[id];
    if(!Array.isArray(values)||values.length!==item.fields.length)throw Error('Complete the dimensions.');
    item.fields.forEach(([label,,,type],i)=>{
      const value=values[i];
      if(!Number.isFinite(value)||value<0||(type!=='optional'&&value===0)||(type==='count'&&!Number.isSafeInteger(value))){
        throw Error('Check '+label.toLowerCase()+'. '+(type==='count'?'Enter a positive whole number.':'Enter a valid measurement.'));
      }
    });
    const results=item.solve(values);
    if(results.some(({quantity})=>!Number.isFinite(quantity)||quantity<0||quantity>1e12))throw Error('A result is outside the supported range.');
    return results;
  }
  function boq(payload){
    return calculate(payload.id,payload.values).filter(row=>row.transfer&&row.quantity>=.0005).map(({name,quantity,unit})=>({
      group:3,description:name,dimensions:{measured:quantity,unit}
    }));
  }
  return {models,calculate,boq};
})();
if(typeof module!=='undefined')module.exports=roads;
