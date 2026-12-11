(() => {
  const context = document.modelContext || navigator.modelContext;
  if (typeof context?.registerTool !== 'function') return;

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
        const matches = catalog.filter(tool => {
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
        const result = catalog.find(tool => tool.slug === 'percentage-calculator').calculate(percentage,value);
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
