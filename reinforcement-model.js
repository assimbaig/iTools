const reinforcement = (() => {
  const positive = (label, unit, value) => [label, unit, value, 'positive'];
  const optional = (label, unit, value) => [label, unit, value, 'optional'];
  const count = (label, value) => [label, 'qty', value, 'count'];
  const metres = (label, value) => positive(label,'m',value);
  const mm = (label, value) => positive(label,'mm',value);
  const dia = (value=16) => mm('Bar diameter',value);
  const pct = (label, value) => optional(label,'%',value);
  const line = (name, quantity, unit='m³', transfer=true) => ({name,quantity,unit,transfer});
  const kg = (diameter, length) => Math.PI*(diameter/2000)**2*7850*length;
  const arc = (radius, degrees) => radius/1000*degrees*Math.PI/180;
  const model = (name, fields, sketch, rule, solve) => ({name, fields, sketch, rule, solve});
  const bar = (name, fields, sketch, rule, length) => model(name, fields, sketch, rule, values => {
    const [diameter, bars]=values;
    const cut=length(...values.slice(2));
    return [line('Developed length per bar',cut,'m',false),line(name+' steel',kg(diameter,cut*bars),'kg')];
  });
  const order = (name, quantity, waste) => [line('Net '+name,quantity,'m³',false),line(name+' order quantity',quantity*(1+waste/100))];
  function assert(test,message){if(!test)throw Error(message);}
  const models={
    'rebar-weight-per-metre':model('Rebar mass per metre',[dia()], 'straight','Steel density 7,850 kg/m³ × π × (diameter in metres ÷ 2)².',([d])=>[line('Theoretical mass',kg(d,1),'kg/m',false)]),
    'rebar-stock-length':model('Rebar stock bars',[metres('Stock length',12),metres('Identical cut length',2.6),count('Pieces required',30),dia()], 'stock',
      'Divide stock length by cut length and round down to get pieces per bar. Round stock bars up. Zero kerf. Remnants are counted across the entire order.',
      ([stock,cut,n,d])=>{
        const per=Math.floor(stock/cut+1e-12);
        assert(per>0,'Cut length must fit in a stock bar.');
        const bars=Math.ceil(n/per),left=Math.max(0,bars*stock-n*cut);
        return [line('Stock bars',bars,'bars'),line('Total unused length',left,'m',false),line('Stock mass',kg(d,bars*stock),'kg',false)];
      }),
    'rebar-mesh-grid':model('Rebar mesh grid',[metres('Clear grid length',4),metres('Clear grid width',3),mm('Maximum spacing across width',200),mm('Maximum spacing across length',200),dia(12)],'mesh',
      'Place end bars at both grid edges. Use ceil(clear width ÷ spacing) + 1 for bars along the length, and repeat across the length. Clear grid dimensions are measured at bar centrelines.',
      ([l,w,a,b,d])=>{
        const x=Math.ceil(w*1000/a-1e-12)+1,y=Math.ceil(l*1000/b-1e-12)+1;
        return [line('Bars along length',x,'bars',false),line('Bars along width',y,'bars',false),line('Rebar mesh steel',kg(d,x*l+y*w),'kg')];
      }),
    'rebar-lap-allowance':model('Rebar lap allowance',[dia(20),count('Lap joints',24),mm('Specified overlap per joint',800)],'laps',
      'Extra steel = overlap per joint × number of joints. Enter the lap length specified by your drawings or bar schedule.',
      ([d,n,l])=>[line('Extra developed length',n*l/1000,'m',false),line('Lap allowance steel',kg(d,n*l/1000),'kg')]),
    'link-spacing-count':model('Links along a beam',[metres('Clear run between end link centrelines',5.2),mm('Maximum spacing',180),count('Identical runs',3)],'link',
      'Count spaces by rounding up the clear run divided by maximum spacing, then include a link at both ends. For separate spacing zones, avoid double counting shared end links.',
      ([l,s,n])=>[line('Links required',(Math.ceil(l*1000/s-1e-12)+1)*n,'links')]),
    'l-bar-cut-length':bar('L-bar cut length',[dia(),count('Bars',16),metres('Straight tangent length A',1.2),metres('Straight tangent length B',.35),mm('Centreline bend radius',40)],'L',
      'Add the two straight tangent lengths and one 90° centreline arc. Do not include the bend in either straight leg.',(a,b,r)=>a+b+arc(r,90)),
    'u-bar-cut-length':bar('U-bar cut length',[dia(),count('Bars',12),metres('Straight base',.9),metres('Straight leg',.5),mm('Centreline bend radius',40)],'U',
      'Base + two straight legs + two 90° centreline arcs. Dimensions stop at the start of each bend.',(base,leg,r)=>base+2*leg+2*arc(r,90)),
    'z-bar-cut-length':bar('Z-bar cut length',[dia(12),count('Bars',10),metres('Straight end A',.55),metres('Straight diagonal',.6),metres('Straight end B',.45),mm('Centreline bend radius',35),positive('Angle change at each bend','°',45)],'Z',
      'Add the three straight tangent lengths and two equal arcs using the indicated change of direction.',
      (a,s,b,r,angle)=>{assert(angle<180,'Use an angle change below 180°.');return a+s+b+2*arc(r,angle);}),
    'rectangular-link-cut-length':bar('Rectangular link cut length',[dia(10),count('Links',28),metres('Centreline width',.3),metres('Centreline height',.45),mm('Centreline corner radius',25),optional('Additional developed end length','mm',160)],'link',
      'Rounded centreline perimeter plus the total developed end allowance entered for closure or hooks. Use the adjustment specified on your bar detail.',
      (w,h,r,extra)=>{assert(2*r<1000*Math.min(w,h),'Corner radius must fit within the link.');return 2*(w+h)-8*r/1000+4*arc(r,90)+extra/1000;}),
    'circular-link-cut-length':bar('Circular link cut length',[dia(10),count('Links',24),mm('Centreline loop diameter',500),optional('Additional developed end length','mm',150)],'ring',
      'Centreline circumference plus the total extra developed end length specified for closure.',(d,extra)=>Math.PI*d/1000+extra/1000),
    'spiral-rebar-length':bar('Spiral rebar length',[dia(12),count('Spirals',4),mm('Centreline coil diameter',450),mm('Axial pitch per turn',100),positive('Number of turns','turns',18)],'spiral',
      'Develop one helical turn from the circumference and pitch using Pythagoras. Multiply by turns. Enter any terminal hoop or tail as a separate bar.',
      (d,p,n)=>Math.hypot(Math.PI*d/1000,p/1000)*n),
    'rebar-bend-arc':model('Rebar bend arc',[mm('Centreline bend radius',40),positive('Bend angle','°',135)],'arc',
      'Centreline arc length = radius × bend angle in radians.',
      ([r,a])=>{assert(a<=360,'Use a bend angle of 360° or less.');return [line('Developed bend arc',arc(r,a)*1000,'mm',false)];}),
    'rebar-delivery-bundle':model('Rebar delivery bundles',[dia(20),metres('Stock length',12),count('Required bars',115),count('Bars per full bundle',20)],'mesh',
      'Round up the required bar count to full bundles. The mass is based on the bars supplied, including extras.',
      ([d,l,n,p])=>{const bundles=Math.ceil(n/p);return [line('Full bundles required',bundles,'bundles'),line('Bars supplied',bundles*p,'bars',false),line('Shipment steel mass',kg(d,l*bundles*p),'kg',false)];}),
    'circular-column-concrete':model('Circular column concrete',[mm('Column diameter',450),metres('Pour height',3.2),count('Identical columns',6),pct('Order allowance',5)],'cylinder',
      'Use circular plan area × pour height × count. Enter the clear pour height between measurement limits.',([d,h,n,w])=>order('concrete',Math.PI*(d/2000)**2*h*n,w)),
    'hollow-core-concrete':model('Hollow rectangular concrete',[metres('Outside width',1.5),metres('Outside depth',1.2),metres('Inside width',1.1),metres('Inside depth',.8),metres('Length',6)],'void',
      'Subtract the rectangular void area from the outer area and multiply by length. The void runs through the entire length.',
      ([w,h,a,b,l])=>{assert(a<w&&b<h,'The void must fit inside the section.');return [line('Net concrete',(w*h-a*b)*l)];}),
    'tapered-member-concrete':model('Tapered rectangular member',[metres('Start width',.4),metres('Start depth',.3),metres('End width',.7),metres('End depth',.6),metres('Member length',5)],'taper',
      'Both dimensions vary linearly along the member. Use length × (start area + 4 × midpoint area + end area) ÷ 6.',
      ([a,b,c,d,l])=>[line('Tapered concrete',l*(a*b+(a+c)*(b+d)+c*d)/6)]),
    'concrete-stair-flight':model('Concrete stair flight',[metres('Clear stair width',1.2),metres('Going per step',.28),metres('Riser per step',.17),count('Equal step modules',12),metres('Waist thickness perpendicular to slope',.15)],'stairs',
      'For a regular inclined waist, multiply its sloping length by width and thickness. Add one triangular tread wedge per step module. Measure landings separately.',
      ([w,g,r,n,t])=>[line('Inclined waist concrete',w*Math.hypot(g,r)*n*t),line('Step wedge concrete',w*g*r*n/2)]),
    'concrete-curb-run':model('Trapezoidal curb concrete',[mm('Base width',300),mm('Top width',160),mm('Curb height',250),metres('Net run',45),pct('Order allowance',5)],'curb',
      'Average top and bottom widths × height × run, using consistent units.',([a,b,h,l,w])=>order('concrete',(a+b)*h*l/2e6,w)),
    'concrete-truck-loads':model('Ready-mix truck loads',[positive('Concrete to order','m³',27),positive('Usable capacity per truck','m³',8)],'loads',
      'Round truckloads up from order quantity ÷ capacity. The final truck carries the remaining volume.',
      ([q,c])=>{const n=Math.ceil(q/c-1e-12)||1;return [line('Truck deliveries',n,'trips'),line('Last truck volume',q-(n-1)*c,'m³',false)];}),
    'bagged-concrete-yield':model('Bagged concrete yield',[positive('Concrete required','m³',.5),positive('Product yield per bag','L',12.5),pct('Order allowance',10)],'loads',
      'Convert cubic metres to litres and divide by the yield stated on the bag, then round up. Use the manufacturer’s mixed yield.',
      ([v,y,w])=>[line('Bags to order',Math.ceil(1000*v*(1+w/100)/y-1e-12)||1,'bags')]),
    'concrete-cement-bags':model('Cement bags from mix rate',[positive('Concrete volume','m³',12),positive('Specified cement per cubic metre','kg/m³',320),positive('Cement bag mass','kg',50)],'loads',
      'Volume × specified dosage ÷ bag mass, rounded up. Use dosage from the approved mix submittal.',
      ([v,d,b])=>[line('Cement mass required',v*d,'kg',false),line('Cement bags to order',Math.ceil(v*d/b-1e-12)||1,'bags')]),
    'concrete-mix-quantities':model('Concrete from approved mix quantities',[positive('Concrete volume','m³',10),positive('Cement dosage','kg/m³',330),positive('Sand dosage','kg/m³',680),positive('Coarse aggregate dosage','kg/m³',1080),positive('Specified mixing water','L/m³',175)],'loads',
      'Scale each component from the approved per-cubic-metre dosage. Apply moisture and batching corrections separately.',
      ([v,c,s,a,w])=>[line('Cement',v*c,'kg'),line('Sand',v*s,'kg'),line('Coarse aggregate',v*a,'kg'),line('Mixing water',v*w,'L')]),
    'concrete-pour-duration':model('Concrete pour duration',[positive('Pour quantity','m³',42),positive('Effective placement rate','m³/h',14),optional('Planned setup and breaks','h',.75)],'loads',
      'Volume divided by effective placement rate plus scheduled downtime. Use the achievable average rate for your pour.',
      ([v,p,s])=>[line('Placement time',v/p,'h',false),line('Scheduled duration',v/p+s,'h')]),
    'concrete-sampling-plan':model('Concrete sample count',[positive('Pour quantity','m³',92),positive('Maximum volume per sampling set','m³',25),count('Specimens per set',3),count('Minimum sets for this pour',2)],'loads',
      'Round up pour quantity ÷ specified maximum volume per set. Apply the project minimum and multiply by specimens per set.',
      ([v,q,n,m])=>{const sets=Math.max(m,Math.ceil(v/q-1e-12));return [line('Sampling sets',sets,'sets'),line('Specimens per pour',sets*n,'specimens',false)];})
  };
  const shapes=['Straight','L','U','Z','Link','Circular','Spiral','Other'];
  const maxBbsRows=100;
  function validateResult(lines){
    assert(lines.every(({quantity})=>Number.isFinite(quantity)&&quantity>=0&&quantity<=1e12),'Result outside the supported range.');
    return lines;
  }
  function calculate(id,values){
    assert(Object.hasOwn(models,id),'Unknown calculator.');
    const item=models[id];
    assert(Array.isArray(values)&&values.length===item.fields.length,'Complete all measurements.');
    item.fields.forEach(([label,,,type],i)=>{
      const value=values[i];
      assert(Number.isFinite(value)&&value>=0&&(type==='optional'||value>0)&&(type!=='count'||Number.isSafeInteger(value)),
        'Check '+label.toLowerCase()+'. '+(type==='count'?'Use a positive whole number.':'Enter a valid measurement.'));
    });
    return validateResult(item.solve(values));
  }
  function schedule(rows){
    assert(Array.isArray(rows)&&rows.length>0&&rows.length<=maxBbsRows,'Enter between 1 and 100 bar marks.');
    const used=new Set();
    const result=rows.map(({mark,shape,diameter,cut,bars},i)=>{
      const label='Row '+(i+1);
      assert(typeof mark==='string'&&/^[A-Za-z0-9][A-Za-z0-9 ._/-]{0,29}$/.test(mark),label+' needs a valid bar mark.');
      assert(!used.has(mark.toUpperCase()),'Bar marks must be unique.');
      used.add(mark.toUpperCase());
      assert(shapes.includes(shape)&&[diameter,cut].every(value=>Number.isFinite(value)&&value>0)&&Number.isSafeInteger(bars)&&bars>0,
        label+' needs a shape, positive diameter, developed length and whole count.');
      const quantity=kg(diameter,cut*bars);
      assert(Number.isFinite(quantity)&&quantity>=.0005&&quantity<=1e12,label+' is outside the supported mass range.');
      return {mark,shape,diameter,cut,bars,quantity};
    });
    return result;
  }
  function boq(payload){
    if(payload.id==='bar-bending-schedule') return schedule(payload.rows).map(({mark,shape,diameter,cut,bars})=>({
      group:2,description:mark+' · '+shape,dimensions:{diameter,length:cut,count:bars}
    }));
    return calculate(payload.id,payload.values).filter(row=>row.transfer&&row.quantity>=.0005).map(({name,quantity,unit})=>({
      group:3,description:name,dimensions:{measured:quantity,unit}
    }));
  }
  return {models,shapes,maxBbsRows,calculate,schedule,boq};
})();
if(typeof module!=='undefined')module.exports=reinforcement;
