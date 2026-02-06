import { reporter } from '../utils/testReporter.js';
import { measureTime, assertTrue, assertArray, assertNumber, assertEqual } from '../utils/testHelpers.js';
import { generateEmbedding, generateEmbeddingsBatch, validateEmbedding } from '../../shared/utils/embeddings.js';
import TEST_CONFIG, { withTimeout } from '../testConfig.js';
import { config } from '../../shared/config.js';

const runTest = async (testName, testFn) => {
  const { result, duration } = await measureTime(testFn);
  reporter.reportTest(testName, true, duration);
  return result;
};

const runEmbeddingsTests = async () => {
  reporter.startSuite('04-embeddings.test.js - OpenRouter/LangChain Integration');
  
  let testEmbedding = null;
  
  // Test 1: Generate single embedding
  try {
    const testText = 'Machine learning is a subset of artificial intelligence.';
    await runTest('Generate single embedding via OpenRouter', async () => {
      const embedding = await withTimeout(
        generateEmbedding(testText),
        TEST_CONFIG.timeouts.embedding,
        'Generate embedding'
      );
      testEmbedding = embedding;
      assertArray(embedding, 'Embedding should be an array');
      assertEqual(embedding.length, TEST_CONFIG.expectedDimensions, 
        `Should have ${TEST_CONFIG.expectedDimensions} dimensions`);
      assertTrue(validateEmbedding(embedding), 'Should be valid embedding');
    });
  } catch (error) {
    reporter.reportTest('Generate single embedding via OpenRouter', false, 0, error);
    throw error;
  }
  
  // Test 2: Validate embedding values
  try {
    await runTest('Validate embedding values are numbers', () => {
      assertTrue(testEmbedding !== null, 'Should have test embedding');
      assertTrue(testEmbedding.every(n => typeof n === 'number'), 
        'All values should be numbers');
      assertTrue(testEmbedding.every(n => !isNaN(n)), 
        'No values should be NaN');
      assertTrue(testEmbedding.every(n => n >= -1 && n <= 1), 
        'Values should be normalized between -1 and 1');
    });
  } catch (error) {
    reporter.reportTest('Validate embedding values are numbers', false, 0, error);
    throw error;
  }
  
  // Test 3: Generate batch embeddings
  try {
    const texts = [
      'Machine learning overview',
      'Deep learning neural networks',
      'Natural language processing'
    ];
    await runTest('Generate batch embeddings', async () => {
      const embeddings = await withTimeout(
        generateEmbeddingsBatch(texts, 3),
        TEST_CONFIG.timeouts.embedding * 2,
        'Generate batch embeddings'
      );
      assertArray(embeddings, 'Batch result should be an array');
      assertEqual(embeddings.length, texts.length, 
        'Should return embedding for each text');
      embeddings.forEach((emb, i) => {
        assertArray(emb, `Embedding ${i} should be an array`);
        assertEqual(emb.length, TEST_CONFIG.expectedDimensions, 
          `Embedding ${i} should have correct dimensions`);
      });
    });
  } catch (error) {
    reporter.reportTest('Generate batch embeddings', false, 0, error);
    throw error;
  }
  
  // Test 4: Similar texts have similar embeddings
  try {
    await runTest('Similar texts produce similar embeddings', async () => {
      const text1 = 'Machine learning is amazing';
      const text2 = 'Machine learning is great';
      const text3 = 'The weather is nice today'; // Different topic
      
      const emb1 = await generateEmbedding(text1);
      const emb2 = await generateEmbedding(text2);
      const emb3 = await generateEmbedding(text3);
      
      // Calculate cosine similarities
      const similarity12 = cosineSimilarity(emb1, emb2);
      const similarity13 = cosineSimilarity(emb1, emb3);
      
      assertTrue(similarity12 > 0.8, 
        `Similar texts should have high similarity (${similarity12.toFixed(3)})`);
      assertTrue(similarity12 > similarity13, 
        'Similar texts should be more similar than different texts');
    });
  } catch (error) {
    reporter.reportTest('Similar texts produce similar embeddings', false, 0, error);
    throw error;
  }
  
  // Test 5: Handle long text
  try {
    await runTest('Handle long text input', async () => {
      const longText = 'Machine learning '.repeat(100); // ~1500 characters
      const embedding = await withTimeout(
        generateEmbedding(longText),
        TEST_CONFIG.timeouts.embedding,
        'Generate embedding for long text'
      );
      assertArray(embedding, 'Should handle long text');
      assertEqual(embedding.length, TEST_CONFIG.expectedDimensions, 
        'Should have correct dimensions for long text');
    });
  } catch (error) {
    reporter.reportTest('Handle long text input', false, 0, error);
    throw error;
  }
  
  console.log('  ✅ All embedding tests passed!');
  console.log(`  📊 Using model: ${config.openrouter.embeddingModel}`);
};

// Helper function to calculate cosine similarity
function cosineSimilarity(vecA, vecB) {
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

export default runEmbeddingsTests;
export { runEmbeddingsTests };
