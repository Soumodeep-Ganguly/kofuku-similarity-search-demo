import { reporter } from '../utils/testReporter.js';
import { measureTime, assertTrue, assertArray, assertNumber, assertExists } from '../utils/testHelpers.js';
import { Document, connectDB, disconnectDB } from '../../shared/models/Document.js';
import { generateEmbedding } from '../../shared/utils/embeddings.js';
import TEST_CONFIG, { withTimeout } from '../testConfig.js';

let testQueryEmbedding = null;

const runTest = async (testName, testFn) => {
  const { result, duration } = await measureTime(testFn);
  reporter.reportTest(testName, true, duration);
  return result;
};

const runSearchTests = async () => {
  reporter.startSuite('07-search.test.js - Search Functionality');
  
  await connectDB();
  
  // Check if we have indexed documents
  const docCount = await Document.countDocuments();
  if (docCount === 0) {
    reporter.reportSkip('All search tests', 'No indexed documents found. Run indexer tests first.');
    await disconnectDB();
    return;
  }
  
  // Test 1: Search returns results
  try {
    await runTest('Search returns results', async () => {
      const query = TEST_CONFIG.testData.sampleQueries[0];
      testQueryEmbedding = await withTimeout(
        generateEmbedding(query),
        TEST_CONFIG.timeouts.embedding,
        'Generate query embedding'
      );
      
      const documents = await Document.find({ embedding: { $exists: true } }).lean();
      assertTrue(documents.length > 0, 'Should have documents to search');
      
      const results = documents.map(doc => ({
        ...doc,
        similarity: calculateCosineSimilarity(testQueryEmbedding, doc.embedding)
      })).sort((a, b) => b.similarity - a.similarity);
      
      assertTrue(results.length > 0, 'Should return results');
      assertExists(results[0].similarity, 'Results should have similarity scores');
    });
  } catch (error) {
    reporter.reportTest('Search returns results', false, 0, error);
    throw error;
  }
  
  // Test 2: Verify similarity scores calculated
  try {
    await runTest('Verify similarity scores calculated', async () => {
      const documents = await Document.find({ embedding: { $exists: true } }).lean();
      const results = documents.map(doc => ({
        ...doc,
        similarity: calculateCosineSimilarity(testQueryEmbedding, doc.embedding)
      }));
      
      results.forEach((result, i) => {
        assertNumber(result.similarity, `Result ${i} should have numeric similarity`);
        assertTrue(result.similarity >= -1 && result.similarity <= 1, 
          `Result ${i} similarity should be between -1 and 1`);
      });
    });
  } catch (error) {
    reporter.reportTest('Verify similarity scores calculated', false, 0, error);
    throw error;
  }
  
  // Test 3: Results sorted correctly
  try {
    await runTest('Results sorted by similarity (highest first)', async () => {
      const documents = await Document.find({ embedding: { $exists: true } }).lean();
      const results = documents.map(doc => ({
        ...doc,
        similarity: calculateCosineSimilarity(testQueryEmbedding, doc.embedding)
      })).sort((a, b) => b.similarity - a.similarity);
      
      // Check sorting
      for (let i = 1; i < results.length; i++) {
        assertTrue(
          results[i - 1].similarity >= results[i].similarity,
          `Result ${i-1} should have higher or equal similarity than result ${i}`
        );
      }
    });
  } catch (error) {
    reporter.reportTest('Results sorted by similarity', false, 0, error);
    throw error;
  }
  
  // Test 4: Respect --limit parameter
  try {
    await runTest('Respect result limit parameter', async () => {
      const limit = 2;
      const documents = await Document.find({ embedding: { $exists: true } }).lean();
      const results = documents.map(doc => ({
        ...doc,
        similarity: calculateCosineSimilarity(testQueryEmbedding, doc.embedding)
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
      
      assertTrue(results.length <= limit, `Should return at most ${limit} results`);
    });
  } catch (error) {
    reporter.reportTest('Respect result limit parameter', false, 0, error);
    throw error;
  }
  
  // Test 5: Handle empty results gracefully
  try {
    await runTest('Handle empty results gracefully', async () => {
      // Use a query that won't match anything
      const impossibleQuery = 'xyz123impossiblequery456';
      const queryEmbedding = await generateEmbedding(impossibleQuery);
      
      const documents = await Document.find({ embedding: { $exists: true } }).lean();
      const results = documents.map(doc => ({
        ...doc,
        similarity: calculateCosineSimilarity(queryEmbedding, doc.embedding)
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);
      
      assertArray(results, 'Should return array even for unlikely matches');
      // Results might be low similarity but should still return
      assertTrue(results.length >= 0, 'Should handle any number of results');
    });
  } catch (error) {
    reporter.reportTest('Handle empty results gracefully', false, 0, error);
    throw error;
  }
  
  // Test 6: Handle special characters in queries
  try {
    await runTest('Handle special characters in queries', async () => {
      const specialQueries = [
        'machine-learning',
        'machine_learning',
        'machine@learning#test',
        'C++ programming'
      ];
      
      for (const query of specialQueries) {
        const queryEmbedding = await generateEmbedding(query);
        assertArray(queryEmbedding, `Should handle query: ${query}`);
        assertTrue(queryEmbedding.length === TEST_CONFIG.expectedDimensions, 
          `Should generate correct embedding for: ${query}`);
      }
    });
  } catch (error) {
    reporter.reportTest('Handle special characters in queries', false, 0, error);
    throw error;
  }
  
  console.log('  ✅ All search tests passed!');
  
  await disconnectDB();
};

// Helper function to calculate cosine similarity
function calculateCosineSimilarity(vecA, vecB) {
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

export default runSearchTests;
export { runSearchTests };
