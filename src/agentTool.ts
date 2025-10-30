export const toolDef = {
  name: 'browser_search_and_extract',
  description: 'Searches the web (Google) and extracts summaries from the top results.',
  parameters: {
    type: 'object' as const,
    properties: {
      query: { type: 'string' as const, description: 'User query to search for.' },
      top_k: { type: 'integer' as const, minimum: 1, maximum: 10, default: 10 },
      lang: { type: 'string' as const, default: 'en' },
      timeout_ms: { type: 'integer' as const, default: 15000 }
    },
    required: ['query'],
  },
};

