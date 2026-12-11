/* Metric quantity models. Each measurement is priced in the BOQ after transfer. */
const foundationModels = (() => {
  const length = (label, value) => [label, 'm', value, 'positive'];
  const zero = (label, value, unit = 'm') => [label, unit, value, 'nonnegative'];
  const count = (label, value) => [label, 'qty', value, 'integer'];
  const area = (label, value) => [label, 'm²', value, 'nonnegative'];
  const volume = (name, quantity) => [name, quantity, 'm³'];
  const surface = (name, quantity) => [name, quantity, 'm²'];
  const model = (name, fields, shape, rule, calculate) => ({name, fields, shape, rule, calculate});
  const rectangular = (name, fields, shape, rule, item, extra) => model(name, fields, shape, rule,
    ([l,w,h,n]) => [volume(item, l*w*h*n), ...(extra ? [surface('Vertical side formwork',2*(l+w)*h*n)] : [])]);

  return {
    'combined-footing': rectangular('Combined footing', [length('Common base length',5),length('Common base width',2),length('Thickness',0.5),count('Identical bases',2)], 'block',
      'Length × width × thickness × count. Measure a rectangular base serving multiple columns. Exclude pedestals and any haunches.', 'Combined footing concrete', true),
    'strip-footing': rectangular('Strip footing', [length('Net strip run',18),length('Width',0.7),length('Thickness',0.25),count('Identical runs',2)], 'block',
      'Net run × width × thickness × count. Measure clear lengths at junctions so intersecting strips are counted once.', 'Strip footing concrete', false),
    'raft-foundation': model('Raft foundation', [length('Length',12),length('Width',8),length('Thickness',0.35),area('Full-depth openings',4)], 'block',
      '(Length × width − opening area) × thickness. Gross plan dimensions apply to the regular slab. Measure drops, ribs and thickened edges separately.',
      ([l,w,h,o]) => {
        if (o>=l*w) throw Error('Opening area must be smaller than total plan area.');
        return [volume('Raft concrete',(l*w-o)*h)];
      }),
    'stepped-footing': model('Stepped footing', [length('Lower length',3),length('Lower width',2.4),length('Lower thickness',0.3),length('Upper length',2),length('Upper width',1.5),length('Upper thickness',0.25),count('Identical footings',2)], 'step',
      'Sum the volume of two stacked rectangular tiers, then multiply by count. Each thickness covers only its own tier. The diagram shows centered tiers.',
      ([l,w,h,a,b,c,n]) => {
        if (a>l||b>w) throw Error('The upper tier must fit within the lower footprint.');
        return [volume('Lower tier concrete',l*w*h*n),volume('Upper tier concrete',a*b*c*n)];
      }),
    'circular-footing': model('Circular footing', [length('Diameter',2.4),length('Thickness',0.45),count('Identical footings',3)], 'cylinder',
      'Circular area π × (diameter ÷ 2)² × thickness × count. Side formwork uses circumference × thickness × count.',
      ([d,h,n]) => [volume('Circular footing concrete',Math.PI*(d/2)**2*h*n),surface('Circular side formwork',Math.PI*d*h*n)]),
    'pile-concrete': model('Pile concrete', [length('Nominal pile diameter',0.6),length('Measured pile length',12),count('Identical piles',8),zero('Overbreak and waste',5,'%')], 'cylinder',
      'Circular area × measured length × count gives the theoretical volume. Apply your allowance separately to estimate the order quantity.',
      ([d,l,n,a]) => {
        const net=Math.PI*(d/2)**2*l*n;
        return [volume('Pile concrete including allowance',net*(1+a/100))];
      }),
    'pile-cap': rectangular('Pile cap', [length('Overall length',2.8),length('Overall width',2.4),length('Depth',0.75),count('Identical caps',3)], 'block',
      'Length × width × depth × count. This is a gross rectangular-cap estimate. Check measurement rules for embedded pile heads before making deductions.', 'Pile cap concrete', true),
    'sloped-excavation': model('Sloped pit excavation', [length('Bottom length',4),length('Bottom width',3),length('Vertical depth',2),zero('Horizontal per 1 vertical',0.5,'H:V'),count('Identical pits',1)], 'pit',
      'Top dimensions widen by twice the horizontal run on each axis. Use depth × (bottom area + 4 × mid-depth area + top area) ÷ 6. Enter the slopes from your excavation plan.',
      ([l,w,d,s,n]) => [volume('Sloped pit excavation',d*(l*w+4*(l+d*s)*(w+d*s)+(l+2*d*s)*(w+2*d*s))/6*n)]),
    'sloped-trench': model('Trench excavation with side slopes', [length('Trench run',20),length('Bottom width',0.8),length('Vertical depth',1.6),zero('Left horizontal per 1 vertical',0.5,'H:V'),zero('Right horizontal per 1 vertical',0.75,'H:V')], 'trench',
      'Cross-section area = depth × average of top and bottom widths. Multiply by the run length. Ends are vertical and dimensions are uniform along the run.',
      ([l,w,d,a,b]) => [volume('Sloped trench excavation',l*d*(w+d*(a+b)/2))]),
    'soil-replacement': model('Soil replacement', [length('Length',10),length('Width',6),length('Removal depth',1),length('Compacted replacement depth',0.8),zero('Loose supply allowance',18,'%')], 'layers',
      'Plan area × removal depth gives in-place removal. Plan area × replacement depth × (1 + allowance ÷ 100) gives loose supply. Haul bulking for the removed soil is separate.',
      ([l,w,d,h,a]) => {
        if (h>d) throw Error('Replacement depth must fit within removal depth.');
        return [volume('In-place soil removal',l*w*d),volume('Loose replacement material',l*w*h*(1+a/100))];
      }),
    'engineering-fill': model('Engineering fill', [length('Length',15),length('Width',8),length('Total compacted thickness',0.9),length('Maximum compacted lift',0.25),zero('Loose supply allowance',20,'%')], 'lift',
      'Plan area × compacted thickness gives placed volume. Apply the supply allowance for loose volume. Lift count rounds up from thickness ÷ maximum compacted lift.',
      ([l,w,h,t,a]) => [volume('Loose fill supply',l*w*h*(1+a/100)),volume('Compacted fill placement',l*w*h),['Compacted lifts',Math.ceil(h/t),'lifts']]),
    'excavation-bulking': model('Excavation bulking and shrinkage', [length('In-place volume',120).map((v,i)=>i===1?'m³':v),zero('Excavated bulking',25,'%'),zero('Shrinkage from in-place to compacted',12,'%')], 'bars',
      'Loose haul = in-place volume × (1 + bulking ÷ 100). Compacted yield = in-place volume × (1 − shrinkage ÷ 100). These quantities describe the same material at different states.',
      ([v,b,s]) => {
        if (s>=100) throw Error('Shrinkage must be below 100%.');
        return [volume('Loose haul',v*(1+b/100)),volume('Compacted yield',v*(1-s/100))];
      }),
    'lean-blinding': rectangular('Lean concrete and blinding', [length('Covered length',4),length('Covered width',3),length('Thickness',0.075),count('Identical pads',4)], 'block',
      'Length × width × thickness × count. Include any specified plan overhang in the entered dimensions.', 'Blinding concrete', false),
    'cut-fill-balance': model('Cut-and-fill balance', [length('Section spacing',30),area('Start cut area',12),area('End cut area',8),area('Start fill area',10),area('End fill area',9),zero('Cut shrinkage after compaction',10,'%')], 'balance',
      'Calculate cut and fill separately using average end areas. Apply shrinkage to in-place cut to find compacted yield. Balance assumes all cut is suitable for reuse.',
      ([l,a,b,c,d,s]) => {
        if (s>=100) throw Error('Shrinkage must be below 100%.');
        const cut=l*(a+b)/2,fill=l*(c+d)/2,balance=cut*(1-s/100)-fill;
        return [volume('In-place cut',cut),volume('Compacted fill needed',fill),volume(balance>=0?'Compacted surplus':'Compacted borrow required',Math.abs(balance))];
      })
  };
})();

function foundationTakeoff(id, values) {
  if (!Object.hasOwn(foundationModels,id)) throw Error('Unknown calculator.');
  const model=foundationModels[id];
  if (!Array.isArray(values)||values.length!==model.fields.length) throw Error('Complete the dimensions.');
  values.forEach((value,i)=>{
    const [label,,,type]=model.fields[i];
    if (!Number.isFinite(value)||value<0||(type!=='nonnegative'&&value===0)||(type==='integer'&&!Number.isSafeInteger(value))) {
      throw Error('Check '+label.toLowerCase()+'. '+(type==='integer'?'Use a positive whole number.':'Enter a valid measurement.'));
    }
  });
  const lines=model.calculate(values);
  if (lines.some(([,quantity])=>!Number.isFinite(quantity)||quantity<0||quantity>1e12||(quantity>0&&quantity<0.0005))) {
    throw Error('A result is outside the supported display range.');
  }
  return lines;
}

function foundationBOQ(id, values) {
  let lines=foundationTakeoff(id,values);
  // State comparisons and calculated surplus are informational values.
  if (id==='excavation-bulking') lines=lines.slice(0,1);
  if (id==='cut-fill-balance') lines=lines.slice(0,2);
  return lines.filter(([,q,unit])=>q>0&&unit!=='lifts').map(([description,measured,unit])=>({group:3,description,dimensions:{measured,unit}}));
}
if(typeof module!=='undefined')module.exports={foundationModels,foundationTakeoff,foundationBOQ};
