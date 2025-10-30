#!/usr/bin/env node
import { browser_search_and_extract } from './index';
import * as readline from 'readline';

function parseArgs(argv: string[]) {
  const args: Record<string, any> = { _: [] };
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const [key, val] = token.replace(/^--/, '').split('=');
      args[key] = val === undefined ? true : val;
    } else {
      args._.push(token);
    }
  }
  return args;
}

function toInt(value: any, def: number): number {
  const n = parseInt(String(value), 10);
  return Number.isFinite(n) ? n : def;
}

function askQuery(): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise(resolve => {
    console.log('🔍 Ask me a query:');
    rl.question('', (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  const args = parseArgs(process.argv);
  
  const queryFromPositional = args._.join(' ').trim();
  let query = (args.query as string) || queryFromPositional;
  
  if (!query && process.stdin.isTTY) {
    query = await askQuery();
  }
  
  if (!query) {
    console.error('Usage: browser-tool --query="your query" [--top_k=10] [--lang=en] [--timeout_ms=15000] [--json]');
    process.exit(1);
  }

  const top_k = toInt(args.top_k ?? args.k, 10);
  const lang = (args.lang as string) || 'en';
  const timeout_ms = toInt(args.timeout_ms ?? args.t, 15000);
  const asJson = Boolean(args.json);

  console.log(`\n🔍 Searching for: "${query}"`);
  console.log('⏳ Please wait...\n');
  
  const result = await browser_search_and_extract({ query, top_k, lang, timeout_ms });

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`\n✅ Search completed!`);
    console.log(`📊 Engine: ${result.meta.engine}`);
    console.log(`⏱️  Duration: ${result.meta.duration_ms}ms`);
    console.log(`📰 Results: ${result.results.length}\n`);
    console.log('='.repeat(80));
    for (const r of result.results) {
      console.log(`\n${r.rank}. ${r.title}`);
      console.log(`   🔗 ${r.url}`);
      if (r.serp_snippet) console.log(`   📄 Snippet: ${r.serp_snippet}`);
      if (r.extracted_summary) console.log(`   💡 Summary: ${r.extracted_summary.slice(0, 200)}${r.extracted_summary.length > 200 ? '...' : ''}`);
      console.log(`   📏 Words: ${r.word_count}`);
    }
  }
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
