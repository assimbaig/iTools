// Metric estimates use customer-supplied deductions, rates and product coverage.
const finishes = (() => {
  const field = (name,unit,value,type='positive')=>[name,unit,value,type];
  const m=(n,v)=>field(n,'m',v);
  const mm=(n,v)=>field(n,'mm',v);
  const area=(n,v)=>field(n,'m²',v);
  const allow=(n,v,u='%')=>field(n,u,v,'optional');
  const count=(n,v)=>field(n,'qty',v,'integer');
  const line=(name,quantity,unit,transfer=true)=>({name,quantity,unit,transfer});
  const model=(name,category,fields,rule,solve,sketch='')=>({name,category,fields,rule,solve,sketch});
  const masonry=(name,fields,rule,solve,sketch='wall')=>model(name,'Masonry and render',fields,rule,solve,sketch);
  const finish=(name,fields,rule,solve,sketch='')=>model(name,'Finishes and interiors',fields,rule,solve,sketch);
  const gross=(n,w)=>n*(1+w/100);
  function net(n,d){
    if(d>=n)throw Error('Deductions must be smaller than the gross measurement.');
    return n-d;
  }
  // Treat values just below a floating-point boundary as the exact whole number.
  const ceilQty=value=>Math.max(1,Math.ceil(value-Number.EPSILON*Math.max(1,value)*4));
  const models={
    'room-finishes':finish('Room finishes takeoff',[m('Room length',5),m('Room width',4),m('Wall height',2.8),allow('Door and window face area',4,'m²'),allow('Door openings along skirting',1,'m'),allow('Floor order allowance',10)],
      'Area for a rectangular room. Deduct openings from wall finishes and subtract door widths separately from the skirting run. Apply the allowance to flooring only.',
      ([l,w,h,o,d,a])=>[line('Flooring order area',gross(l*w,a),'m²'),line('Ceiling finish area',l*w,'m²'),line('Net wall finish area',net(2*(l+w)*h,o),'m²'),line('Net skirting run',net(2*(l+w),d),'m')],'room'),
    'masonry-block-order':masonry('Concrete block order',[m('Wall length',8),m('Wall height',3),allow('Opening area',3,'m²'),mm('Nominal unit length including joint',400),mm('Nominal unit height including joint',200),allow('Block waste',5)],
      'Divide net wall area by the nominal face area including joints. Apply waste and round up for ordering. Use the companion grout, mortar or adhesive calculator when needed.',
      ([l,h,o,a,b,w])=>{const wall=net(l*h,o);return [line('Net wall area',wall,'m²',false),line('Concrete blocks to order',ceilQty(gross(wall,w)/(a*b/1e6)),'blocks')];}),
    'double-leaf-wall':masonry('Double-leaf wall quantity',[area('Net first leaf area',24),area('Net second leaf area',22),mm('First leaf thickness',100),mm('Second leaf thickness',140)],
      'Measure each leaf independently using its net wall area × thickness. Exclude cavity volume.',
      ([a,b,t,u])=>[line('First leaf masonry',a*t/1000,'m³'),line('Second leaf masonry',b*u/1000,'m³')],''),
    'block-cell-grout':masonry('Block cell grout',[count('Cells to fill',28),field('Grout per cell per metre','L/m',5),m('Grouted height',2.8),allow('Grout allowance',8)],
      'Multiply filled cells by the supplier’s litres per cell per metre and the filled height. Apply an allowance before converting litres to cubic metres.',
      ([n,v,h,w])=>[line('Grout order volume',gross(n*v*h/1000,w),'m³')],''),
    'masonry-mortar-volume':masonry('Masonry mortar volume',[area('Net wall area',25),mm('Wall thickness',100),count('Units incorporated',300),field('Gross external volume per unit','L',7.5),allow('Mortar allowance',10)],
      'Subtract the gross external volume occupied by incorporated masonry units from the wall envelope. Use quantities placed in the wall. Deducting the external volume keeps empty block cores outside the mortar estimate.',
      ([a,t,n,u,w])=>[line('Wet mortar order volume',gross(net(a*t/1000,n*u/1000),w),'m³')],''),
    'thin-bed-adhesive':masonry('Thin-bed block adhesive',[area('Net block wall area',42),field('Adhesive usage per wall area','kg/m²',3.1),field('Bag weight','kg',25),allow('Order allowance',8)],
      'Multiply net wall area by the product’s specific coverage rate for your block thickness. Apply allowance and round to full bags.',
      ([a,q,b,w])=>[line('Adhesive required',gross(a*q,w),'kg',false),line('Block adhesive bags',ceilQty(gross(a*q,w)/b),'bags')],''),
    'wall-ties-count':masonry('Wall ties quantity',[area('Net tied wall area',30),field('Specified main ties per square metre','ties/m²',2.5),allow('Scheduled additional ties',14,'qty'),allow('Order allowance',5)],
      'Add scheduled edge and opening ties to the net area quantity. Use the density and extra locations from approved drawings.',
      ([a,d,x,w])=>{if(!Number.isSafeInteger(x))throw Error('Additional ties must be a whole number.');return [line('Wall ties to order',ceilQty(gross(a*d+x,w)),'ties')];},''),
    'gable-masonry':masonry('Gable masonry area',[m('Gable base',8),m('Rise above base',2.1),allow('Opening area',1,'m²'),mm('Wall thickness',150)],
      'Measure a triangular gable above its base line. Subtract openings from half the base × rise and multiply by wall thickness.',
      ([b,h,d,t])=>{const a=net(b*h/2,d);return [line('Net gable area',a,'m²',false),line('Gable masonry volume',a*t/1000,'m³')];},'gable'),
    'render-material':masonry('Render mortar order',[area('Rendered face area',65),mm('Total coat thickness',15),allow('Work allowance',12)],
      'Multiply net face area by the total thickness of all render coats. Apply the order allowance to wet volume.',
      ([a,t,w])=>[line('Wet render mortar',gross(a*t/1000,w),'m³')],''),
    'pointing-mortar':masonry('Repointing mortar',[m('Scheduled joint run',220),mm('Average joint width',10),mm('Filled joint depth',18),allow('Mortar allowance',15)],
      'Joint run × average width × filled depth, plus allowance. Measure only joints scheduled for repointing.',
      ([l,b,d,w])=>[line('Repointing mortar',gross(l*b*d/1e6,w),'m³')],''),
    'floor-screed-order':finish('Screed volume and bags',[area('Net screed area',50),mm('Mean installed thickness',45),allow('Order allowance',7),field('Mixed yield per bag','L',13)],
      'Calculate placed volume using the mean installed thickness. Apply the allowance and divide by the stated mixed yield per bag.',
      ([a,t,w,y])=>[line('Allowanced mixed volume',gross(a*t/1000,w),'m³',false),line('Screed bags',ceilQty(gross(a*t,w)/y),'bags')]),
    'self-leveling-compound':finish('Self-leveling compound',[area('Covered area',36),mm('Mean application depth',7),field('Consumption per mm','kg/m²/mm',1.65),field('Bag mass','kg',20),allow('Order allowance',5)],
      'Area × average depth × stated mass per square metre per millimetre. Round the allowanced mass to complete bags.',
      ([a,t,c,b,w])=>[line('Compound required',gross(a*t*c,w),'kg',false),line('Compound bags',ceilQty(gross(a*t*c,w)/b),'bags')]),
    'tile-adhesive-bags':finish('Tile adhesive bags',[area('Tiled area',58),field('Adhesive consumption','kg/m²',4.5),field('Bag mass','kg',20),allow('Order allowance',10)],
      'Use consumption for the specified notch and coverage on your substrate. Include applicable back-buttering in the consumption figure.',
      ([a,r,b,w])=>[line('Tile adhesive required',gross(a*r,w),'kg',false),line('Tile adhesive bags',ceilQty(gross(a*r,w)/b),'bags')]),
    'tile-grout-estimate':finish('Tile grout estimate',[area('Tiled area',28),mm('Tile face length',600),mm('Tile face width',300),mm('Joint width',3),mm('Filled depth',8),field('Mixed grout density','kg/L',1.7),field('Pack mass','kg',5),allow('Order allowance',10)],
      'Estimate the repeating joint fraction by subtracting tile face area from the full tile-and-joint module. Use filled depth and the manufacturer’s mixed-density estimate to convert joint volume into mass.',
      ([a,l,b,j,d,r,p,w])=>{const mass=gross(a*(1-l*b/((l+j)*(b+j)))*d*r,w);return [line('Grout mass required',mass,'kg',false),line('Grout packs',ceilQty(mass/p),'packs')];},'tiles'),
    'tile-trim-stock':finish('Tile trim stock lengths',[m('Net trim run',17),m('One stock length',2.5),allow('Cutting allowance',8)],
      'Apply the cutting allowance to the run, then round up to complete stock lengths. Check cuts by segment when offcuts cannot be reused.',
      ([l,s,w])=>[line('Trim lengths to order',ceilQty(gross(l,w)/s),'lengths')]),
    'paint-pack-planner':finish('Paint pack planner',[area('Net surface area',82),field('Product spread rate','m²/L',10),count('Coats',2),field('Chosen pack size','L',5),allow('Order allowance',8)],
      'Apply product coverage per coat to the net surface. Add allowance and round to full containers of the selected size.',
      ([a,r,n,p,w])=>[line('Allowanced paint volume',gross(a*n/r,w),'L',false),line('Paint packs',ceilQty(gross(a*n/r,w)/p),'packs')]),
    'primer-coverage-packs':finish('Primer coverage packs',[area('Net substrate area',120),field('Specified primer application','mL/m²',130),field('Container size','L',5),count('Primer coats',1),allow('Loss allowance',5)],
      'Use the recommended dose as applied. Multiply by area and coat count, apply losses and round to full containers.',
      ([a,r,c,n,w])=>[line('Primer needed',gross(a*r*n/1000,w),'L',false),line('Primer containers',ceilQty(gross(a*r*n/1000,w)/c),'packs')]),
    'wallpaper-roll-count':finish('Wallpaper rolls from drops',[m('Total wall run',14),m('Required drop including trim',2.65),m('Roll width',.53),m('Usable roll length',10),allow('Straight pattern repeat',.32,'m')],
      'Round the drop up to a full straight repeat where specified. Compute drops per roll and round rolls up. The wall run is measured as continuous lengths and assumes reusable drops.',
      ([l,h,w,r,p])=>{const drop=p>0?ceilQty(h/p)*p:h;const per=Math.floor(r/drop+1e-12);if(per<1)throw Error('A full drop must fit on the roll.');const n=ceilQty(l/w);return [line('Full drops needed',n,'drops',false),line('Wallpaper rolls',ceilQty(n/per),'rolls')];},''),
    'skirting-stock-lengths':finish('Skirting stock lengths',[m('Total perimeter',32),allow('Door openings',4.5,'m'),m('Stock length',2.4),allow('Cutting allowance',10)],
      'Subtract door openings, apply cutting allowance and round up to whole stock lengths. Confirm cuts against individual wall lengths.',
      ([l,d,s,w])=>[line('Net skirting',net(l,d),'m',false),line('Skirting stock lengths',ceilQty(gross(net(l,d),w)/s),'lengths')]),
    'drywall-sheet-order':finish('Drywall sheet order',[area('Net board face area',52),m('Sheet length',2.4),m('Sheet width',1.2),count('Face layers',2),allow('Offcut allowance',12)],
      'Area × layers ÷ sheet area with offcuts allowed for. Enter the combined area of the faces being boarded.',
      ([a,l,b,n,w])=>[line('Board area before offcuts',a*n,'m²',false),line('Drywall sheets',ceilQty(gross(a*n,w)/(l*b)),'sheets')]),
    'ceiling-panel-order':finish('Ceiling panel order',[area('Net ceiling area',32),mm('Panel length',600),mm('Panel width',600),allow('Perimeter and offcut allowance',10)],
      'Divide the net area by panel area, apply offcut allowance and round up. Use a reflected ceiling plan to check service openings and border cuts.',
      ([a,l,b,w])=>[line('Ceiling panels',ceilQty(gross(a,w)/(l*b/1e6)),'panels')],'tiles'),
    'partition-stud-count':finish('Partition studs and tracks',[m('Straight wall run',10.5),mm('Maximum stud spacing',600),allow('Additional scheduled studs',4,'qty'),allow('Track allowance',5)],
      'Count regular spaces and include both end studs. Add scheduled jamb, junction and backing studs. Tracks cover the top and bottom of the same wall run.',
      ([l,s,a,w])=>{if(!Number.isSafeInteger(a))throw Error('Additional studs must be a whole number.');return [line('Partition studs',ceilQty(l*1000/s)+1+a,'studs'),line('Track order length',gross(2*l,w),'m')];},'studs'),
    'waterproofing-membrane-rolls':finish('Waterproofing membrane rolls',[area('Area including upturns',36),field('Effective coverage per roll','m²',8.6),allow('Cutting allowance',10)],
      'Use usable coverage after specified overlaps. Include upturns and detailing patches in the measured area or in the allowance.',
      ([a,c,w])=>[line('Membrane rolls',ceilQty(gross(a,w)/c),'rolls')]),
    'joint-sealant-cartridges':finish('Joint sealant cartridges',[m('Joint run',42),mm('Sealant width',12),mm('Effective filled depth',8),field('Product volume per cartridge','mL',300),allow('Loss allowance',12)],
      'For an equivalent rectangular fill, each metre × width in mm × depth in mm gives millilitres. Apply losses and round up to full cartridges.',
      ([l,b,d,c,w])=>[line('Sealant required',gross(l*b*d,w),'mL',false),line('Sealant cartridges',ceilQty(gross(l*b*d,w)/c),'packs')]),
    'cabinet-panel-takeoff':finish('Cabinet panel takeoff',[mm('Outside cabinet width',800),mm('Cabinet height',720),mm('Panel depth',560),mm('Side panel thickness',18),allow('Internal shelves',2,'qty'),count('Identical cabinets',3),allow('Panel area allowance',15)],
      'Measure two full sides and panels cut between them for the top, bottom and shelves. Exclude backs and doors. Add allowance to panel area for purchasing estimates.',
      ([w,h,d,t,s,n,a])=>{if(w<=2*t||!Number.isSafeInteger(s))throw Error('Check internal width and enter a whole shelf count.');const p=n*(2*h*d+(2+s)*(w-2*t)*d)/1e6;return [line('Net cut panel area',p,'m²',false),line('Cabinet panel order area',gross(p,a),'m²')];},'cabinet')
  };
  function calculate(id,values){
    if(!Object.hasOwn(models,id))throw Error('Unknown calculator.');
    const item=models[id];
    if(!Array.isArray(values)||values.length!==item.fields.length)throw Error('Complete the measurements.');
    item.fields.forEach(([label,,,type],i)=>{
      const value=values[i];
      if(!Number.isFinite(value)||value<0||(type!=='optional'&&value===0)||(type==='integer'&&!Number.isSafeInteger(value))){
        throw Error('Check '+label.toLowerCase()+'. '+(type==='integer'?'Enter a positive whole number.':'Enter a valid measurement.'));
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
if(typeof module!=='undefined')module.exports=finishes;
