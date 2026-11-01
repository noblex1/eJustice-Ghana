#!/usr/bin/env node
/**
 * Test script to verify NewsAPI is working with your API key.
 * Run: node test-news-api.mjs
 */

import { readFileSync } from 'fs';

// Load .env.local
try {
  const envContent = readFileSync('.env.local', 'utf-8');
  const envVars = {};
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      envVars[match[1].trim()] = match[2].trim();
    }
  });
  
  const API_KEY = envVars.NEWS_API_KEY;
  
  if (!API_KEY) {
    console.error('❌ NEWS_API_KEY not found in .env.local');
    process.exit(1);
  }
  
  console.log('✓ NEWS_API_KEY found in .env.local');
  console.log('✓ Testing NewsAPI connection...\n');
  
  // Test 1: Ghana top headlines
  console.log('Test 1: Ghana top headlines...');
  const url1 = `https://newsapi.org/v2/top-headlines?country=gh&pageSize=10&apiKey=${API_KEY}`;
  
  const res1 = await fetch(url1);
  const data1 = await res1.json();
  
  if (data1.status === 'ok') {
    console.log(`✓ Status: OK`);
    console.log(`✓ Total results: ${data1.totalResults}`);
    console.log(`✓ Articles returned: ${data1.articles?.length || 0}`);
    
    if (data1.articles && data1.articles.length > 0) {
      console.log(`\n  First article:`);
      console.log(`  - Title: "${data1.articles[0].title}"`);
      console.log(`  - Source: ${data1.articles[0].source?.name || 'Unknown'}`);
      console.log(`  - Has image: ${data1.articles[0].urlToImage ? 'YES' : 'NO'}`);
      if (data1.articles[0].urlToImage) {
        console.log(`  - Image URL: ${data1.articles[0].urlToImage}`);
      }
    }
  } else {
    console.error('❌ Failed:', data1.message || data1.status);
    if (data1.code) console.error(`   Code: ${data1.code}`);
  }
  
  // Test 2: Everything search (more flexible)
  console.log('\n\nTest 2: General "Ghana" search (everything endpoint)...');
  const url2 = `https://newsapi.org/v2/everything?q=Ghana&language=en&sortBy=publishedAt&pageSize=10&apiKey=${API_KEY}`;
  
  const res2 = await fetch(url2);
  const data2 = await res2.json();
  
  if (data2.status === 'ok') {
    console.log(`✓ Status: OK`);
    console.log(`✓ Total results: ${data2.totalResults}`);
    console.log(`✓ Articles returned: ${data2.articles?.length || 0}`);
    
    if (data2.articles && data2.articles.length > 0) {
      console.log(`\n  Sample articles:`);
      data2.articles.slice(0, 3).forEach((article, i) => {
        console.log(`\n  ${i + 1}. "${article.title}"`);
        console.log(`     Source: ${article.source?.name || 'Unknown'}`);
        console.log(`     Image: ${article.urlToImage ? 'YES ✓' : 'NO ✗'}`);
      });
    }
  } else {
    console.error('❌ Failed:', data2.message || data2.status);
    if (data2.code) console.error(`   Code: ${data2.code}`);
  }
  
  console.log('\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Summary:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  if (data1.status === 'ok' || data2.status === 'ok') {
    console.log('✓ NewsAPI is working!');
    
    const hasImages = (data1.articles?.some(a => a.urlToImage) || data2.articles?.some(a => a.urlToImage));
    if (hasImages) {
      console.log('✓ Images are available in the feed');
    } else {
      console.log('⚠️  No images in the current results (this is normal for some news sources)');
    }
    
    console.log('\nNext steps:');
    console.log('1. Clear Next.js cache: Remove-Item -Recurse -Force .next');
    console.log('2. Restart dev server: npm run dev');
    console.log('3. Visit /news page to see live headlines');
  } else {
    console.error('❌ NewsAPI is not working properly. Check your API key.');
  }
  
} catch (err) {
  console.error('❌ Error:', err.message);
  process.exit(1);
}
