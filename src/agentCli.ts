#!/usr/bin/env node
import * as readline from 'readline';
import { runAgent } from './agent/graph';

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
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    console.log('🔍 Ask me a query:');
    rl.question('', (answer) => { rl.close(); resolve(answer.trim()); });
  });
}

async function main() {
  const args = parseArgs(process.argv);
  const queryFromPositional = args._.join(' ').trim();
  const interactive = Boolean(args.interactive || args.i);
  let query = (args.query as string) || queryFromPositional;
  if ((interactive || !query) && process.stdin.isTTY) query = await askQuery();
  if (!query) {
    console.error('Usage: agent [--interactive] | --query="your question" [--k=10] [--lang=en] [--max_attempts=3] [--quality=0.65] [--json]');
    process.exit(1);
  }

  const k = toInt(args.k ?? args.top_k, 10);
  const lang = (args.lang as string) || 'en';
  const max_attempts = toInt(args.max_attempts, 3);
  const threshold = Number.isFinite(parseFloat(args.quality)) ? parseFloat(args.quality) : 0.65;
  const asJson = Boolean(args.json);

  const start = Date.now();
  const final = await runAgent({ userQuery: query, k, lang, maxAttempts: max_attempts }, { qualityThreshold: threshold });
  const duration = Date.now() - start;

  if (asJson) {
    console.log(JSON.stringify({
      query,
      searchTerms: final.searchTerms,
      selectedUrls: final.selectedUrls,
      quality: final.quality,
      synthesis: final.synthesis,
      meta: { duration_ms: duration }
    }, null, 2));
  } else {
    console.log(`\n✅ Completed in ${duration}ms`);
    console.log(`📌 Terms: ${final.searchTerms.slice(0, 5).join(' | ')}`);
    console.log(`🔗 URLs:`);
    final.selectedUrls.forEach((u, i) => console.log(`  ${i + 1}. ${u}`));
    console.log(`\n📈 Quality: ${(final.quality?.score ?? 0).toFixed(2)} - ${final.quality?.reason || ''}`);
    console.log('\n— Synthesis —');
    console.log(final.synthesis || '(no output)');
  }
}

main().catch(err => { console.error('Error:', err); process.exit(1); });

//This is a test section to test FileOps Library

let test = "Test File Ops Library";

console.log(test);