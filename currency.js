const currencyEndpoints = [
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1',
  'https://latest.currency-api.pages.dev/v1'
];
async function currencyFetch(path, valid) {
  for (const endpoint of currencyEndpoints) {
    try {
      const response = await fetch(endpoint+'/'+path,{cache:'no-store',signal:AbortSignal.timeout(7000)});
      if (response.ok) {
        const data = await response.json();
        if (valid(data)) return data;
      }
    } catch {
      // Try the provider's second endpoint.
    }
  }
  fail('The currency feed is unavailable. Try again shortly.');
}
let currencyCatalog;
function listCurrencies() {
  if (!currencyCatalog) {
    currencyCatalog = currencyFetch('currencies.min.json',data=>typeof data?.usd==='string').catch(error=>{
      currencyCatalog = undefined;
      throw error;
    });
  }
  return currencyCatalog;
}
const currencyDefaults = ['SAR','PKR','USD','EUR','GBP','AED','INR','CAD','JPY','AUD','CNY'];
function currencyConversion(amount, from, to, table) {
  const source = table[from.toLowerCase()];
  const target = table[to.toLowerCase()];
  if (!(source>0 && target>0) || !Number.isFinite(source) || !Number.isFinite(target))
    fail('This pair has no rate in the current feed. Try another currency.');
  const rate = target/source;
  return {amount:nonnegative(amount)*rate,rate};
}
catalog.push({
  name:'Live currency converter',slug:'live-currency-converter',
  category:'Forex and currency',subcategory:'Live exchange rates',currencyPicker:true,
  fields:[['Amount','number','1'],['From',currencyDefaults],['To',currencyDefaults]],
  help:'Rates are fetched from the open-source Currency API and updated daily. Includes supported fiat currencies, metals, and digital assets. Bank and card fees are excluded.',
  async calculate(amount,from,to) {
    const data = await currencyFetch('currencies/usd.min.json',item=>
      typeof item?.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && item?.usd?.usd===1);
    const conversion = currencyConversion(amount,from,to,data.usd);
    return number(amount)+' '+from+' = '+number(conversion.amount)+' '+to+
      '\n1 '+from+' = '+number(conversion.rate)+' '+to+'\nRate date: '+data.date;
  }
});
