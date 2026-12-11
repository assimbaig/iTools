(() => {
  // Recent Chromium uses Document. Older implementations used Navigator.
  // Check capability before selecting a context and register only once.
  const modern = document.modelContext;
  const context = typeof modern?.registerTool === 'function' ? modern : navigator.modelContext;
  if (typeof context?.registerTool !== 'function') return;

  let pendingCatalog;
  const catalogFiles = [
    '/tools.js?v=mobile-1',
    '/expansion.js?v=reinforcement1',
    '/document-catalog.js?v=1',
    '/currency.js',
    '/keypad.js'
  ];
  let loaded = 0;
  async function toolCatalog() {
    if (!pendingCatalog && loaded === 0 && typeof catalog !== 'undefined' && Array.isArray(catalog)) return catalog;
    if (!pendingCatalog) {
      pendingCatalog = (async () => {
        while (loaded < catalogFiles.length) {
          await new Promise((resolve,reject)=>{
            const script = document.createElement('script');
            const timer = setTimeout(()=>script.onerror(),15000);
            script.src = catalogFiles[loaded];
            script.onload = ()=>{
              clearTimeout(timer);
              resolve();
            };
            script.onerror = ()=>{
              clearTimeout(timer);
              script.remove();
              reject(new Error('The iTools catalog could not load. Check your connection and try again.'));
            };
            document.head.append(script);
          });
          loaded++;
        }
        return catalog;
      })();
      pendingCatalog.catch(()=>pendingCatalog = undefined);
    }
    return pendingCatalog;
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
      async execute(input) {
        const query = typeof input?.query === 'string' && input.query.trim();
        if (!query || query.length > 100) throw new Error('Enter a search term of 1 to 100 characters.');
        const terms = query.toLowerCase().split(/\s+/);
        const matches = (await toolCatalog()).filter(tool => {
          const content = [tool.name, tool.category, tool.subcategory, tool.help].join(' ').toLowerCase();
          return terms.every(term => content.includes(term));
        }).slice(0,12).map(tool => ({
          name: tool.name,
          category: tool.category,
          url: new URL(tool.href || '/directory.html#' + tool.slug, 'https://itools.live/').href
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
        const result = percentage / 100 * value;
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
