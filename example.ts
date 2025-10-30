import { browser_search_and_extract } from './src/index';

async function main() {
  try {
    console.log('🔍 Searching for: "best vector databases 2025"\n');
    
    const result = await browser_search_and_extract({
      query: 'best vector databases 2025',
      top_k: 5,
      engine_preference: ['google', 'bing', 'duckduckgo']
    });

    console.log(`✅ Engine used: ${result.meta.engine}`);
    console.log(`⏱️  Duration: ${result.meta.duration_ms}ms`);
    console.log(`📊 Results: ${result.results.length}\n`);

    result.results.forEach(r => {
      console.log(`${r.rank}. ${r.title}`);
      console.log(`   🔗 ${r.url}`);
      console.log(`   📝 Summary: ${r.extracted_summary.substring(0, 150)}...`);
      console.log(`   📏 Word count: ${r.word_count}\n`);
    });
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

main();

