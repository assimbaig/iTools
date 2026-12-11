// Factors express each unit in the family's base unit. SI prefix definitions
// follow NIST SP 330; customary length, mass and volume use US definitions.
const si = symbol => [
  [symbol,1],['m'+symbol,1e-3],['k'+symbol,1e3],['M'+symbol,1e6],
  ['µ'+symbol,1e-6],['n'+symbol,1e-9],['p'+symbol,1e-12],
  ['G'+symbol,1e9],['T'+symbol,1e12],['c'+symbol,1e-2]
];
const unitsOfLength = [['m',1],['ft',.3048],['in',.0254],['km',1000],['mm',.001],['cm',.01],['µm',1e-6],['yd',.9144],['mi',1609.344],['nmi',1852]];
const conversionFamilies = [
  ['Length',unitsOfLength],
  ['Area',[...unitsOfLength.slice(0,7).map(([u,f])=>[u+'²',f**2]),['acre',4046.8564224],['ha',10000],['yd²',.9144**2]]],
  ['Volume',[['L',1],['m³',1000],['US gal',3.785411784],['ft³',.3048**3*1000],['mL',.001],['µL',1e-6],['cL',.01],['dL',.1],['US liquid qt',3.785411784/4],['US liquid pt',3.785411784/8]]],
  ['Mass',[['kg',1],['g',.001],['lb',.45359237],['t',1000],['mg',1e-6],['µg',1e-9],['ng',1e-12],['oz',.45359237/16],['US short ton',.45359237*2000],['Imperial long ton',.45359237*2240]]],
  ['Time',[['s',1],['min',60],['h',3600],['day',86400],['week',604800],['ms',.001],['µs',1e-6],['ns',1e-9],['ps',1e-12],['fortnight',1209600]]],
  ['Digital storage',[['B',1],['kB',1000],['MB',1e6],['GB',1e9],['bit',.125],['TB',1e12],['PB',1e15],['KiB',2**10],['MiB',2**20],['GiB',2**30]]],
  ['Speed',[['m/s',1],['km/h',1/3.6],['mph',1609.344/3600],['kn',1852/3600],['cm/s',.01],['mm/s',.001],['m/min',1/60],['ft/s',.3048],['ft/min',.3048/60],['in/s',.0254]]],
  ['Frequency',si('Hz')],
  ['Force',si('N')],
  ['Pressure',[['Pa',1],['kPa',1e3],['MPa',1e6],['bar',1e5],['hPa',100],['mbar',100],['µPa',1e-6],['GPa',1e9],['atm',101325],['psi',.45359237*9.80665/.0254**2]]],
  ['Energy',[['J',1],['Wh',3600],['kWh',3600000],['kJ',1e3],['mJ',1e-3],['µJ',1e-6],['MJ',1e6],['GJ',1e9],['MWh',3.6e9],['kcal (thermochemical)',4184]]],
  ['Power',si('W')],
  ['Electric current',si('A')],
  ['Voltage',si('V')],
  ['Resistance',si('Ω')],
  ['Capacitance',si('F')],
  ['Inductance',si('H')],
  ['Electric charge',[...si('C').slice(0,8),['Ah',3600],['mAh',3.6]]],
  ['Torque',si('N·m')],
  ['Flow rate',[['L/s',1],['L/min',1/60],['m³/h',1000/3600],['US gal/min',3.785411784/60],['m³/s',1000],['m³/min',1000/60],['mL/s',.001],['mL/min',.001/60],['ft³/s',.3048**3*1000],['ft³/min',.3048**3*1000/60]]]
];

const expandedCalculators = [];
let parentCategory;
let subcategory;
function section(parent, child) {
  parentCategory = parent;
  subcategory = child;
}
function addCalculator(name, labels, calculate, help, details = {}) {
  const slug = details.slug || name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
  const entry = {category:parentCategory,subcategory,name,slug,fields:labels.split('|').map(label=>[label,'number']),calculate,help,...details};
  catalog.push(entry);
  expandedCalculators.push(entry);
}
for (const [family,units] of conversionFamilies) {
  section('Unit converters',family);
  for (const [i,primary] of units.slice(0,4).entries()) {
    for (const [j,secondary] of units.slice(4).entries()) {
      for (const [direction,[from,to]] of [[primary,secondary],[secondary,primary]].entries()) {
        addCalculator(from[0]+' to '+to[0]+' converter','Value ('+from[0]+')',
          value=>result(value*(from[1]/to[1]),to[0]),
          'Multiply by '+number(from[1]/to[1])+' to convert '+from[0]+' to '+to[0]+'.',
          {slug:family.toLowerCase().replaceAll(' ','-')+'-convert-'+i+'-'+j+'-'+direction,conversion:{from,to}});
      }
    }
  }
}

const formulaChecks = [];
function formula(name, labels, calculate, sample, expected, help = '') {
  addCalculator(name,labels,calculate,help);
  formulaChecks.push({tool:expandedCalculators[expandedCalculators.length-1],sample,expected});
}

section('Everyday math','Algebra');
formula('Linear equation solver','a in ax + b = 0|b',(a,b)=>divide(-b,a),[2,-8],4);
formula('Arithmetic sequence term','First term|Common difference|Term number',(a,d,n)=>a+(positive(integer(n))-1)*d,[2,3,5],14);
formula('Arithmetic sequence sum','First term|Last term|Number of terms',(a,b,n)=>(a/2+b/2)*positive(integer(n)),[1,10,10],55);
formula('Geometric sequence term','First term|Common ratio|Term number',(a,r,n)=>a*r**(positive(integer(n))-1),[2,3,4],54);
formula('Logarithm calculator','Value|Base',(v,b)=>divide(Math.log(positive(v)),Math.log(positive(b))),[1000,10],3);

section('Geometry','Plane shapes');
formula('Ellipse area','Semi-major axis|Semi-minor axis',(a,b)=>Math.PI*positive(a)*positive(b),[4,2],8*Math.PI);
formula('Annulus area','Outer radius|Inner radius',(a,b)=>{
  if (nonnegative(a)<nonnegative(b)) fail('Outer radius must be at least the inner radius.');
  return Math.PI*(a-b)*(a+b);
},[5,3],16*Math.PI);
formula('Circular sector area','Radius|Central angle (degrees)',(r,a)=>Math.PI*nonnegative(r)**2*nonnegative(a)/360,[2,90],Math.PI);
formula('Circular arc length','Radius|Central angle (degrees)',(r,a)=>Math.PI*nonnegative(r)*nonnegative(a)/180,[2,90],Math.PI);
formula('Regular polygon perimeter','Side count|Side length',(n,l)=>{ if(integer(n)<3) fail('Enter at least three sides.'); return n*positive(l); },[6,2],12);

section('Construction estimates','Material quantities');
formula('Wall surface area','Wall length (m)|Wall height (m)|Openings (m²)',(l,h,o)=>nonnegative(positive(l)*positive(h)-nonnegative(o)),[5,3,2],13,'Result in square metres.');
formula('Rectangular formwork area','Length (m)|Width (m)|Depth (m)',(l,w,d)=>2*(positive(l)+positive(w))*positive(d),[5,2,.5],7,'Four vertical faces only. Result in square metres.');
formula('Rectangular sump capacity','Internal length (m)|Internal width (m)|Water depth (m)',(l,w,d)=>positive(l)*positive(w)*nonnegative(d)*1000,[2,3,1],6000,'Result in litres.');
formula('Linear material with waste','Base length|Waste (%)',(l,p)=>nonnegative(l)*(1+nonnegative(p)/100),[80,10],88);
formula('Panel area estimate','Panel width (m)|Panel height (m)|Number of panels',(w,h,n)=>positive(w)*positive(h)*nonnegative(integer(n)),[2,3,4],24,'Result in square metres.');

section('Business','Pricing and work');
formula('Revenue from units sold','Units sold|Unit selling price',(q,p)=>nonnegative(integer(q))*nonnegative(p),[20,15],300);
formula('Gross profit amount','Revenue|Direct cost',(r,c)=>nonnegative(r)-nonnegative(c),[250,170],80);
formula('Weighted average unit cost','First quantity|First unit cost|Second quantity|Second unit cost',(a,b,c,d)=>(nonnegative(a)*nonnegative(b)+nonnegative(c)*nonnegative(d))/positive(a+c),[10,2,30,4],3.5);
formula('Hourly labour cost','Hours per person|People|Hourly rate',(h,p,r)=>nonnegative(h)*nonnegative(integer(p))*nonnegative(r),[8,3,20],480);
formula('Production output estimate','Units per hour|Operating hours',(r,h)=>nonnegative(r)*nonnegative(h),[20,8],160);

section('Statistics','Summary measures');
formula('Weighted mean of two values','First value|First weight|Second value|Second weight',(a,b,c,d)=>(a*nonnegative(b)+c*nonnegative(d))/positive(b+d),[10,1,20,3],17.5);
formula('Z score','Individual value|Mean|Standard deviation',(x,m,s)=>(x-m)/positive(s),[72,60,6],2);
formula('Coefficient of variation','Standard deviation|Positive mean',(s,m)=>nonnegative(s)/positive(m)*100,[5,20],25,'Result as a percentage.');
formula('Standard error of the mean','Sample standard deviation|Sample size',(s,n)=>nonnegative(s)/Math.sqrt(positive(integer(n))),[10,25],2);
formula('Midrange','Minimum|Maximum',(a,b)=>a<=b?a/2+b/2:fail('Maximum must be at least the minimum.'),[2,10],6);

section('Dates and time','Duration planning');
formula('Minutes per task','Total minutes|Number of tasks',(t,n)=>nonnegative(t)/positive(integer(n)),[180,12],15);
formula('Work duration from shifts','Number of shifts|Hours per shift',(n,h)=>nonnegative(integer(n))*nonnegative(h),[5,8],40);
formula('Elapsed time from split','Hours|Minutes|Seconds',(h,m,s)=>nonnegative(integer(h))*3600+nonnegative(integer(m))*60+nonnegative(s),[1,2,3],3723,'Result in seconds.');
formula('Estimated task completion','Task count|Minutes per task|Workers',(q,t,w)=>nonnegative(integer(q))*nonnegative(t)/positive(integer(w)),[20,6,4],30,'Ideal minutes with evenly shared work.');
formula('Playback watch time','Original minutes|Playback multiplier',(m,s)=>nonnegative(m)/positive(s),[90,1.5],60);

section('Computing','Data and displays');
formula('Theoretical transfer time','File size (MB)|Transfer speed (Mbps)',(s,r)=>nonnegative(s)*8/positive(r),[100,20],40,'Result in seconds using decimal units. Excludes protocol overhead.');
formula('Data usage from bitrate','Bitrate (Mbps)|Duration (minutes)',(b,m)=>nonnegative(b)*nonnegative(m)*60/8,[8,10],600,'Result in decimal megabytes.');
formula('Pixel density','Horizontal pixels|Vertical pixels|Diagonal (in)',(w,h,d)=>Math.hypot(positive(integer(w)),positive(integer(h)))/positive(d),[300,400,5],100,'Result in pixels per inch.');
formula('Uncompressed image size','Pixel width|Pixel height|Bits per pixel',(w,h,b)=>positive(integer(w))*positive(integer(h))*positive(integer(b))/8,[10,20,24],600,'Raw pixel data in bytes before headers or row padding.');
formula('Uncompressed audio size','Sample rate (Hz)|Bits per sample|Channels|Seconds',(r,b,c,s)=>positive(integer(r))*positive(integer(b))*positive(integer(c))*nonnegative(s)/8,[1000,16,2,10],40000,'Raw audio data in bytes.');

section('Travel and movement','Trip estimates');
formula('Travel duration','Distance (km)|Average speed (km/h)',(d,s)=>nonnegative(d)/positive(s),[150,75],2,'Result in hours.');
formula('Average travel speed','Distance (km)|Elapsed hours',(d,h)=>nonnegative(d)/positive(h),[120,2],60,'Result in kilometres per hour.');
formula('Fuel required for trip','Distance (km)|Consumption (L/100 km)',(d,c)=>nonnegative(d)*nonnegative(c)/100,[250,8],20,'Result in litres.');
formula('Fuel economy from distance and volume','Distance (km)|Fuel used (L)',(d,l)=>nonnegative(d)/positive(l),[240,20],12,'Result in kilometres per litre.');
formula('Walking or running pace','Elapsed minutes|Distance (km)',(t,d)=>nonnegative(t)/positive(d),[35,5],7,'Result in minutes per kilometre.');

section('Education','Grades and study planning');
formula('Grade percentage','Points earned|Points available',(a,b)=>nonnegative(a)/positive(b)*100,[42,50],84,'Result as a percentage.');
formula('Weighted course grade','First score (%)|First weight|Second score (%)|Second weight',(a,b,c,d)=>(percent(a)*nonnegative(b)+percent(c)*nonnegative(d))/positive(b+d)*100,[80,30,90,70],87,'Result as a percentage.');
formula('Study sessions required','Subject hours|Minutes per session',(h,m)=>Math.ceil(nonnegative(h)*60/positive(m)),[9,45],12);
formula('Writing pace','Words written|Minutes taken',(w,m)=>nonnegative(integer(w))/positive(m),[750,30],25,'Result in words per minute.');
formula('Pages per day','Pages remaining|Days available',(p,d)=>Math.ceil(nonnegative(integer(p))/positive(integer(d))),[85,10],9);

section('Home and cooking','Recipes and household');
formula('Scale recipe ingredient','Ingredient amount|Original servings|Target servings',(a,b,c)=>nonnegative(a)*positive(c)/positive(b),[180,4,6],270);
formula('Baker’s percentage','Ingredient mass|Flour mass',(a,b)=>nonnegative(a)/positive(b)*100,[350,500],70,'Use the same mass unit for both values.');
formula('Food portions from batch','Total batch mass|Mass per portion',(a,b)=>Math.floor(nonnegative(a)/positive(b)),[1200,150],8);
formula('Rectangular planter soil','Length (cm)|Width (cm)|Fill depth (cm)',(l,w,d)=>positive(l)*positive(w)*nonnegative(d)/1000,[50,20,15],15,'Result in litres.');
formula('Wall picture spacing','Available width|Picture count|Picture width',(w,n,p)=>nonnegative(positive(w)-positive(integer(n))*positive(p))/(n+1),[100,3,20],10,'Even gaps with matching margins at both ends.');

section('Shopping and household budget','Costs and comparisons');
formula('Unit cost per kilogram','Item price|Item weight (g)',(p,g)=>nonnegative(p)*1000/positive(g),[3,250],12);
formula('Bundle cost per item','Bundle price|Item count',(p,n)=>nonnegative(p)/positive(integer(n)),[24,6],4);
formula('Tip and bill total','Bill amount|Tip (%)',(b,t)=>nonnegative(b)*(1+nonnegative(t)/100),[40,15],46);
formula('Monthly to annual cost','Monthly amount',m=>nonnegative(m)*12,[15],180);
formula('Budget amount remaining','Budget amount|Amount spent',(b,s)=>nonnegative(b)-nonnegative(s),[500,350],150);

section('Sports and activity','Performance');
formula('Running finish time','Distance (km)|Pace (minutes/km)',(d,p)=>nonnegative(d)*positive(p),[10,5.5],55,'Result in minutes.');
formula('Speed from running pace','Pace (minutes/km)',p=>60/positive(p),[5],12,'Result in kilometres per hour.');
formula('Swimming pace per 100 m','Total seconds|Distance (m)',(t,d)=>nonnegative(t)*100/positive(d),[300,250],120);
formula('Sports win percentage','Wins|Games played',(w,g)=>{if(nonnegative(integer(w))>positive(integer(g))) fail('Wins cannot exceed games played.'); return w/g*100;},[6,8],75);
formula('Average lap time','Elapsed seconds|Lap count',(t,n)=>nonnegative(t)/positive(integer(n)),[360,8],45,'Result in seconds.');

section('Energy and utilities','Usage estimates');
formula('Appliance energy use','Power (W)|Operating hours',(w,h)=>nonnegative(w)*nonnegative(h)/1000,[1500,2],3,'Result in kWh.');
formula('Electricity usage cost','Consumption (kWh)|Rate per kWh',(q,r)=>nonnegative(q)*nonnegative(r),[12,.4],4.8,'Enter the rate from your bill. Fixed fees are excluded.');
formula('Device energy per month','Power (W)|Daily hours|Days',(w,h,d)=>{if(h>24) fail('Daily hours cannot exceed 24.'); return nonnegative(w)*nonnegative(h)*nonnegative(integer(d))/1000;},[100,5,30],15,'Result in kWh.');
formula('Water use from flow','Flow (L/min)|Minutes used',(f,t)=>nonnegative(f)*nonnegative(t),[9,8],72,'Result in litres.');
formula('Average daily utility use','Total consumption|Number of days',(u,d)=>nonnegative(u)/positive(integer(d)),[300,30],10);

section('Project management','Progress and planning');
formula('Task completion percentage','Completed tasks|Total tasks',(c,t)=>{if(nonnegative(integer(c))>positive(integer(t))) fail('Completed tasks cannot exceed total tasks.'); return c/t*100;},[18,24],75);
formula('Planned person-days','Team size|Working days',(s,d)=>nonnegative(integer(s))*nonnegative(d),[4,12],48);
formula('Budget variance amount','Planned cost|Actual cost',(p,a)=>nonnegative(p)-nonnegative(a),[800,925],-125);
formula('Schedule variance in days','Planned duration (days)|Actual duration (days)',(p,a)=>nonnegative(p)-nonnegative(a),[20,25],-5,'Positive means fewer days used than planned.');
formula('Required daily production rate','Work remaining|Working days remaining',(q,d)=>nonnegative(q)/positive(d),[250,10],25);

section('Forex and currency','Rates and trading math');
formula('Forex currency converter','Amount in source currency|Target currency units per 1 source unit',(amount,rate)=>nonnegative(amount)*positive(rate),[100,3.75],375,'Enter your exchange rate. The result is in the target currency.');
formula('Forex conversion after fee','Source amount|Target units per 1 source unit|Fee (%)',(amount,rate,fee)=>nonnegative(amount)*positive(rate)*(1-percent(fee)),[100,3.75,2],367.5,'Applies a percentage fee to the converted amount.');
formula('Forex pip movement','Opening rate|Closing rate|Pip size',(open,close,size)=>(positive(close)-positive(open))/positive(size),[1.1000,1.1050,.0001],50,'Enter the instrument’s pip size, often 0.0001 or 0.01 for JPY pairs.');

section('Construction estimates','Metre measurements');
formula('Running metre calculator','Number of equal pieces|Length per piece (m)',(count,length)=>nonnegative(integer(count))*positive(length),[20,2.5],50,'Total linear length in metres.');
formula('Square metre calculator','Length (m)|Width (m)',(length,width)=>positive(length)*positive(width),[5,4],20,'Rectangular area in square metres.');
formula('Cubic metre calculator','Length (m)|Width (m)|Depth (m)',(length,width,depth)=>positive(length)*positive(width)*positive(depth),[4,3,.5],6,'Rectangular volume in cubic metres.');

section('Engineering calculators','Civil engineering');
formula('Circular pipe cross-section','Internal diameter (mm)',d=>Math.PI*(positive(d)/2000)**2,[1000],Math.PI/4,'Internal area in m².');
formula('Trench backfill volume','Trench length (m)|Width (m)|Depth (m)|Occupied volume (m³)',(l,w,d,o)=>nonnegative(positive(l)*positive(w)*positive(d)-nonnegative(o)),[20,1,1.5,5],25,'Rectangular estimate in m³ before allowance and compaction.');
formula('Earthwork by average end area','Start area (m²)|End area (m²)|Section length (m)',(a,b,l)=>(nonnegative(a)/2+nonnegative(b)/2)*positive(l),[20,40,10],300,'Volume in m³ using the average end-area method.');
formula('Circular tank water volume','Internal diameter (m)|Water depth (m)',(d,h)=>Math.PI*(positive(d)/2)**2*nonnegative(h),[2,3],3*Math.PI,'Cylindrical volume in m³.');
formula('Road surfacing quantity','Road length (m)|Paved width (m)|Thickness (mm)|Bulk density (kg/m³)',(l,w,t,d)=>positive(l)*positive(w)*positive(t)*positive(d)/1e6,[100,5,50,2400],60,'Estimated mass in tonnes. Enter your project density.');

section('Engineering calculators','Electrical engineering');
formula('Ohm law voltage','Current (A)|Resistance (Ω)',(i,r)=>i*nonnegative(r),[2,12],24,'DC voltage in V.');
formula('Ohm law current','Voltage (V)|Resistance (Ω)',(v,r)=>v/positive(r),[24,12],2,'DC current in A.');
formula('DC electrical power','Voltage (V)|Current (A)',(v,i)=>v*i,[48,10],480,'Power in W.');
formula('Series resistor total','First resistance (Ω)|Second resistance (Ω)',(r,s)=>nonnegative(r)+nonnegative(s),[100,220],320,'Equivalent resistance in Ω.');
formula('Parallel resistor total','First resistance (Ω)|Second resistance (Ω)',(r,s)=>1/(1/positive(r)+1/positive(s)),[100,100],50,'Equivalent resistance in Ω.');
formula('RC time constant','Resistance (kΩ)|Capacitance (µF)',(r,c)=>positive(r)*positive(c)/1000,[10,100],1,'Time constant in seconds.');

section('Engineering calculators','Mechanical engineering');
formula('Shaft power from torque','Torque (N m)|Speed (RPM)',(t,n)=>t*n*2*Math.PI/60000,[100,1500],5*Math.PI,'Mechanical power in kW.');
formula('Gear output speed','Driver speed (RPM)|Driver teeth|Driven teeth',(n,a,b)=>n*positive(integer(a))/positive(integer(b)),[1200,20,60],400,'Output RPM for two meshing gears. Direction is omitted.');
formula('Linear speed from RPM','Diameter (m)|Speed (RPM)',(d,n)=>Math.PI*positive(d)*nonnegative(n)/60,[.5,120],Math.PI,'Tangential speed in m/s.');
formula('Spring force from displacement','Spring rate (N/mm)|Displacement (mm)',(k,x)=>positive(k)*x,[20,15],300,'Force in N for a linear spring.');
formula('Kinetic energy','Mass (kg)|Speed (m/s)',(m,v)=>nonnegative(m)*nonnegative(v)**2/2,[5,4],40,'Translational energy in joules.');

section('Engineering calculators','Fluid mechanics');
formula('Flow from pipe velocity','Internal diameter (mm)|Mean velocity (m/s)',(d,v)=>Math.PI*(positive(d)/2000)**2*nonnegative(v)*1000,[1000,2],500*Math.PI,'Volumetric flow in L/s.');
formula('Velocity from pipe flow','Flow (L/s)|Internal diameter (mm)',(q,d)=>nonnegative(q)/1000/(Math.PI*(positive(d)/2000)**2),[Math.PI*500,1000],2,'Mean velocity in m/s.');
formula('Hydrostatic gauge pressure','Fluid density (kg/m³)|Depth (m)',(d,h)=>positive(d)*9.80665*nonnegative(h)/1000,[1000,10],98.0665,'Static gauge pressure in kPa.');
formula('Reynolds number in a pipe','Density (kg/m³)|Mean speed (m/s)|Internal diameter (m)|Dynamic viscosity (Pa s)',(d,v,l,u)=>positive(d)*nonnegative(v)*positive(l)/positive(u),[1000,1,.1,.001],100000,'Dimensionless Reynolds number.');
formula('Tank residence time','Working volume (m³)|Throughput (m³/h)',(v,q)=>nonnegative(v)/positive(q),[50,10],5,'Nominal residence time in hours, assuming steady flow.');

section('Engineering calculators','Thermal and HVAC');
formula('Sensible heat energy','Mass (kg)|Specific heat (kJ/kg K)|Temperature change (K)',(m,c,t)=>nonnegative(m)*positive(c)*t,[2,4,10],80,'Sensible heat in kJ, with no phase change.');
formula('Thermal resistance of a layer','Thickness (mm)|Conductivity (W/m K)',(t,k)=>positive(t)/(1000*positive(k)),[100,.04],2.5,'Layer resistance in m² K/W.');
formula('Conductive heat transfer','Area (m²)|Thermal transmittance (W/m² K)|Temperature difference (K)',(a,u,t)=>positive(a)*positive(u)*t,[10,.5,20],100,'Steady conductive heat flow in W.');
formula('Air changes per hour','Airflow (m³/h)|Room volume (m³)',(q,v)=>nonnegative(q)/positive(v),[600,150],4,'Nominal air changes per hour.');
formula('Thermal linear expansion','Initial length (m)|Expansion coefficient (µm/m K)|Temperature change (K)',(l,k,t)=>positive(l)*k*t/1000,[10,12,30],3.6,'Change in length in mm.');

section('Engineering calculators','Surveying and materials');
formula('Plan coordinate distance','First easting (m)|First northing (m)|Second easting (m)|Second northing (m)',(a,b,c,d)=>Math.hypot(c-a,d-b),[0,0,3,4],5,'Horizontal distance for coordinates in the same projected grid.');
formula('Survey grid bearing','Start easting (m)|Start northing (m)|End easting (m)|End northing (m)',(a,b,c,d)=>{
  if(a===c&&b===d) fail('The points must be different.');
  return (Math.atan2(c-a,d-b)*180/Math.PI+360)%360;
},[0,0,3,0],90,'Degrees clockwise from grid north.');
formula('Map scale distance','Map length (cm)|Scale denominator',(l,s)=>nonnegative(l)*positive(s)/100,[4,2500],100,'Ground distance in metres.');
formula('Material bulk density','Mass (kg)|Volume (m³)',(m,v)=>nonnegative(m)/positive(v),[120,0.05],2400,'Bulk density in kg/m³.');
formula('Circular plate mass','Diameter (m)|Thickness (mm)|Density (kg/m³)',(d,t,p)=>Math.PI*(positive(d)/2)**2*positive(t)*positive(p)/1000,[2,10,7850],78.5*Math.PI,'Theoretical plate mass in kg.');

catalog.push({
  name:'Construction BOQ builder',
  slug:'construction-boq-builder',
  category:'Construction estimates',
  subcategory:'Bills of quantities',
  help:'Measure excavation, concrete and rebar, price each item, and export the estimate.',
  href:'./boq.html'
});

// Multi-item takeoffs use the same metric dimensions as the BOQ editor.
section('Construction estimates','Material quantities');
for (const [name,labels,calculate] of [
  ['Slab concrete','Length (m)|Width (m)|Thickness (mm)|Slabs',(l,w,t,n)=>positive(l)*positive(w)*positive(t)/1000*positive(integer(n))],
  ['Beam concrete','Length (m)|Width (mm)|Depth (mm)|Beams',(l,w,h,n)=>positive(l)*positive(w)*positive(h)/1e6*positive(integer(n))],
  ['Column concrete','Height (m)|Width (mm)|Depth (mm)|Columns',(l,w,h,n)=>positive(l)*positive(w)*positive(h)/1e6*positive(integer(n))]
]) addCalculator(name,labels,calculate,'Gross volume in m³ for identical rectangular members.');
catalog.push({name:'Footing estimate',slug:'footing-estimate',category:parentCategory,subcategory,
  href:'/tools/footing-estimate.html',fields:[],help:'Excavation, concrete and reinforcing steel in one BOQ.'});

catalog.push({name:'Isolated footing',slug:'isolated-footing',category:'Construction estimates',subcategory:'Material quantities',
  href:'/tools/isolated-footing.html',fields:[],help:'3D footing quantities, straight bars, excavation, formwork and costs.'});

// foundation catalog
catalog.push({"slug":"combined-footing","name":"Combined footing","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/combined-footing.html","fields":[]});
catalog.push({"slug":"strip-footing","name":"Strip footing","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/strip-footing.html","fields":[]});
catalog.push({"slug":"raft-foundation","name":"Raft foundation","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/raft-foundation.html","fields":[]});
catalog.push({"slug":"stepped-footing","name":"Stepped footing","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/stepped-footing.html","fields":[]});
catalog.push({"slug":"circular-footing","name":"Circular footing","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/circular-footing.html","fields":[]});
catalog.push({"slug":"pile-concrete","name":"Pile concrete","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/pile-concrete.html","fields":[]});
catalog.push({"slug":"pile-cap","name":"Pile cap","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/pile-cap.html","fields":[]});
catalog.push({"slug":"sloped-excavation","name":"Sloped pit excavation","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/sloped-excavation.html","fields":[]});
catalog.push({"slug":"sloped-trench","name":"Trench excavation with side slopes","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/sloped-trench.html","fields":[]});
catalog.push({"slug":"soil-replacement","name":"Soil replacement","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/soil-replacement.html","fields":[]});
catalog.push({"slug":"engineering-fill","name":"Engineering fill","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/engineering-fill.html","fields":[]});
catalog.push({"slug":"excavation-bulking","name":"Excavation bulking and shrinkage","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/excavation-bulking.html","fields":[]});
catalog.push({"slug":"lean-blinding","name":"Lean concrete and blinding","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/lean-blinding.html","fields":[]});
catalog.push({"slug":"cut-fill-balance","name":"Cut-and-fill balance","category":"Construction estimates","subcategory":"Foundation and earthwork","href":"/tools/cut-fill-balance.html","fields":[]});
// end foundation catalog
// reinforcement catalog
catalog.push({"slug":"bar-bending-schedule","name":"Bar bending schedule","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/bar-bending-schedule.html","fields":[]});
catalog.push({"slug":"rebar-weight-per-metre","name":"Rebar mass per metre","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/rebar-weight-per-metre.html","fields":[]});
catalog.push({"slug":"rebar-stock-length","name":"Rebar stock bars","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/rebar-stock-length.html","fields":[]});
catalog.push({"slug":"rebar-mesh-grid","name":"Rebar mesh grid","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/rebar-mesh-grid.html","fields":[]});
catalog.push({"slug":"rebar-lap-allowance","name":"Rebar lap allowance","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/rebar-lap-allowance.html","fields":[]});
catalog.push({"slug":"link-spacing-count","name":"Links along a beam","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/link-spacing-count.html","fields":[]});
catalog.push({"slug":"l-bar-cut-length","name":"L-bar cut length","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/l-bar-cut-length.html","fields":[]});
catalog.push({"slug":"u-bar-cut-length","name":"U-bar cut length","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/u-bar-cut-length.html","fields":[]});
catalog.push({"slug":"z-bar-cut-length","name":"Z-bar cut length","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/z-bar-cut-length.html","fields":[]});
catalog.push({"slug":"rectangular-link-cut-length","name":"Rectangular link cut length","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/rectangular-link-cut-length.html","fields":[]});
catalog.push({"slug":"circular-link-cut-length","name":"Circular link cut length","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/circular-link-cut-length.html","fields":[]});
catalog.push({"slug":"spiral-rebar-length","name":"Spiral rebar length","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/spiral-rebar-length.html","fields":[]});
catalog.push({"slug":"rebar-bend-arc","name":"Rebar bend arc","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/rebar-bend-arc.html","fields":[]});
catalog.push({"slug":"rebar-delivery-bundle","name":"Rebar delivery bundles","category":"Construction estimates","subcategory":"Reinforcement","href":"/tools/rebar-delivery-bundle.html","fields":[]});
catalog.push({"slug":"circular-column-concrete","name":"Circular column concrete","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/circular-column-concrete.html","fields":[]});
catalog.push({"slug":"hollow-core-concrete","name":"Hollow rectangular concrete","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/hollow-core-concrete.html","fields":[]});
catalog.push({"slug":"tapered-member-concrete","name":"Tapered rectangular member","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/tapered-member-concrete.html","fields":[]});
catalog.push({"slug":"concrete-stair-flight","name":"Concrete stair flight","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/concrete-stair-flight.html","fields":[]});
catalog.push({"slug":"concrete-curb-run","name":"Trapezoidal curb concrete","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/concrete-curb-run.html","fields":[]});
catalog.push({"slug":"concrete-truck-loads","name":"Ready-mix truck loads","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/concrete-truck-loads.html","fields":[]});
catalog.push({"slug":"bagged-concrete-yield","name":"Bagged concrete yield","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/bagged-concrete-yield.html","fields":[]});
catalog.push({"slug":"concrete-cement-bags","name":"Cement bags from mix rate","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/concrete-cement-bags.html","fields":[]});
catalog.push({"slug":"concrete-mix-quantities","name":"Concrete from approved mix quantities","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/concrete-mix-quantities.html","fields":[]});
catalog.push({"slug":"concrete-pour-duration","name":"Concrete pour duration","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/concrete-pour-duration.html","fields":[]});
catalog.push({"slug":"concrete-sampling-plan","name":"Concrete sample count","category":"Construction estimates","subcategory":"Concrete quantities","href":"/tools/concrete-sampling-plan.html","fields":[]});
// end reinforcement catalog
// finishes catalog
catalog.push({"slug":"room-finishes","name":"Room finishes takeoff","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/room-finishes.html","fields":[]});
catalog.push({"slug":"masonry-block-order","name":"Concrete block order","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/masonry-block-order.html","fields":[]});
catalog.push({"slug":"double-leaf-wall","name":"Double-leaf wall quantity","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/double-leaf-wall.html","fields":[]});
catalog.push({"slug":"block-cell-grout","name":"Block cell grout","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/block-cell-grout.html","fields":[]});
catalog.push({"slug":"masonry-mortar-volume","name":"Masonry mortar volume","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/masonry-mortar-volume.html","fields":[]});
catalog.push({"slug":"thin-bed-adhesive","name":"Thin-bed block adhesive","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/thin-bed-adhesive.html","fields":[]});
catalog.push({"slug":"wall-ties-count","name":"Wall ties quantity","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/wall-ties-count.html","fields":[]});
catalog.push({"slug":"gable-masonry","name":"Gable masonry area","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/gable-masonry.html","fields":[]});
catalog.push({"slug":"render-material","name":"Render mortar order","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/render-material.html","fields":[]});
catalog.push({"slug":"pointing-mortar","name":"Repointing mortar","category":"Construction estimates","subcategory":"Masonry and render","href":"/tools/pointing-mortar.html","fields":[]});
catalog.push({"slug":"floor-screed-order","name":"Screed volume and bags","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/floor-screed-order.html","fields":[]});
catalog.push({"slug":"self-leveling-compound","name":"Self-leveling compound","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/self-leveling-compound.html","fields":[]});
catalog.push({"slug":"tile-adhesive-bags","name":"Tile adhesive bags","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/tile-adhesive-bags.html","fields":[]});
catalog.push({"slug":"tile-grout-estimate","name":"Tile grout estimate","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/tile-grout-estimate.html","fields":[]});
catalog.push({"slug":"tile-trim-stock","name":"Tile trim stock lengths","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/tile-trim-stock.html","fields":[]});
catalog.push({"slug":"paint-pack-planner","name":"Paint pack planner","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/paint-pack-planner.html","fields":[]});
catalog.push({"slug":"primer-coverage-packs","name":"Primer coverage packs","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/primer-coverage-packs.html","fields":[]});
catalog.push({"slug":"wallpaper-roll-count","name":"Wallpaper rolls from drops","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/wallpaper-roll-count.html","fields":[]});
catalog.push({"slug":"skirting-stock-lengths","name":"Skirting stock lengths","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/skirting-stock-lengths.html","fields":[]});
catalog.push({"slug":"drywall-sheet-order","name":"Drywall sheet order","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/drywall-sheet-order.html","fields":[]});
catalog.push({"slug":"ceiling-panel-order","name":"Ceiling panel order","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/ceiling-panel-order.html","fields":[]});
catalog.push({"slug":"partition-stud-count","name":"Partition studs and tracks","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/partition-stud-count.html","fields":[]});
catalog.push({"slug":"waterproofing-membrane-rolls","name":"Waterproofing membrane rolls","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/waterproofing-membrane-rolls.html","fields":[]});
catalog.push({"slug":"joint-sealant-cartridges","name":"Joint sealant cartridges","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/joint-sealant-cartridges.html","fields":[]});
catalog.push({"slug":"cabinet-panel-takeoff","name":"Cabinet panel takeoff","category":"Construction estimates","subcategory":"Finishes and interiors","href":"/tools/cabinet-panel-takeoff.html","fields":[]});
// end finishes catalog
// roads catalog
catalog.push({"slug":"pavement-layer-takeoff","name":"Pavement layer takeoff","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/pavement-layer-takeoff.html","fields":[]});
catalog.push({"slug":"road-shoulder-wedge","name":"Road shoulder wedge","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/road-shoulder-wedge.html","fields":[]});
catalog.push({"slug":"road-spray-binder","name":"Road spray binder quantity","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/road-spray-binder.html","fields":[]});
catalog.push({"slug":"precast-curb-units","name":"Precast curb units","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/precast-curb-units.html","fields":[]});
catalog.push({"slug":"crossing-protection-slab","name":"Utility crossing protection slab","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/crossing-protection-slab.html","fields":[]});
catalog.push({"slug":"pipe-bedding-surround","name":"Pipe bedding and surround","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/pipe-bedding-surround.html","fields":[]});
catalog.push({"slug":"rectangular-manhole-concrete","name":"Rectangular manhole concrete","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/rectangular-manhole-concrete.html","fields":[]});
catalog.push({"slug":"culvert-barrel-units","name":"Precast culvert barrel units","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/culvert-barrel-units.html","fields":[]});
catalog.push({"slug":"road-marking-paint","name":"Road marking paint","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/road-marking-paint.html","fields":[]});
catalog.push({"slug":"guardrail-layout-quantity","name":"Guardrail rail and posts","category":"Construction estimates","subcategory":"Roads and infrastructure","href":"/tools/guardrail-layout-quantity.html","fields":[]});
// end roads catalog
// services catalog
catalog.push({"slug":"single-phase-current","name":"Single-phase load current","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/single-phase-current.html","fields":[]});
catalog.push({"slug":"three-phase-current","name":"Balanced three-phase load current","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/three-phase-current.html","fields":[]});
catalog.push({"slug":"dc-cable-drop","name":"DC two-wire voltage drop","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/dc-cable-drop.html","fields":[]});
catalog.push({"slug":"balanced-three-phase-demand","name":"Balanced three-phase demand estimate","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/balanced-three-phase-demand.html","fields":[]});
catalog.push({"slug":"motor-input-energy","name":"Motor input energy","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/motor-input-energy.html","fields":[]});
catalog.push({"slug":"battery-load-runtime","name":"Battery runtime from usable capacity","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/battery-load-runtime.html","fields":[]});
catalog.push({"slug":"electrical-cable-order","name":"Cable run order length","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/electrical-cable-order.html","fields":[]});
catalog.push({"slug":"tray-support-count","name":"Cable tray supports","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/tray-support-count.html","fields":[]});
catalog.push({"slug":"conduit-stock-lengths","name":"Conduit stock lengths","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/conduit-stock-lengths.html","fields":[]});
catalog.push({"slug":"lighting-fixture-quantity","name":"Lighting fixture quantity","category":"Construction estimates","subcategory":"Electrical estimating","href":"/tools/lighting-fixture-quantity.html","fields":[]});
catalog.push({"slug":"duct-air-velocity","name":"Rectangular duct air velocity","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/duct-air-velocity.html","fields":[]});
catalog.push({"slug":"rectangular-duct-wrap","name":"Rectangular duct insulation wrap","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/rectangular-duct-wrap.html","fields":[]});
catalog.push({"slug":"pipe-insulation-jacket","name":"Pipe insulation jacket","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/pipe-insulation-jacket.html","fields":[]});
catalog.push({"slug":"full-pipe-water-volume","name":"Full pipe water volume","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/full-pipe-water-volume.html","fields":[]});
catalog.push({"slug":"pump-input-energy","name":"Pump input energy","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/pump-input-energy.html","fields":[]});
catalog.push({"slug":"water-heating-runtime","name":"Water heating runtime","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/water-heating-runtime.html","fields":[]});
catalog.push({"slug":"water-tank-fill-time","name":"Tank fill time with draw-off","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/water-tank-fill-time.html","fields":[]});
catalog.push({"slug":"chilled-water-flow","name":"Chilled-water flow estimate","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/chilled-water-flow.html","fields":[]});
catalog.push({"slug":"hydronic-expansion-volume","name":"Hydronic fluid expansion volume","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/hydronic-expansion-volume.html","fields":[]});
catalog.push({"slug":"pipe-hanger-count","name":"Pipe hanger quantity","category":"Construction estimates","subcategory":"Mechanical and plumbing","href":"/tools/pipe-hanger-count.html","fields":[]});
catalog.push({"slug":"solar-roof-fit","name":"Solar roof fit and module count","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-roof-fit.html","fields":[]});
catalog.push({"slug":"solar-target-module-count","name":"Solar modules for target capacity","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-target-module-count.html","fields":[]});
catalog.push({"slug":"solar-yield-estimate","name":"Solar energy yield estimate","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-yield-estimate.html","fields":[]});
catalog.push({"slug":"solar-dc-ac-ratio","name":"Solar DC to AC ratio","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-dc-ac-ratio.html","fields":[]});
catalog.push({"slug":"solar-self-consumption","name":"Solar self-consumption balance","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-self-consumption.html","fields":[]});
catalog.push({"slug":"solar-energy-value","name":"Solar energy value estimate","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-energy-value.html","fields":[]});
catalog.push({"slug":"solar-simple-payback","name":"Solar simple payback","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-simple-payback.html","fields":[]});
catalog.push({"slug":"solar-battery-autonomy","name":"Solar battery autonomy estimate","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-battery-autonomy.html","fields":[]});
catalog.push({"slug":"solar-array-rail-order","name":"Solar mounting rail order","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-array-rail-order.html","fields":[]});
catalog.push({"slug":"solar-module-clamp-order","name":"Solar module clamp count","category":"Construction estimates","subcategory":"Solar estimation","href":"/tools/solar-module-clamp-order.html","fields":[]});
// end services catalog
// project catalog
catalog.push({"slug":"tender-price-breakdown","name":"Tender price breakdown","category":"Business","subcategory":"Commercial estimating","href":"/tools/tender-price-breakdown.html","fields":[]});
catalog.push({"slug":"earned-value-status","name":"Earned value status","category":"Project management","subcategory":"Project management","href":"/tools/earned-value-status.html","fields":[]});
catalog.push({"slug":"earned-value-forecast","name":"Earned value cost forecast","category":"Project management","subcategory":"Project management","href":"/tools/earned-value-forecast.html","fields":[]});
catalog.push({"slug":"to-complete-performance-index","name":"To-complete performance index","category":"Project management","subcategory":"Project management","href":"/tools/to-complete-performance-index.html","fields":[]});
catalog.push({"slug":"weighted-physical-progress","name":"Weighted physical progress","category":"Project management","subcategory":"Project management","href":"/tools/weighted-physical-progress.html","fields":[]});
catalog.push({"slug":"pert-activity-duration","name":"PERT activity duration","category":"Project management","subcategory":"Project management","href":"/tools/pert-activity-duration.html","fields":[]});
catalog.push({"slug":"parallel-path-duration","name":"Two parallel schedule paths","category":"Project management","subcategory":"Project management","href":"/tools/parallel-path-duration.html","fields":[]});
catalog.push({"slug":"crew-size-estimate","name":"Crew size from planned output","category":"Project management","subcategory":"Project management","href":"/tools/crew-size-estimate.html","fields":[]});
catalog.push({"slug":"earned-hours-productivity","name":"Earned hours productivity","category":"Project management","subcategory":"Project management","href":"/tools/earned-hours-productivity.html","fields":[]});
catalog.push({"slug":"equipment-unit-cost","name":"Equipment cost per installed unit","category":"Business","subcategory":"Commercial estimating","href":"/tools/equipment-unit-cost.html","fields":[]});
catalog.push({"slug":"progress-payment-certificate","name":"Progress payment certificate","category":"Business","subcategory":"Commercial estimating","href":"/tools/progress-payment-certificate.html","fields":[]});
catalog.push({"slug":"variation-price-estimate","name":"Variation price estimate","category":"Business","subcategory":"Commercial estimating","href":"/tools/variation-price-estimate.html","fields":[]});
catalog.push({"slug":"material-reconciliation","name":"Material reconciliation","category":"Business","subcategory":"Commercial estimating","href":"/tools/material-reconciliation.html","fields":[]});
catalog.push({"slug":"milestone-payment-allocation","name":"Milestone payment allocation","category":"Business","subcategory":"Commercial estimating","href":"/tools/milestone-payment-allocation.html","fields":[]});
catalog.push({"slug":"indexed-cost-escalation","name":"Indexed cost escalation","category":"Business","subcategory":"Commercial estimating","href":"/tools/indexed-cost-escalation.html","fields":[]});
// end project catalog
// finance catalog
catalog.push({"slug":"loan-amortization","name":"Fixed-rate loan amortization","category":"Business","subcategory":"Loans and savings","href":"/tools/loan-amortization.html","fields":[]});
catalog.push({"slug":"simple-interest-term","name":"Simple interest for a fixed term","category":"Business","subcategory":"Loans and savings","href":"/tools/simple-interest-term.html","fields":[]});
catalog.push({"slug":"compound-savings-plan","name":"Compound savings with deposits","category":"Business","subcategory":"Loans and savings","href":"/tools/compound-savings-plan.html","fields":[]});
catalog.push({"slug":"effective-annual-interest","name":"Effective annual interest rate","category":"Business","subcategory":"Loans and savings","href":"/tools/effective-annual-interest.html","fields":[]});
catalog.push({"slug":"monthly-savings-target","name":"Monthly savings target","category":"Business","subcategory":"Loans and savings","href":"/tools/monthly-savings-target.html","fields":[]});
catalog.push({"slug":"target-profit-sales","name":"Sales volume for profit target","category":"Business","subcategory":"Business finance","href":"/tools/target-profit-sales.html","fields":[]});
catalog.push({"slug":"operating-profit-summary","name":"Operating profit summary","category":"Business","subcategory":"Business finance","href":"/tools/operating-profit-summary.html","fields":[]});
catalog.push({"slug":"cash-runway-estimate","name":"Cash runway estimate","category":"Business","subcategory":"Business finance","href":"/tools/cash-runway-estimate.html","fields":[]});
catalog.push({"slug":"three-month-cash-flow","name":"Three-month cash flow forecast","category":"Business","subcategory":"Business finance","href":"/tools/three-month-cash-flow.html","fields":[]});
catalog.push({"slug":"inventory-reorder-point","name":"Inventory reorder point","category":"Business","subcategory":"Business finance","href":"/tools/inventory-reorder-point.html","fields":[]});
catalog.push({"slug":"inventory-turnover-days","name":"Inventory turnover and days","category":"Business","subcategory":"Business finance","href":"/tools/inventory-turnover-days.html","fields":[]});
catalog.push({"slug":"receivable-days","name":"Accounts receivable days","category":"Business","subcategory":"Business finance","href":"/tools/receivable-days.html","fields":[]});
catalog.push({"slug":"early-payment-discount","name":"Early-payment discount comparison","category":"Business","subcategory":"Business finance","href":"/tools/early-payment-discount.html","fields":[]});
catalog.push({"slug":"shipment-landed-cost","name":"Shipment landed cost","category":"Business","subcategory":"Business finance","href":"/tools/shipment-landed-cost.html","fields":[]});
catalog.push({"slug":"straight-line-depreciation","name":"Straight-line depreciation estimate","category":"Business","subcategory":"Business finance","href":"/tools/straight-line-depreciation.html","fields":[]});
// end finance catalog
// end of expansion
