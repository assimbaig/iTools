const rawTakeoff = {};
const catalog = [];
let category;
const group = name => { category = name; };
const fail = message => { throw new Error(message); };
const positive = value => value > 0 ? value : fail('Enter a value greater than zero.');
const nonnegative = value => value >= 0 ? value : fail('Enter a value of zero or greater.');
const integer = value => Number.isSafeInteger(value) ? value : fail('Enter a whole number within the supported range.');
const divide = (a,b) => b === 0 ? fail('The denominator must be nonzero.') : a/b;
const number = value => Number.isFinite(value)
  ? new Intl.NumberFormat(undefined,{maximumSignificantDigits:10}).format(value)
  : fail('The result is outside the supported numeric range.');
const result = (value,unit) => number(value) + ' ' + unit;
function tool(name, fields, calculate, help = '') {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
  catalog.push({category,name,slug,fields,calculate,help});
}
function numeric(name, labels, calculate, help) {
  tool(name, labels.split('|').map(label=>[label,'number']), calculate, help);
}
function textTool(name, calculate, help) {
  tool(name,[['Text','textarea']],calculate,help);
}
function stats(text) {
  const values = text.trim().split(/[\s,;]+/).map(Number);
  if (!text.trim() || values.some(value=>!Number.isFinite(value))) fail('Enter valid numbers separated by commas or spaces.');
  return values;
}
const sum = values => values.reduce((total,value)=>total+value,0);
const listTool = (name,fn) => textTool(name, text=>fn(stats(text)), 'Separate numbers with commas or spaces.');

group('Everyday math');
numeric('Percentage calculator','Percentage (%)|Number',(p,x)=>p/100*x);
numeric('Percentage change','Original value|New value',(a,b)=>result((b-a)/positive(a)*100,'%'));
numeric('Fraction to percentage','Numerator|Denominator',(a,b)=>result(divide(a,b)*100,'%'));
numeric('Ratio simplifier','First whole number|Second whole number',(a,b)=>{
  integer(a); positive(integer(b));
  let x=Math.abs(a), y=b;
  while(y) [x,y]=[y,x%y];
  return [a/x,b/x].join(' : ');
});
numeric('Rule of three','Known quantity|Known total|New quantity',(a,b,c)=>divide(b,a)*c);
numeric('Square root','Number',a=>Math.sqrt(nonnegative(a)));
numeric('Cube root','Number',Math.cbrt);
numeric('Power calculator','Base|Exponent',Math.pow);
numeric('Remainder calculator','Dividend|Divisor',(a,b)=>{divide(a,b); return integer(a)%integer(b);});
numeric('Decimal rounding','Number|Decimal places',(a,b)=>{
  integer(b); if(b<0||b>12) fail('Use 0 to 12 decimal places.');
  return a.toFixed(b);
});

group('Unit converters');
function converter(name, factors) {
  const units = Object.keys(factors);
  tool(name,[['Value','number'],['From',units],['To',units]],(v,a,b)=>result(v*(factors[a]/factors[b]),b));
}
converter('Length converter',{m:1,cm:.01,mm:.001,km:1000,ft:.3048,in:.0254,yd:.9144,mi:1609.344});
converter('Area converter',{'m²':1,'ft²':.09290304,'yd²':.83612736,hectare:10000,acre:4046.8564224});
converter('Volume converter',{'m³':1,L:.001,mL:.000001,'ft³':.028316846592,'US gal':.003785411784});
converter('Mass converter',{kg:1,g:.001,mg:.000001,tonne:1000,lb:.45359237,oz:.028349523125});
converter('Speed converter',{'m/s':1,'km/h':1/3.6,mph:.44704,knot:1852/3600});
converter('Duration converter',{second:1,minute:60,hour:3600,day:86400,week:604800});
converter('Data size converter',{B:1,kB:1000,MB:1e6,GB:1e9,KiB:1024,MiB:2**20,GiB:2**30});
converter('Angle converter',{degrees:1,radians:180/Math.PI,turns:360,gradians:.9});
converter('Energy converter',{J:1,kJ:1000,Wh:3600,kWh:3600000,kcal:4184});
tool('Temperature converter',[['Temperature','number'],['From',['°C','°F','K']],['To',['°C','°F','K']]],(v,a,b)=>{
  const c = a==='°F'?(v-32)*5/9:a==='K'?v-273.15:v;
  if(c < -273.15 - 1e-10) fail('Temperature must be at or above absolute zero.');
  return result(b==='°F'?c*9/5+32:b==='K'?Math.max(0,c+273.15):c,b);
});

group('Text and writing');
const lines = text => text.split(/\r?\n/);
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined,{granularity:'word'})
  : null;
const words = text => segmenter
  ? Array.from(segmenter.segment(text)).filter(part=>part.isWordLike).length
  : (text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu) || []).length;
textTool('Word counter',text=>words(text)+' words · '+[...text].length+' characters');
textTool('Character counter',text=>[...text].length+' characters including spaces · '+[...text.replace(/\s/gu,'')].length+' excluding whitespace');
textTool('Uppercase text',text=>text.toUpperCase());
textTool('Lowercase text',text=>text.toLowerCase());
textTool('Remove blank lines',text=>lines(text).filter(line=>line.trim()).join('\n'));
textTool('Remove duplicate lines',text=>[...new Set(lines(text))].join('\n'));
textTool('Sort lines alphabetically',text=>lines(text).sort((a,b)=>a.localeCompare(b)).join('\n'));
textTool('Reverse line order',text=>lines(text).reverse().join('\n'));
textTool('Normalize whitespace',text=>text.trim().replace(/\s+/gu,' '));
tool('Reading time',[['Text','textarea'],['Words per minute','number','200']],(text,rate)=>result(Math.ceil(words(text)/positive(rate)),'min'));

group('Business');
numeric('Gross margin calculator','Selling price|Cost',(price,cost)=>result((positive(price)-nonnegative(cost))/price*100,'%'));
numeric('Markup percentage','Cost|Selling price',(cost,price)=>result((nonnegative(price)-positive(cost))/cost*100,'%'));
numeric('Price from target margin','Cost|Target margin (%)',(cost,margin)=>{
  if(margin>=100) fail('Target margin must be below 100%.');
  return nonnegative(cost)/(1-margin/100);
});
numeric('Price from markup','Cost|Markup (%)',(cost,markup)=>nonnegative(cost)*(1+nonnegative(markup)/100));
numeric('Discount calculator','Original price|Discount (%)',(price,discount)=>{
  if(discount>100) fail('Discount cannot exceed 100%.');
  const before=nonnegative(price), savings=before*nonnegative(discount)/100;
  return 'Final price '+number(before-savings)+' · Savings '+number(savings);
});
numeric('Add tax to price','Net price|Tax rate (%)',(price,tax)=>nonnegative(price)*(1+nonnegative(tax)/100),'Enter your own tax rate.');
numeric('Remove tax from price','Gross price|Tax rate (%)',(price,tax)=>nonnegative(price)/(1+nonnegative(tax)/100),'Enter your own tax rate.');
numeric('Break-even quantity','Fixed costs|Selling price per unit|Variable cost per unit',(f,p,v)=>result(Math.ceil(nonnegative(f)/positive(nonnegative(p)-nonnegative(v))),'units'));
numeric('Unit price comparison','Price A|Quantity A|Price B|Quantity B',(a,qa,b,qb)=>{
  const first=nonnegative(a)/positive(qa), second=nonnegative(b)/positive(qb);
  return 'A '+number(first)+' per unit · B '+number(second)+' per unit';
});
numeric('Bill splitter','Total amount|People',(total,people)=>result(nonnegative(total)/positive(integer(people)),'per person'));

group('Construction estimates');
numeric('Concrete volume calculator','Length (m)|Width (m)|Thickness (mm)',(l,w,t)=>result(positive(l)*positive(w)*positive(t)/1000,'m³'),'Rectangular volume before waste.');
numeric('Rebar weight calculator','Diameter (mm)|Length per bar (m)|Number of bars',(d,l,n)=>result(Math.PI/4*(positive(d)/1000)**2*7850*positive(l)*nonnegative(integer(n)),'kg'),'Theoretical mass using 7,850 kg/m³.');
rawTakeoff['Tile quantity']=(a,l,w,x)=>Math.ceil(nonnegative(a)*(1+nonnegative(x)/100)/(positive(l)*positive(w)/1e6));
numeric('Tile quantity','Floor area (m²)|Tile length (mm)|Tile width (mm)|Waste (%)',(...args)=>result(rawTakeoff['Tile quantity'](...args),'tiles'),'Area-based estimate. Check the layout and cuts separately.');
rawTakeoff['Paint coverage']=(a,c,n)=>nonnegative(a)/positive(c)*positive(integer(n));
numeric('Paint coverage','Net wall area (m²)|Coverage per litre (m²)|Coats',(...args)=>result(rawTakeoff['Paint coverage'](...args),'L'));
rawTakeoff['Brick wall quantity']=(a,l,h)=>Math.ceil(nonnegative(a)*1e6/(positive(l)*positive(h)));
numeric('Brick wall quantity','Net wall area (m²)|Nominal face length incl. joint (mm)|Nominal face height incl. joint (mm)',(...args)=>result(rawTakeoff['Brick wall quantity'](...args),'bricks'),'Estimate for one leaf. Add waste and check bond separately.');
numeric('Rectangular excavation','Length (m)|Width (m)|Depth (m)',(l,w,d)=>result(positive(l)*positive(w)*positive(d),'m³'),'Vertical-sided volume before bulking.');
numeric('Fill haul trips','Loose fill volume (m³)|Truck capacity (m³)',(v,c)=>result(Math.ceil(nonnegative(v)/positive(c)),'trips'),'Volume-based estimate. Confirm payload separately.');
numeric('Flooring carton quantity','Floor area (m²)|Coverage per carton (m²)|Waste (%)',(a,c,w)=>result(Math.ceil(nonnegative(a)*(1+nonnegative(w)/100)/positive(c)),'cartons'));
numeric('Sloped route length','Horizontal run (m)|Vertical rise (m)',(r,h)=>result(Math.hypot(nonnegative(r),h),'m'));
numeric('Slope grade','Horizontal run (m)|Vertical rise (m)',(r,h)=>result(h/positive(r)*100,'%'));

group('Geometry');
numeric('Rectangle area','Length|Width',(a,b)=>nonnegative(a)*nonnegative(b),'Result in square units.');
numeric('Rectangle perimeter','Length|Width',(a,b)=>2*(nonnegative(a)+nonnegative(b)));
numeric('Circle area','Radius',r=>Math.PI*nonnegative(r)**2,'Result in square units.');
numeric('Circle circumference','Radius',r=>2*Math.PI*nonnegative(r));
numeric('Triangle area','Base|Perpendicular height',(b,h)=>nonnegative(b)*nonnegative(h)/2,'Result in square units.');
numeric('Trapezoid area','Parallel side A|Parallel side B|Perpendicular height',(a,b,h)=>(nonnegative(a)+nonnegative(b))*nonnegative(h)/2,'Result in square units.');
numeric('Cylinder volume','Radius|Height',(r,h)=>Math.PI*nonnegative(r)**2*nonnegative(h),'Result in cubic units.');
numeric('Sphere volume','Radius',r=>4/3*Math.PI*nonnegative(r)**3,'Result in cubic units.');
numeric('Cone volume','Radius|Perpendicular height',(r,h)=>Math.PI*nonnegative(r)**2*nonnegative(h)/3,'Result in cubic units.');
numeric('Box diagonal','Length|Width|Height',(l,w,h)=>Math.hypot(nonnegative(l),nonnegative(w),nonnegative(h)));

group('Dates and time');
const day = 86400000;
const date = text => new Date(text+'T00:00:00Z');
const iso = value => Number.isFinite(+value) ? value.toISOString().split('T')[0] : fail('Date is outside the supported range.');
function dateTool(name, fields, fn, help) { tool(name,fields,fn,help); }
dateTool('Days between dates',[['Start','date'],['End','date']],(a,b)=>result((date(b)-date(a))/day,'days'));
dateTool('Add days to date',[['Start','date'],['Days','number']],(a,b)=>iso(new Date(+date(a)+integer(b)*day)));
dateTool('Subtract days from date',[['Start','date'],['Days','number']],(a,b)=>iso(new Date(+date(a)-integer(b)*day)));
dateTool('Day of week',[['Date','date']],a=>new Intl.DateTimeFormat(undefined,{weekday:'long',timeZone:'UTC'}).format(date(a)));
dateTool('Day of year',[['Date','date']],a=>(date(a)-date(a.split('-')[0]+'-01-01'))/day+1);
dateTool('Days until year end',[['Date','date']],a=>result((date(a.split('-')[0]+'-12-31')-date(a))/day,'days'));
dateTool('Unix timestamp from date',[['Date (UTC midnight)','date']],a=>(+date(a)/1000).toString());
numeric('Date from Unix timestamp','Unix seconds (UTC)',a=>iso(new Date(integer(a)*1000)));
numeric('Hours and minutes to minutes','Hours|Minutes',(h,m)=>result(nonnegative(integer(h))*60+nonnegative(integer(m)),'min'));
numeric('Minutes to hours and minutes','Total minutes',a=>{nonnegative(integer(a)); return Math.floor(a/60)+' h '+a%60+' min';});

group('Statistics');
listTool('Sum',sum);
listTool('Arithmetic mean',v=>sum(v)/v.length);
listTool('Median',v=>{
  v.sort((a,b)=>a-b); const middle=Math.floor(v.length/2);
  return v.length%2?v[middle]:v[middle-1]/2+v[middle]/2;
});
const min = values=>values.reduce((found,value)=>Math.min(found,value),Infinity);
const max = values=>values.reduce((found,value)=>Math.max(found,value),-Infinity);
listTool('Minimum',min);
listTool('Maximum',max);
listTool('Range',v=>max(v)-min(v));
function variance(values, sample = false) {
  if(sample&&values.length<2) fail('Enter at least two numbers.');
  const mean = sum(values)/values.length;
  return sum(values.map(value=>(value-mean)**2))/(values.length-Number(sample));
}
listTool('Population variance',v=>variance(v));
listTool('Population standard deviation',v=>Math.sqrt(variance(v)));
listTool('Sample standard deviation',v=>Math.sqrt(variance(v,true)));
listTool('Mode',values=>{
  const frequencies=new Map();
  values.forEach(value=>frequencies.set(value,(frequencies.get(value)||0)+1));
  const frequency=max([...frequencies.values()]);
  return frequency===1?'No repeated value':[...frequencies].filter(([,count])=>count===frequency).map(([value])=>value).join(', ');
});

group('Developer utilities');
textTool('JSON formatter',text=>JSON.stringify(JSON.parse(text),null,2));
textTool('JSON minifier',text=>JSON.stringify(JSON.parse(text)));
textTool('URL component encoder',encodeURIComponent);
textTool('URL component decoder',decodeURIComponent);
textTool('Base64 encoder',text=>btoa(Array.from(new TextEncoder().encode(text),byte=>String.fromCharCode(byte)).join('')));
textTool('Base64 decoder',text=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(text),ch=>ch.charCodeAt(0))));
textTool('Slug generator',text=>text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,''));
textTool('HTML text escaper',text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]));
textTool('Decimal to binary',text=>{if(!/^[+-]?\d+$/.test(text.trim())) fail('Enter a decimal whole number.'); return BigInt(text.trim()).toString(2);});
textTool('Binary to decimal',text=>{if(!/^[01]+$/.test(text.trim())) fail('Enter binary digits (0 and 1).'); return BigInt('0b'+text.trim()).toString();});

group('Color and design');
function rgb(value) {
  let h=value.trim().replace(/^#/,'');
  if(/^[\da-f]{3}$/i.test(h)) h=[...h].map(ch=>ch+ch).join('');
  if(!/^[\da-f]{6}$/i.test(h)) fail('Enter a 3- or 6-digit hex color.');
  return h.match(/../g).map(ch=>parseInt(ch,16));
}
const hex = values => '#'+values.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('').toUpperCase();
const channel = v => integer(v)>=0&&v<=255?v:fail('RGB channels must be whole numbers from 0 to 255.');
const percent = v => v>=0&&v<=100?v/100:fail('Enter a percentage from 0 to 100.');
const colorTool = (name,calculate) => tool(name,[['Hex color','text','#25634A']],calculate);
const mix = (a,b,p) => a.map((value,index)=>value+(b[index]-value)*p);
const luminance = color => sum(color.map((x,i)=>{
  const v=x/255;
  return (v<=.04045?v/12.92:((v+.055)/1.055)**2.4)*[.2126,.7152,.0722][i];
}));
colorTool('Hex to RGB',code=>'rgb('+rgb(code).join(', ')+')');
numeric('RGB to hex','Red|Green|Blue',(...values)=>hex(values.map(channel)));
colorTool('Invert hex color',code=>hex(rgb(code).map(value=>255-value)));
colorTool('Grayscale from hex',code=>{
  const [r,g,b]=rgb(code), y=.2126*r+.7152*g+.0722*b;
  return hex([y,y,y]);
});
tool('Color tint',[['Hex color','text','#25634A'],['White mix (%)','number','20']],(code,p)=>hex(mix(rgb(code),[255,255,255],percent(p))));
tool('Color shade',[['Hex color','text','#25634A'],['Black mix (%)','number','20']],(code,p)=>hex(mix(rgb(code),[0,0,0],percent(p))));
tool('Blend two colors',[['First hex color','text','#25634A'],['Second hex color','text','#FFFFFF'],['Second color mix (%)','number','50']],(a,b,p)=>hex(mix(rgb(a),rgb(b),percent(p))));
tool('Color contrast ratio',[['Foreground hex','text','#000000'],['Background hex','text','#FFFFFF']],(a,b)=>{
  const levels=[luminance(rgb(a)),luminance(rgb(b))];
  return number((max(levels)+.05)/(min(levels)+.05))+' : 1';
});
colorTool('Black or white text color',code=>{
  const l=luminance(rgb(code));
  return (l+.05)/.05 >= 1.05/(l+.05) ? '#000000' : '#FFFFFF';
});
numeric('Scale dimensions proportionally','Original width|Original height|New width',(w,h,n)=>result(positive(h)*positive(n)/positive(w),'new height, in the same units'));
