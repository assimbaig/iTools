(() => {
  // Recent Chromium uses Document. Older implementations used Navigator.
  // Check capability before selecting a context and register only once.
  const modern = document.modelContext;
  const context = typeof modern?.registerTool === 'function' ? modern : navigator.modelContext;
  if (typeof context?.registerTool !== 'function') return;

  function toolCatalog() {
    if (typeof catalog === 'undefined' || !Array.isArray(catalog)) {
      throw new Error('The iTools catalog could not load. Reload the page and try again.');
    }
    return catalog;
  }

  const tools = [
    {
      name: 'search_itools_catalog',
      description: 'Find iTools calculators, converters, document utilities, OCR and the construction BOQ builder. Returns up to 12 matching names and links.',
      inputSchema: {
        type: 'object',
        properties: {query: {type: 'string', minLength: 1, maxLength: 100}},
        required: ['query'],
        additionalProperties: false
      },
      execute(input) {
        const query = typeof input?.query === 'string' && input.query.trim();
        if (!query || query.length > 100) throw new Error('Enter a search term of 1 to 100 characters.');
        const terms = query.toLowerCase().split(/\s+/);
        const matches = toolCatalog().filter(tool => {
          const content = [tool.name, tool.category, tool.subcategory, tool.help].join(' ').toLowerCase();
          return terms.every(term => content.includes(term));
        }).slice(0,12).map(tool => ({
          name: tool.name,
          category: tool.category,
          url: new URL(tool.href || '/#' + tool.slug, 'https://itools.live/').href
        }));
        return {matches};
      }
    },
    {
      name: 'calculate_percentage',
      description: 'Calculate a percentage of a number. For example, 15 percent of 200 is 30.',
      inputSchema: {
        type: 'object',
        properties: {percentage: {type: 'number'}, value: {type: 'number'}},
        required: ['percentage','value'],
        additionalProperties: false
      },
      execute(input) {
        const {percentage,value} = input || {};
        if (!Number.isFinite(percentage) || !Number.isFinite(value)) throw new Error('Both inputs must be finite numbers.');
        const calculator = toolCatalog().find(tool => tool.slug === 'percentage-calculator');
        if (!calculator) throw new Error('The percentage calculator could not load.');
        const result = calculator.calculate(percentage,value);
        if (!Number.isFinite(result)) throw new Error('The result is outside the supported numeric range.');
        return {result};
      }
    }
  ];

  const registrations = tools.map(async tool => {
    try {
      await context.registerTool({...tool, annotations: {readOnlyHint: true}});
    } catch (error) {
      console.warn('Could not register WebMCP tool %s.', tool.name, error);
    }
  });
  if (typeof context.waitForToolsUntil === 'function') context.waitForToolsUntil(Promise.all(registrations));
})();
