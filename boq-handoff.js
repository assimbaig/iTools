// Only dimensions from these calculators can be imported. Rates stay in the BOQ.
const boqHandoff = (() => {
  const configs = [
    {slug:'rectangular-excavation', group:0, description:'Rectangular excavation', fields:['length','width','depth']},
    {slug:'concrete-volume-calculator', group:1, description:'Rectangular concrete pour', fields:['length','width','thickness']},
    {slug:'rebar-weight-calculator', group:2, description:'Reinforcing bars', fields:['diameter','length','count']}
  ];
  function record(slug,values) {
    const config = configs.find(item => item.slug === slug);
    if (!config || values.length !== config.fields.length
        || !values.every(value => Number.isFinite(value) && value > 0)) return null;
    const dimensions = {count:1,...Object.fromEntries(config.fields.map((field,i) => [field,values[i]]))};
    if (!Number.isSafeInteger(dimensions.count)) return null;
    return {group:config.group, description:config.description, dimensions};
  }
  function href(slug,values) {
    if (!record(slug,values)) return '';
    const params = new URLSearchParams({from:slug, values:values.join(',')});
    return '/boq.html#import?' + params;
  }
  function parse(hash) {
    if (!hash.startsWith('#import?')) return undefined;
    if (hash.length > 200) return null;
    const params = new URLSearchParams(hash.slice(8));
    const text = params.get('values');
    if (!text || !/^[-+.e0-9,]+$/i.test(text)) return null;
    return record(params.get('from'),text.split(',').map(Number));
  }
  return {href,parse};
})();
