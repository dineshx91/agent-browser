# Browser Tool with Playwright

A robust web search and extraction tool using Playwright that searches Google and extracts summaries from top results. Designed for integration with AI agents.

## Features

- **Google search**: Uses Google SERP
- **Automatic extraction**: Scrapes and summarizes web pages
- **Agent-ready**: Structured output for AI agent integration
- **Concurrent crawling**: Fast parallel page extraction

## Installation

```bash
# Install dependencies (creates virtual node_modules in project directory)
npm install

# Install Playwright browsers
npx playwright install chromium
```

## Quick Start

### Interactive Mode (Recommended)
Just run the CLI without arguments - it will ask you for a query:

```bash
npm run cli
# or
npx ts-node src/cli.ts
```

You'll see:
```
🔍 Ask me a query:
```

Then type your search query and press Enter!

### Non-Interactive Mode
Pass your query directly:

```bash
npm run cli -- "artificial intelligence trends 2025"
# or with compiled version:
node dist/cli.js "artificial intelligence trends 2025"
```

### With Options
```bash
npm run cli -- --query "best Python libraries" --top_k=5 --json
```

### LangGraph-style Agent (Iterative Research)

```bash
npm run agent -- --query "AI trends 2025" --k=10 --lang=en --max_attempts=3 --quality=0.65 --json
```

Outputs a synthesized answer, selected URLs, quality score, and intermediate terms.

## Usage (Programmatic)

```typescript
import { browser_search_and_extract } from './src/index';

const result = await browser_search_and_extract({
  query: 'best vector databases 2025',
  top_k: 10
});

console.log(`Engine used: ${result.meta.engine}`);
console.log(`Results: ${result.results.length}`);
```

## API

### `browser_search_and_extract(input: ToolInput): Promise<ToolResult>`

#### Input Parameters

- `query` (string, **required**): Search query
- `top_k` (number, default: 10): Number of results (1-10)
- `lang` (string, default: 'en'): Language code
- `timeout_ms` (number, default: 15000): Timeout per page

#### Output

```typescript
{
  query: string;
  results: Array<{
    rank: number;
    title: string;
    url: string;
    serp_snippet?: string;
    extracted_summary: string;
    word_count: number;
  }>;
  meta: {
    engine: string; // 'google'
    fetched_at: string;
    duration_ms: number;
    errors: string[];
  };
}
```

## Architecture

```
src/
├── search.ts      # SERP fetching (Google)
├── extract.ts     # Page extraction & summarization
├── index.ts       # Main tool API
└── agentTool.ts   # Agent tool definition schema

Agent additions:

```
src/agent/
├── state.ts            # AgentState and schema (zod)
├── graph.ts            # Orchestration with quality loop
└── nodes/
    ├── planTerms.ts    # Generate/refine search terms
    ├── webSearch.ts    # Fetch SERP
    ├── rankUrls.ts     # Select URLs to extract
    ├── extract.ts      # Extract plaintext
    ├── quality.ts      # Score coverage/credibility
    └── synthesize.ts   # Produce final answer
```
```

## Development

```bash
# Build TypeScript
npm run build

# Run in development
npm run cli -- "your query"

# Run agent
npm run ts-node -- src/agentCli.ts --query "your question"
```

## Notes

- Uses headless Chromium
- Default concurrency: 4 pages
- Boilerplate removal & summary generation included
- Agent uses configurable model via env `LLM_PROVIDER`, `MODEL_NAME` (defaults to OpenAI `gpt-4o-mini`).

## License

MIT

