// Working estimates from supplied operating data and approved layout quantities.
const services = (() => {
  const f=(label,unit,value,type='positive')=>[label,unit,value,type];
  const m=(label,value)=>f(label,'m',value);
  const mm=(label,value)=>f(label,'mm',value);
  const count=(label,value)=>f(label,'qty',value,'count');
  const zero=(label,unit,value)=>f(label,unit,value,'nonnegative');
  const percent=(label,value)=>f(label,'%',value,'percent');
  const efficiency=(label,value)=>f(label,'%',value,'efficiency');
  const row=(name,quantity,unit,transfer=false)=>({name,quantity,unit,transfer});
  const e=(name,fields,rule,solve,sketch='')=>({name,category:'Electrical estimating',fields,rule,solve,sketch});
  const mqp=(name,fields,rule,solve,sketch='')=>({name,category:'Mechanical and plumbing',fields,rule,solve,sketch});
  const solar=(name,fields,rule,solve,sketch='')=>({name,category:'Solar estimation',fields,rule,solve,sketch});
  const ceil=n=>Math.max(1,Math.ceil(n-Number.EPSILON*Math.max(n,1)*4));
  const waste=(amount,pct)=>amount*(1+pct/100);
  const powerFactor=value=>{
    if(value>1)throw Error('Power factor must be greater than zero and at most 1.');
    return value;
  };
  const models={
    'single-phase-current':e('Single-phase load current',[f('Real input power','kW',5),f('Terminal voltage','V',230),f('Power factor','ratio',.9)],
      'Current equals real electrical input power divided by voltage × power factor. Use the load input rating.',
      ([p,v,pf])=>[row('Estimated load current',1000*p/(v*powerFactor(pf)),'A')]),
    'three-phase-current':e('Balanced three-phase load current',[f('Total real input power','kW',30),f('Line-to-line voltage','V',400),f('Power factor','ratio',.86)],
      'Current equals total real input power divided by √3 × line-to-line voltage × power factor. Assumes a balanced three-phase load.',
      ([p,v,pf])=>[row('Estimated line current',1000*p/(Math.sqrt(3)*v*powerFactor(pf)),'A')]),
    'dc-cable-drop':e('DC two-wire voltage drop',[m('One-way conductor length',25),f('Conductor resistance at operating temperature','Ω/km',3.08),f('Load current','A',15),f('Supply voltage','V',48)],
      'Multiply round-trip conductor length in kilometres by conductor resistance per kilometre and current. Assumes equal outgoing and return conductors. Verify the entered resistance at operating temperature.',
      ([l,r,a,v])=>{const drop=2*l*r*a/1000;return [row('Estimated voltage drop',drop,'V'),row('Drop as a share of supply',100*drop/v,'%')];}),
    'balanced-three-phase-demand':e('Balanced three-phase demand estimate',[f('Connected electrical load','kW',42),efficiency('Demand factor',70),f('Power factor','ratio',.92),f('Line-to-line voltage','V',400)],
      'Multiply connected input load by your demand factor, then divide by power factor for apparent demand. Derive balanced line current from apparent demand and line voltage.',
      ([load,d,pf,v])=>{const kw=load*d/100,kva=kw/powerFactor(pf);return [row('Demand',kw,'kW'),row('Apparent demand',kva,'kVA'),row('Balanced line current',1000*kva/(Math.sqrt(3)*v),'A')];}),
    'motor-input-energy':e('Motor input energy',[f('Mechanical shaft output','kW',11),efficiency('Motor efficiency',90),f('Operating period','h',8)],
      'Divide shaft output by efficiency to estimate electrical input power. Multiply input power by operating hours.',
      ([p,e,h])=>[row('Electrical input power',100*p/e,'kW'),row('Electrical input energy',100*p/e*h,'kWh')]),
    'battery-load-runtime':e('Battery runtime from usable capacity',[f('Usable stored energy','Wh',2400),efficiency('Conversion efficiency',90),f('Constant output load','W',300)],
      'Multiply usable stored energy by conversion efficiency and divide by a constant load. Enter usable capacity at your operating conditions.',
      ([c,e,w])=>[row('Estimated runtime',c*e/100/w,'h')]),
    'electrical-cable-order':e('Cable run order length',[m('Measured one-way route',45),m('Allowance per termination',1.5),count('Parallel runs',3),percent('Cutting and routing allowance',8)],
      'Add a tail allowance at both ends of each run. Multiply by the number of runs and apply the purchasing allowance.',
      ([l,t,n,w])=>[row('Cable order length',waste((l+2*t)*n,w),'m',true)]),
    'tray-support-count':e('Cable tray supports',[m('Straight tray run',28),m('Specified maximum support spacing',1.5),count('Identical runs',2),zero('Extra scheduled supports','qty',4)],
      'Count spaces by rounding up run length ÷ specified spacing, then include both ends and the scheduled extras. Apply the actual support layout separately at offsets and fittings.',
      ([l,s,n,x])=>{if(!Number.isSafeInteger(x))throw Error('Additional supports must be a whole number.');return [row('Tray supports',(ceil(l/s)+1)*n+x,'supports',true)];}),
    'conduit-stock-lengths':e('Conduit stock lengths',[m('Net conduit length',58),m('Stock length',3),percent('Cutting allowance',10)],
      'Add cutting allowance and divide by the stock length. Round up and check the cut list where offcuts cannot be reused.',
      ([l,s,w])=>[row('Conduit stock pieces',ceil(waste(l,w)/s),'pieces',true)]),
    'lighting-fixture-quantity':e('Lighting fixture quantity',[f('Target maintained illuminance','lx',300),f('Floor area','m²',48),f('Light output per fixture','lm',3200),efficiency('Utilisation factor',60),efficiency('Maintenance factor',80)],
      'Divide illuminance × area by fixture lumens × utilisation × maintenance factor. Use factors from lighting calculations or manufacturer data. The count is an average illuminance estimate.',
      ([x,a,l,u,m])=>[row('Estimated fixtures',ceil(x*a/(l*u*m/10000)),'fixtures',true)]),
    'duct-air-velocity':mqp('Rectangular duct air velocity',[mm('Inside width',500),mm('Inside height',300),f('Airflow','m³/h',1800)],
      'Convert airflow to cubic metres per second and divide by the internal area.',
      ([w,h,q])=>[row('Internal duct area',w*h/1e6,'m²'),row('Mean air velocity',q*1e6/(3600*w*h),'m/s')],'duct'),
    'rectangular-duct-wrap':mqp('Rectangular duct insulation wrap',[mm('Outside duct width',500),mm('Outside duct height',300),m('Straight duct length',20),percent('Overlap and waste',10)],
      'Multiply outside perimeter by straight duct length, then apply the order allowance. Price fittings separately.',
      ([w,h,l,a])=>[row('Duct wrap to order',waste(2*(w+h)*l/1000,a),'m²',true)],'duct'),
    'pipe-insulation-jacket':mqp('Pipe insulation jacket',[mm('Outside pipe diameter',110),mm('Radial insulation thickness',25),m('Insulated straight length',32),percent('Overlap and waste',10)],
      'Use the outside diameter of the insulated pipe. Jacket area equals outside circumference × run plus entered allowance.',
      ([d,t,l,w])=>[row('Jacket area to order',waste(Math.PI*(d+2*t)*l/1000,w),'m²',true)],'jacket'),
    'full-pipe-water-volume':mqp('Full pipe water volume',[mm('Internal bore',80),m('Full pipe length',60)],
      'Multiply the internal circular area by length and convert cubic metres to litres.',
      ([d,l])=>[row('Water in full pipe',Math.PI*(d/2000)**2*l*1000,'L')],'jacket'),
    'pump-input-energy':mqp('Pump input energy',[f('Liquid flow','m³/h',24),m('Total dynamic head',30),f('Liquid density','kg/m³',1000),efficiency('Combined pump and drive efficiency',68),f('Operating period','h',8)],
      'Hydraulic power equals density × gravity × volumetric flow × total dynamic head. Divide by combined efficiency to estimate electrical input and multiply by operating hours for energy.',
      ([q,h,d,e,t])=>{const input=d*9.80665*q*h/(3600*1000)/(e/100);return [row('Pump input power',input,'kW'),row('Pump input energy',input*t,'kWh')];}),
    'water-heating-runtime':mqp('Water heating runtime',[f('Water volume','L',160),f('Temperature increase','°C',35),f('Heater input power','kW',3),efficiency('Heat delivery efficiency',90)],
      'Approximate water mass as one kilogram per litre and specific heat as 4.186 kJ/kg·K. Divide required energy by effective heater output. Excludes tank heat loss during recovery.',
      ([v,t,p,e])=>{const thermal=v*t*4.186/3600;return [row('Heat delivered to water',thermal,'kWh'),row('Estimated heating period',thermal/(p*e/100),'h')];}),
    'water-tank-fill-time':mqp('Tank fill time with draw-off',[f('Usable volume to fill','L',2400),f('Inlet flow','L/min',42),zero('Concurrent draw-off','L/min',12)],
      'Divide target volume by inlet flow less concurrent draw-off. Assumes steady rates and a positive net inflow.',
      ([v,i,o])=>{if(o>=i)throw Error('Inlet flow must exceed draw-off.');return [row('Net inflow',i-o,'L/min'),row('Estimated fill time',v/(i-o),'min')];}),
    'chilled-water-flow':mqp('Chilled-water flow estimate',[f('Sensible water-side load','kW',35),f('Supply-return temperature difference','°C',5)],
      'Estimate pure-water flow from thermal power divided by specific heat × temperature difference. Uses 4.186 kJ/kg·K and approximates one kilogram per litre. Check fluid data for glycol.',
      ([p,d])=>[row('Estimated chilled-water flow',p/(4.186*d),'L/s')]),
    'hydronic-expansion-volume':mqp('Hydronic fluid expansion volume',[f('Initial fluid volume','L',400),efficiency('Expected fluid volume expansion',4)],
      'Multiply initial fluid volume by the expansion percentage for the fluid and operating range. This estimates fluid expansion volume.',
      ([v,p])=>[row('Expanded fluid volume',v*p/100,'L'),row('Warm system fluid volume',v*(1+p/100),'L')]),
    'pipe-hanger-count':mqp('Pipe hanger quantity',[m('Straight pipe run',40),m('Maximum spacing from approved detail',2.4),count('Identical runs',2),zero('Additional scheduled hangers','qty',4)],
      'Round up the span count, include supports at both ends and add scheduled extras. Enter spacing from your approved pipe support detail.',
      ([l,s,n,x])=>{if(!Number.isSafeInteger(x))throw Error('Additional hangers must be a whole number.');return [row('Hangers for straight runs',(ceil(l/s)+1)*n+x,'hangers',true)];}),
    'solar-roof-fit':solar('Solar roof fit and module count',[m('Usable roof length',12),m('Usable roof width',7),m('Module length on plan',2.1),m('Module width on plan',1.13),zero('Gap between adjacent modules','m',.09),zero('Clear gap between rows','m',.65),f('Module rating','W',550)],
      'Count whole modules along each rectangular axis using the module footprint on plan and gaps only between adjacent modules. Use net roof dimensions after deducting access strips, obstacles and setbacks.',
      ([l,w,a,b,g,r,p])=>{
        const across=Math.floor((l+g)/(b+g)+1e-12),rows=Math.floor((w+r)/(a+r)+1e-12);
        return [row('Modules per row',across,'modules'),row('Rows',rows,'rows'),row('Modules that fit',across*rows,'modules',true),row('DC nameplate capacity',across*rows*p/1000,'kWp')];
      },'solar-grid'),
    'solar-target-module-count':solar('Solar modules for target capacity',[f('Target DC capacity','kWp',20),f('Module nameplate','W',550)],
      'Divide target DC watts by module wattage and round up. The installed nameplate shows the resulting capacity.',
      ([c,p])=>{const n=ceil(c*1000/p);return [row('Modules required',n,'modules',true),row('Resulting DC capacity',n*p/1000,'kWp')];}),
    'solar-yield-estimate':solar('Solar energy yield estimate',[f('DC nameplate capacity','kWp',15),f('Average equivalent full-sun hours per day','h/day',5.8),efficiency('Net performance ratio',78),count('Days in period',30)],
      'Multiply nameplate capacity by equivalent full-sun hours and performance ratio. Use solar resource at the array plane and include aggregate losses in the performance ratio.',
      ([p,h,r,n])=>{if(h>24)throw Error('Daily sun hours must be at most 24.');const d=p*h*r/100;return [row('Average daily AC energy',d,'kWh/day'),row('Period AC energy',d*n,'kWh')];}),
    'solar-dc-ac-ratio':solar('Solar DC to AC ratio',[f('Array nameplate','kWp',18),f('Total inverter AC rating','kW',15)],
      'Divide DC nameplate capacity by inverter AC rating. Use the manufacturer’s limits and a production model to evaluate clipping.',
      ([d,a])=>[row('DC-to-AC ratio',d/a,'ratio')]),
    'solar-self-consumption':solar('Solar self-consumption balance',[f('Generated period energy','kWh',1700),zero('Metered grid export','kWh',440),f('Site energy consumption','kWh',2100)],
      'Assumes generation either serves the same-period site load or is exported. Subtract grid export from generation to estimate self-use. Use consistent meter boundaries and treat storage losses separately.',
      ([g,x,l])=>{if(x>g||g-x>l)throw Error('Check that exports and self-use fit generation and site consumption.');return [row('Solar used on site',g-x,'kWh'),row('Site energy supplied by solar',100*(g-x)/l,'%'),row('Self-consumption of solar output',100*(g-x)/g,'%')];}),
    'solar-energy-value':solar('Solar energy value estimate',[f('Energy used on site','kWh',1200),zero('Energy exported','kWh',500),zero('Avoided tariff per kWh','currency/kWh',.22),zero('Export credit per kWh','currency/kWh',.08)],
      'Rate self-used energy at the avoided tariff and exports at the export credit. Amounts use the common currency you enter. Fixed and demand charges are excluded.',
      ([u,x,a,c])=>[row('Estimated import cost avoided',u*a,'currency'),row('Estimated export credit',x*c,'currency'),row('Combined energy value',u*a+x*c,'currency')]),
    'solar-simple-payback':solar('Solar simple payback',[f('Installed cost','currency',48000),f('Annual electricity value','currency/yr',7900),zero('Annual operating costs','currency/yr',600)],
      'Divide installed cost by annual electricity value less annual operating costs. This is a constant annual value estimate with no financing or discounting.',
      ([c,v,o])=>{if(o>=v)throw Error('Annual costs must be below the annual electricity value.');return [row('Estimated annual net value',v-o,'currency/yr'),row('Simple payback',c/(v-o),'years')];}),
    'solar-battery-autonomy':solar('Solar battery autonomy estimate',[f('Average off-grid daily load','kWh/day',8),f('Autonomy period','days',1.5),efficiency('Usable capacity fraction',80),efficiency('Delivery efficiency',92)],
      'Multiply daily load by autonomy days, then divide by usable capacity fraction and delivery efficiency. Enter project-specific operating fractions.',
      ([l,d,u,e])=>[row('Energy to deliver',l*d,'kWh'),row('Estimated nominal storage',l*d/(u*e/10000),'kWh')]),
    'solar-array-rail-order':solar('Solar mounting rail order',[count('Identical rows',5),m('Measured rail run per row',9),count('Rails per row',2),m('Stock rail length',4.2),percent('Cutting allowance',8)],
      'Multiply measured rail run by rails per row and rows. Apply cutting allowance and round to stock pieces, assuming reusable offcuts. Use the approved mounting layout for rail runs.',
      ([n,l,r,s,w])=>[row('Rail run before allowance',n*l*r,'m'),row('Stock rails to order',ceil(waste(n*l*r,w)/s),'pieces',true)]),
    'solar-module-clamp-order':solar('Solar module clamp count',[count('Rows',5),count('Modules per row',8),count('Clamp rails per row',2),percent('Spare allowance',5)],
      'Assumes continuous rows with one shared mid clamp per module joint on each rail and end clamps at both ends of every rail. Split disjoint rows and manufacturer-specific layouts separately.',
      ([n,m,r,w])=>[row('End clamps to order',ceil(waste(2*n*r,w)),'clamps',true),row('Mid clamps to order',m===1?0:ceil(waste(n*r*(m-1),w)),'clamps',true)])
  };
  function calculate(id,values){
    if(!Object.hasOwn(models,id))throw Error('Unknown calculator.');
    const item=models[id];
    if(!Array.isArray(values)||values.length!==item.fields.length)throw Error('Complete the inputs.');
    item.fields.forEach(([label,,,type],i)=>{
      const value=values[i];
      const allowsZero=type==='nonnegative'||type==='percent';
      if(!Number.isFinite(value)||value<0||(!allowsZero&&value===0)||
         ((type==='efficiency'||type==='percent')&&value>100)||(type==='count'&&!Number.isSafeInteger(value))){
        throw Error('Check '+label.toLowerCase()+'. '+(type==='count'?'Enter a positive whole number.':'Enter a valid measurement.'));
      }
    });
    const result=item.solve(values);
    if(result.some(({quantity})=>!Number.isFinite(quantity)||quantity<0||quantity>1e12))throw Error('A result is outside the supported range.');
    return result;
  }
  function boq(payload){
    return calculate(payload.id,payload.values).filter(row=>row.transfer&&row.quantity>=.0005).map(({name,quantity,unit})=>({
      group:3,description:name,dimensions:{measured:quantity,unit}
    }));
  }
  return {models,calculate,boq};
})();
if(typeof module!=='undefined')module.exports=services;
