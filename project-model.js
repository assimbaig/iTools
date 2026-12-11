const projectTools = (() => {
  const f=(label,unit,value,type='positive')=>[label,unit,value,type];
  const zero=(label,unit,value)=>f(label,unit,value,'nonnegative');
  const percent=(label,value)=>f(label,'%',value,'percent');
  const money=(label,value)=>zero(label,'currency',value);
  const row=(name,quantity,unit)=>({name,quantity,unit});
  const pm=(name,fields,rule,solve,bars=[])=>({name,category:'Project management',fields,rule,solve,bars});
  const commercial=(name,fields,rule,solve,bars=[])=>({name,category:'Commercial estimating',fields,rule,solve,bars});
  function check(test,message){if(!test)throw Error(message);}
  const ceil=n=>Math.max(1,Math.ceil(n-Number.EPSILON*Math.max(n,1)*4));
  const models={
    'tender-price-breakdown':commercial('Tender price breakdown',[
      money('Direct costs or BOQ subtotal',100000),money('Other direct costs',5000),
      percent('Overhead on direct costs',8),percent('Contingency on direct costs plus overhead',5),
      percent('Profit markup on cost plus contingency',10),percent('Tax on tender subtotal',15)
    ],'Enter percentages for this estimate. Overhead applies to total direct costs, contingency to cost including overhead, profit to cost including contingency, and tax to the tender subtotal. The example rates are illustrative.',
    ([a,b,o,c,p,t])=>{
      const direct=a+b,overhead=direct*o/100,contingency=(direct+overhead)*c/100;
      const profit=(direct+overhead+contingency)*p/100;
      const subtotal=direct+overhead+contingency+profit,tax=subtotal*t/100;
      return [row('Direct costs',direct,'currency'),row('Overhead',overhead,'currency'),
        row('Contingency',contingency,'currency'),row('Profit markup',profit,'currency'),
        row('Tender subtotal',subtotal,'currency'),row('Tax allowance',tax,'currency'),
        row('Tender total',subtotal+tax,'currency')];
    },[0,4,6]),
    'earned-value-status':pm('Earned value status',[money('Planned value (PV)',60000),money('Earned value (EV)',54000),money('Actual cost (AC)',58000)],
      'Compare all three cumulative values at the same status date. Schedule variance is EV minus PV, and cost variance is EV minus AC. SPI is EV ÷ PV and CPI is EV ÷ AC when the denominators are positive. Schedule variance here is a value, measured in currency units.',
      ([pv,ev,ac])=>{
        const lines=[row('Schedule variance',ev-pv,'currency'),row('Cost variance',ev-ac,'currency')];
        if(pv>0)lines.push(row('Schedule performance index (SPI)',ev/pv,'ratio'));
        if(ac>0)lines.push(row('Cost performance index (CPI)',ev/ac,'ratio'));
        return lines;
      }),
    'earned-value-forecast':pm('Earned value cost forecast',[f('Budget at completion (BAC)','currency',150000),f('Earned value (EV)','currency',54000),f('Actual cost (AC)','currency',58000)],
      'For future work at the original budget rate, EAC equals AC + BAC − EV. If current cost efficiency continues, EAC equals BAC ÷ CPI, where CPI equals EV ÷ AC. Both results use the same status date and scope.',
      ([bac,ev,ac])=>{
        check(ev<=bac,'Earned value must be within the budget at completion.');
        return [row('EAC at original budget efficiency',ac+bac-ev,'currency'),row('EAC at current cost efficiency',bac*ac/ev,'currency')];
      },[0,1]),
    'to-complete-performance-index':pm('To-complete performance index',[f('Budget at completion (BAC)','currency',150000),money('Earned value (EV)',75000),money('Actual cost (AC)',85000),f('Target final cost','currency',160000)],
      'Divide the remaining budgeted work, BAC minus EV, by the remaining money to reach the target, target final cost minus AC.',
      ([b,e,a,t])=>{
        check(e<=b,'Earned value must be within the budget at completion.');
        check(t>a,'Target final cost must exceed actual cost to calculate an efficiency target.');
        return [row('To-complete performance index', (b-e)/(t-a),'ratio')];
      }),
    'weighted-physical-progress':pm('Weighted physical progress',[
      percent('Weight of package A',20),percent('Completion of package A',90),
      percent('Weight of package B',50),percent('Completion of package B',60),
      percent('Weight of package C',30),percent('Completion of package C',25)
    ],'Multiply each package weight by its completed percentage. Add the contributions. Set the three work weights to a combined 100%.',
    ([a,b,c,d,e,f])=>{
      check(Math.abs(a+c+e-100)<.000001,'Package weights must total 100%.');
      return [row('Package A contribution',a*b/100,'%'),row('Package B contribution',c*d/100,'%'),row('Package C contribution',e*f/100,'%'),row('Overall physical progress',(a*b+c*d+e*f)/100,'%')];
    },[0,1,2]),
    'pert-activity-duration':pm('PERT activity duration',[zero('Optimistic duration','days',4),zero('Most likely duration','days',7),zero('Pessimistic duration','days',16)],
      'Expected duration equals (optimistic + 4 × most likely + pessimistic) ÷ 6. The duration standard deviation estimate equals (pessimistic − optimistic) ÷ 6.',
      ([a,m,b])=>{
        check(a<=m&&m<=b,'Enter optimistic, most likely and pessimistic values in ascending order.');
        return [row('Expected duration',(a+4*m+b)/6,'days'),row('Estimated standard deviation',(b-a)/6,'days')];
      }),
    'parallel-path-duration':pm('Two parallel schedule paths',[zero('Common work before the split','days',3),zero('Path A duration','days',14),zero('Path B duration','days',17),zero('Common work after joining','days',4)],
      'The project duration is common start work plus the longer parallel path plus common end work. Path allowance equals the longer path minus that path. Both paths start together and must finish before the join.',
      ([lead,a,b,end])=>[row('Project duration',lead+Math.max(a,b)+end,'days'),row('Path A allowance',Math.max(a,b)-a,'days'),row('Path B allowance',Math.max(a,b)-b,'days')]),
    'crew-size-estimate':pm('Crew size from planned output',[f('Quantity of work','units',480),f('One worker output per productive hour','units/h',2.5),f('Paid shift hours per day','h',8),efficiencyInput('Productive share of shift',75),f('Available working days','days',4)],
      'Divide work quantity by production per worker over the available days. Productive hours equal paid shift hours multiplied by the productive share. Round crew size up to a whole worker.',
      ([q,r,h,p,d])=>[row('Productive hours per worker',h*p*d/100,'h'),row('Estimated crew size',ceil(q/(r*h*p*d/100)),'workers')]),
    'earned-hours-productivity':pm('Earned hours productivity',[zero('Accepted installed quantity','units',120),f('Budget hours per unit','h/unit',1.5),f('Actual paid hours','h',210)],
      'Earned hours equal accepted quantity × allowed hours per unit. Divide earned hours by actual paid hours for labour productivity against the budget.',
      ([q,h,a])=>[row('Earned hours',q*h,'h'),row('Hours variance',q*h-a,'h'),row('Labour productivity index',q*h/a,'ratio')]),
    'equipment-unit-cost':commercial('Equipment cost per installed unit',[money('Equipment cost per paid hour',165),f('Paid operating window','h',8),efficiencyInput('Productive share of paid time',70),f('Productive capacity','units/h',12),money('Mobilisation allocated to this window',300)],
      'Multiply productive hours by output rate. Add allocated mobilisation to the cost for the entire paid window and divide by planned quantity.',
      ([r,h,p,u,m])=>{const q=h*p*u/100,c=h*r+m;return [row('Planned output',q,'units'),row('Equipment cost for period',c,'currency'),row('Equipment cost per installed unit',c/q,'currency/unit')];}),
    'progress-payment-certificate':commercial('Progress payment certificate',[money('Cumulative certified work before retention',180000),percent('Retention rate',5),money('Cumulative retention cap',12000),money('Cumulative advance recovered',15000),money('Prior net certificates on the same basis',125000)],
      'Deduct cumulative retention up to the contract cap, cumulative advance recovery and previously certified net payments. The balance is the current certificate before tax. A negative result represents an adjustment due.',
      ([w,r,cap,a,p])=>{
        const held=Math.min(w*r/100,cap);
        return [row('Cumulative retention held',held,'currency'),row('Current net certificate before tax',w-held-a-p,'currency')];
      }),
    'variation-price-estimate':commercial('Variation price estimate',[zero('Omitted quantity','units',12),money('Omitted unit rate',150),zero('Added quantity','units',22),money('Added unit rate',200),percent('Markup on added work only',8)],
      'Multiply omitted and added quantities by their own rates. Apply agreed markup only to the added work and subtract the omission amount.',
      ([o,or,a,ar,m])=>[row('Omitted work credit',o*or,'currency'),row('Added work including markup',a*ar*(1+m/100),'currency'),row('Net variation',a*ar*(1+m/100)-o*or,'currency')]),
    'material-reconciliation':commercial('Material reconciliation',[zero('Opening stock','units',160),zero('Receipts','units',1200),zero('Returned or transferred out','units',40),zero('Closing physical stock','units',220),zero('Measured installation','units',1020)],
      'Consumption equals opening stock plus receipts minus transfers out and closing stock. The variance compares consumption against installed quantity. Use a common unit and period.',
      ([a,b,c,d,i])=>{const used=a+b-c-d;check(used>=0,'Stock outflows and closing stock exceed available material.');return [row('Material consumed',used,'units'),row('Consumption above installed quantity',used-i,'units')];}),
    'milestone-payment-allocation':commercial('Milestone payment allocation',[money('Agreement payable amount before tax',250000),percent('Milestone 1 allocation',20),percent('Milestone 2 allocation',45),percent('Milestone 3 allocation',25)],
      'Allocate the agreed payable amount using the milestone percentages. The remainder is unallocated. Use the figures as an allocation summary before adding dates, retention or tax.',
      ([c,a,b,d])=>{
        check(a+b+d<=100+.000001,'Combined allocation must be at most 100%.');
        return [row('Milestone 1 amount',c*a/100,'currency'),row('Milestone 2 amount',c*b/100,'currency'),row('Milestone 3 amount',c*d/100,'currency'),row('Unallocated amount',c*Math.max(0,100-a-b-d)/100,'currency')];
      },[0,1,2,3]),
    'indexed-cost-escalation':commercial('Indexed cost escalation',[money('Base cost',95000),percent('Index-adjustable share',65),f('Base index','index',112),f('Current index','index',119)],
      'Adjust the eligible cost share by current index ÷ base index. Keep the remaining share fixed. Enter the index series and eligible share specified for the estimate.',
      ([cost,share,a,b])=>{
        const change=cost*share/100*(b/a-1);
        return [row('Index adjustment',change,'currency'),row('Adjusted cost',cost+change,'currency')];
      })
  };
  function efficiencyInput(label,value){return f(label,'%',value,'efficiency');}
  function calculate(id,values){
    if(!Object.hasOwn(models,id))throw Error('Unknown calculator.');
    const model=models[id];
    if(!Array.isArray(values)||values.length!==model.fields.length)throw Error('Complete the inputs.');
    model.fields.forEach(([label,,,type],i)=>{
      const value=values[i],allowsZero=type==='nonnegative'||type==='percent';
      if(!Number.isFinite(value)||value<0||(!allowsZero&&value===0)||
         ((type==='efficiency'||type==='percent')&&value>100)){
        throw Error('Check '+label.toLowerCase()+'. Enter a valid value.');
      }
    });
    const results=model.solve(values);
    if(results.some(({quantity})=>!Number.isFinite(quantity)||Math.abs(quantity)>1e12))throw Error('A result is outside the supported range.');
    return results;
  }
  return {models,calculate};
})();
if(typeof module!=='undefined')module.exports=projectTools;
