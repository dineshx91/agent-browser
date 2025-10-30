import { browser_search_and_extract } from './src/index';

/**
 * This is where you write your queries!
 * 
 * Simply change the "query" field below to search for anything you want.
 */

async function testQuery() {
  try {
    console.log('🔍 Starting search...\n');
    
    const result = await browser_search_and_extract({
      query: 'artificial intelligence trends 2025',  // 👈 Change this to your query
      top_k: 5,                                          // Get top 5 results
      engine_preference: ['google', 'bing', 'duckduckgo']  // Fallback order
    });

    console.log(`\n✅ Search completed!\n`);
    console.log(`Engine: ${result.meta.engine}`);
    console.log(`Duration: ${result.meta.duration_ms}ms`);
    console.log(`Found ${result.results.length} results\n`);
    console.log('=' .repeat(80));
    
    // Display each result
    result.results.forEach((r, idx) => {
      console.log(`\n${r.rank}. ${r.title}`);
      console.log(`   🔗 ${r.url}`);
      
      if (r.serp_snippet) {
        console.log(`   📄 Snippet: ${r.serp_snippet}`);
      }
      
      if (r.extracted_summary) {
        console.log(`   💡 Summary: ${r.extracted_summary.substring(0, 200)}${r.extracted_summary.length > 200 ? '...' : ''}`);
      }
      
      console.log(`   📏 Words: ${r.word_count}`);
    });
    
  } catch (error) {
    console.error('❌ Error occurred:', error);
    process.exit(1);
  }
}

// Run the test
testQuery();

