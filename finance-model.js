const financeTools = (() => {
  const f=(label,unit,value,type='positive')=>[label,unit,value,type];
  const amount=(label,value)=>f(label,'currency',value,'nonnegative');
  const positiveAmount=(label,value)=>f(label,'currency',value);
  const pct=(label,value)=>f(label,'%',value,'percent');
  const count=(label,unit,value)=>f(label,unit,value,'count');
  const row=(name,quantity,unit)=>({name,quantity,unit});
  const model=(name,category,fields,rule,solve,bars=[])=>({name,category,fields,rule,solve,bars});
  const financing=(name,fields,rule,solve,bars)=>model(name,'Loans and savings',fields,rule,solve,bars);
  const business=(name,fields,rule,solve,bars)=>model(name,'Business finance',fields,rule,solve,bars);
  function check(test,message){if(!test)throw Error(message);}
  const b=(values)=>({results:values});
  function months(value) {
    check(value<=600,'Enter a term of 600 months or less.');
    return value;
  }
  function loan(principal, annualRate, term){
    const count=months(term);
    const rate=annualRate/1200;
    const logGrowth=Math.log1p(rate);
    const discount=-Math.expm1(-count*logGrowth);
    const monthly=discount===0?principal/count:principal*(rate/discount);
    const schedule=[];
    let totalInterest=0;
    for(let month=1;month<=count;month++){
      const remaining=count-month;
      const balance=discount===0?principal*(remaining/count):
        principal*(-Math.expm1(-remaining*logGrowth)/discount);
      const principalPaid=monthly*Math.exp(-(remaining+1)*logGrowth);
      const interest=monthly*-Math.expm1(-(remaining+1)*logGrowth);
      totalInterest+=interest;
      schedule.push([month,monthly,principalPaid,interest,balance]);
    }
    return {results:[
      row('Estimated monthly payment',monthly,'currency'),
      row('Total interest',totalInterest,'currency'),
      row('Total principal and interest',principal+totalInterest,'currency')
    ],schedule};
  }
  function growth(rate,term) {
    const monthly=rate/1200;
    const difference=Math.expm1(months(term)*Math.log1p(monthly));
    return {factor:1+difference,annuity:monthly===0||difference===0?term:difference/monthly};
  }
  const models={
    'loan-amortization':financing('Fixed-rate loan amortization',[
      positiveAmount('Loan amount',100000),pct('Nominal annual rate',6),count('Term','months',60)
    ],'Assumes a fixed nominal annual rate divided by twelve and equal monthly payments at month-end. The estimate includes principal and interest. Enter the interest rate from the loan terms. Fees, taxes, daily accrual and lender-specific rounding are outside these calculations.',
    ([p,r,n])=>loan(p,r,n),[1,2]),
    'simple-interest-term':financing('Simple interest for a fixed term',[positiveAmount('Starting principal',15000),pct('Annual simple rate',5),count('Term','months',18)],
      'Simple interest equals starting principal × annual rate × months ÷ 12. Assumes no compounding or interim payments.',
      ([p,r,n])=>{const interest=p*r/100*months(n)/12;return b([row('Simple interest',interest,'currency'),row('Final principal plus interest',p+interest,'currency')]);}),
    'compound-savings-plan':financing('Compound savings with deposits',[amount('Starting balance',10000),amount('Monthly end-of-month deposit',500),pct('Nominal annual interest',5),count('Term','months',120)],
      'Grow the starting balance at the monthly rate. Each deposit begins earning interest after its month-end contribution. The rate stays constant and taxes and fees are excluded.',
      ([p,d,r,n])=>{const {factor,annuity}=growth(r,n),total=p*factor+d*annuity,contributions=p+d*n;return b([row('Starting balance and deposits',contributions,'currency'),row('Projected interest',total-contributions,'currency'),row('Projected ending balance',total,'currency')]);},[0,2]),
    'effective-annual-interest':financing('Effective annual interest rate',[pct('Nominal annual rate',6),count('Compounding periods per year','periods',12)],
      'Divide the nominal rate by the number of periods, compound it over one year and subtract one. This is the effective interest rate from compounding alone.',
      ([r,n])=>b([row('Effective annual interest rate',100*Math.expm1(n*Math.log1p(r/(100*n))),'%')])),
    'monthly-savings-target':financing('Monthly savings target',[positiveAmount('Target savings',50000),amount('Starting balance',10000),pct('Nominal annual interest',4),count('Months to target','months',60)],
      'Project the starting balance at a constant monthly rate. Divide the remaining future-value gap by the growth factor of equal month-end deposits. A zero result means the projected starting balance already covers the target.',
      ([t,p,r,n])=>{const {factor,annuity}=growth(r,n);return b([row('Projected starting balance at target date',p*factor,'currency'),row('Monthly deposits needed',Math.max(0,(t-p*factor)/annuity),'currency')]);}),
    'target-profit-sales':business('Sales volume for profit target',[positiveAmount('Selling price per unit',120),amount('Variable cost per unit',72),amount('Period fixed costs',9600),amount('Target operating profit',4800)],
      'Divide fixed costs plus target profit by unit contribution and round up to a whole unit. Assumes constant unit economics and one product or a representative sales mix.',
      ([p,v,f,t])=>{check(p>v,'Selling price must exceed variable cost.');const q=Math.max(0,Math.ceil((f+t)/(p-v)-1e-12));return b([row('Contribution per unit',p-v,'currency/unit'),row('Unit sales required',q,'units'),row('Revenue at whole-unit target',q*p,'currency')]);}),
    'operating-profit-summary':business('Operating profit summary',[positiveAmount('Net operating revenue',80000),amount('Direct operating costs',43000),amount('Other operating expenses',18000)],
      'Subtract direct costs and operating expenses from net revenue. Divide operating profit by net revenue to estimate the operating margin. Excludes financing charges and income taxes.',
      ([r,c,o])=>{const p=r-c-o;return b([row('Gross operating profit',r-c,'currency'),row('Operating profit',p,'currency'),row('Operating margin',100*p/r,'%')]);}),
    'cash-runway-estimate':business('Cash runway estimate',[amount('Available operating cash',150000),amount('Average monthly cash inflow',28000),amount('Average monthly cash outflow',58000)],
      'Subtract inflow from outflow for monthly cash burn. Runway is available cash divided by positive burn. A positive cash balance with steady net inflow has no finite runway under these assumptions.',
      ([c,i,o])=>{const burn=o-i;const result=[row('Monthly net cash outflow',burn,'currency/month')];if(burn>0)result.push(row('Estimated cash runway',c/burn,'months'));return b(result);}),
    'three-month-cash-flow':business('Three-month cash flow forecast',[amount('Opening cash',40000),amount('Month 1 receipts',26000),amount('Month 1 payments',38000),amount('Month 2 receipts',45000),amount('Month 2 payments',32000),amount('Month 3 receipts',29000),amount('Month 3 payments',35000)],
      'Carry each month-end balance forward. Add cash receipts and subtract payments for each month. A negative balance is a projected funding gap at that month end.',
      ([a,i,j,k,l,m,n])=>{const b1=a+i-j,b2=b1+k-l,b3=b2+m-n;return b([row('Month 1 closing cash',b1,'currency'),row('Month 2 closing cash',b2,'currency'),row('Month 3 closing cash',b3,'currency'),row('Lowest month-end balance',Math.min(b1,b2,b3),'currency')]);}),
    'inventory-reorder-point':business('Inventory reorder point',[f('Typical daily usage','units/day',24),f('Supplier lead time','days',8),f('Safety stock','units',40,'nonnegative')],
      'Add lead-time demand and chosen safety stock. Round up to a whole unit. Use inventory position with confirmed orders and backorders when applying your reorder policy.',
      ([d,l,s])=>b([row('Expected usage during lead time',d*l,'units'),row('Reorder point',Math.ceil(d*l+s-1e-12),'units')])),
    'inventory-turnover-days':business('Inventory turnover and days',[positiveAmount('Cost of goods sold in period',360000),amount('Opening inventory at cost',42000),amount('Closing inventory at cost',48000),count('Days in period','days',365)],
      'Use the average of opening and closing inventory values at cost. Divide cost of goods sold by average inventory for turns. Divide period days by turns for inventory days.',
      ([c,a,z,n])=>{const avg=(a+z)/2;check(avg>0,'Average inventory must be greater than zero.');return b([row('Average inventory',avg,'currency'),row('Inventory turnover',c/avg,'turns'),row('Estimated inventory days',n*avg/c,'days')]);}),
    'receivable-days':business('Accounts receivable days',[amount('Opening trade receivables',65000),amount('Closing trade receivables',77000),positiveAmount('Net credit sales in period',540000),count('Days in period','days',365)],
      'Divide average trade receivables by net credit sales and multiply by the number of days in the same period.',
      ([a,z,s,d])=>{const avg=(a+z)/2;return b([row('Average trade receivables',avg,'currency'),row('Estimated collection period',avg*d/s,'days')]);}),
    'early-payment-discount':business('Early-payment discount comparison',[positiveAmount('Invoice amount',25000),pct('Discount for early payment',2),count('Early payment deadline','days',10),count('Regular payment deadline','days',45)],
      'Subtract the discount from the invoice. Compare the discount savings with the early payment amount, scaled by 365 over the number of days paid early. The annualised figure uses simple interest and both terms must be valid.',
      ([p,r,e,n])=>{check(r<100,'Discount must be below 100%.');check(n>e,'The regular deadline must be after the early deadline.');const save=p*r/100;return b([row('Early payment amount',p-save,'currency'),row('Invoice savings',save,'currency'),row('Simple annualised benefit',100*(save/(p-save))*365/(n-e),'%')]);}),
    'shipment-landed-cost':business('Shipment landed cost',[amount('Goods value',12000),amount('Freight and insurance',1300),amount('Entered duties or nonrecoverable taxes',750),amount('Other delivery costs',350),count('Sellable units received','units',200)],
      'Add entered costs and divide by sellable units. Enter duties and taxes using your verified amounts and exclude recoverable amounts where applicable.',
      ([g,f,d,o,n])=>{const total=g+f+d+o;return b([row('Total landed cost',total,'currency'),row('Landed cost per sellable unit',total/n,'currency/unit')]);}),
    'straight-line-depreciation':business('Straight-line depreciation estimate',[positiveAmount('Starting asset cost',75000),amount('Expected residual value',15000),f('Useful life','years',5),f('Elapsed life','years',2,'nonnegative')],
      'Subtract residual value from cost and spread the depreciable amount evenly over the useful life. Elapsed depreciation is capped at the depreciable amount. This is an accounting estimate based on your inputs.',
      ([c,s,l,e])=>{check(s<c,'Residual value must be below asset cost.');const annual=(c-s)/l,elapsed=annual*Math.min(e,l);return b([row('Annual depreciation',annual,'currency/year'),row('Accumulated depreciation',elapsed,'currency'),row('Estimated carrying amount',c-elapsed,'currency')]);})
  };
  function calculate(id,values){
    check(Object.hasOwn(models,id),'Unknown calculator.');
    const item=models[id];
    check(Array.isArray(values)&&values.length===item.fields.length,'Complete the inputs.');
    item.fields.forEach(([label,,,type],i)=>{
      const value=values[i],allowsZero=type==='nonnegative'||type==='percent';
      check(Number.isFinite(value)&&value>=0&&(allowsZero||value>0)&&
        (type!=='percent'||value<=100)&&(type!=='count'||Number.isSafeInteger(value)),
        'Check '+label.toLowerCase()+'. '+(type==='count'?'Enter a positive whole number.':'Enter a valid value.'));
    });
    const result=item.solve(values);
    check(result.results.every(({quantity})=>Number.isFinite(quantity)&&Math.abs(quantity)<=1e12),'A result is outside the supported range.');
    return result;
  }
  return {models,calculate};
})();
if(typeof module!=='undefined')module.exports=financeTools;
