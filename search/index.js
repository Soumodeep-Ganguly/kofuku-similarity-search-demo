import { config } from '../shared/config.js';
import { Document, connectDB, disconnectDB } from '../shared/models/Document.js';
import { generateEmbedding } from '../shared/utils/embeddings.js';
import { Command } from 'commander';

const program = new Command();

program
  .argument('<query>', 'Search query text')
  .option('-n, --limit <number>', 'Number of results to show', config.search.defaultResultsCount)
  .option('-k, --keywords', 'Show keywords in results', false)
  .option('-c, --content', 'Show full content preview', false)
  .parse();

const options = program.opts();
const query = program.args[0];

class DocumentSearcher {
  constructor(query, limit) {
    this.query = query;
    this.limit = parseInt(limit, 10);
  }

  async search() {
    console.log(`\n🔍 Searching for: "${this.query}"`);
    console.log(`📊 Requesting top ${this.limit} results...\n`);

    try {
      console.log('🤖 Generating query embedding...');
      const queryEmbedding = await generateEmbedding(this.query);

      console.log('📚 Retrieving documents from database...');
      const documents = await Document.find({ embedding: { $exists: true } }).lean();

      if (documents.length === 0) {
        console.log('⚠️  No documents found in the database. Please run the indexer first.');
        return [];
      }

      console.log(`🧮 Calculating similarity for ${documents.length} documents...`);

      const results = documents
        .map(doc => ({
          ...doc,
          similarity: this.calculateCosineSimilarity(queryEmbedding, doc.embedding)
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, this.limit);

      return results;

    } catch (error) {
      console.error(`❌ Search failed: ${error.message}`);
      throw error;
    }
  }

  calculateCosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  formatSimilarity(score) {
    const percentage = (score * 100).toFixed(2);
    let color;

    if (score >= 0.9) color = '🟢';
    else if (score >= 0.7) color = '🟡';
    else if (score >= 0.5) color = '🟠';
    else color = '🔴';

    return `${color} ${percentage}%`;
  }

  displayResults(results) {
    if (results.length === 0) {
      console.log('❌ No matching documents found.');
      return;
    }

    console.log('='.repeat(80));
    console.log(`📋 SEARCH RESULTS (${results.length} documents found)`);
    console.log('='.repeat(80));

    results.forEach((doc, index) => {
      console.log(`\n${index + 1}. ${doc.filename}`);
      console.log(`   📄 File Type: ${doc.fileType.toUpperCase()}`);
      console.log(`   🎯 Similarity: ${this.formatSimilarity(doc.similarity)}`);
      console.log(`   📏 Content Length: ${doc.contentLength.toLocaleString()} characters`);

      if (options.keywords && doc.keywords && doc.keywords.length > 0) {
        console.log(`   🏷️  Keywords: ${doc.keywords.slice(0, 10).join(', ')}`);
      }

      if (doc.metadata?.title) {
        console.log(`   📌 Title: ${doc.metadata.title}`);
      }

      if (options.content) {
        const preview = doc.content.substring(0, 300);
        console.log(`   📝 Preview: ${preview}${doc.content.length > 300 ? '...' : ''}`);
      } else {
        const preview = doc.content.substring(0, 150);
        console.log(`   📝 Preview: ${preview}${doc.content.length > 150 ? '...' : ''}`);
      }

      console.log(`   📁 Path: ${doc.filepath}`);
      console.log('-'.repeat(80));
    });

    console.log(`\n✅ Found ${results.length} most similar document(s) to your query.`);
    console.log(`📝 Query: "${this.query}"`);
  }

  async run() {
    if (!this.query || this.query.trim().length === 0) {
      console.error('❌ Error: Please provide a search query');
      process.exit(1);
    }

    const startTime = Date.now();

    try {
      const results = await this.search();
      this.displayResults(results);

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`\n⏱️  Search completed in ${duration}s`);

    } catch (error) {
      console.error('\n❌ Search operation failed:', error.message);
      process.exit(1);
    }
  }
}

async function main() {
  if (!query) {
    console.error('❌ Error: Search query is required');
    console.log('\nUsage: node search/index.js "your search query" [options]');
    console.log('\nOptions:');
    console.log('  -n, --limit <number>   Number of results (default: 5)');
    console.log('  -k, --keywords         Show keywords in results');
    console.log('  -c, --content          Show full content preview');
    process.exit(1);
  }

  await connectDB();

  const searcher = new DocumentSearcher(query, options.limit);
  await searcher.run();

  await disconnectDB();
  process.exit(0);
}

main();
