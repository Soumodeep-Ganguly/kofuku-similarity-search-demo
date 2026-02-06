import { promises as fs } from 'fs';
import { join } from 'path';
import { reporter } from '../utils/testReporter.js';
import { measureTime, assertTrue, assertExists, getDocumentsPath } from '../utils/testHelpers.js';
import { Document, connectDB, disconnectDB } from '../../shared/models/Document.js';
import { parseDocument, cleanText, detectFileType } from '../../shared/utils/fileParser.js';
import { generateEmbedding } from '../../shared/utils/embeddings.js';
import { extractAllKeywords } from '../../shared/utils/keywords.js';
import TEST_CONFIG, { withTimeout } from '../testConfig.js';

const runTest = async (testName, testFn) => {
  const { result, duration } = await measureTime(testFn);
  reporter.reportTest(testName, true, duration);
  return result;
};

const runE2ETests = async () => {
  reporter.startSuite('08-e2e.test.js - End-to-End Workflow');
  
  const startTime = Date.now();
  
  // Connect to database
  await connectDB();
  
  // Step 1: Clear test database
  try {
    await runTest('Clear test database', async () => {
      const result = await Document.deleteMany({
        filename: { $regex: `^${TEST_CONFIG.testData.testDocumentPrefix}` }
      });
      assertTrue(result.acknowledged, 'Should acknowledge delete');
    });
  } catch (error) {
    reporter.reportTest('Clear test database', false, 0, error);
    throw error;
  }
  
  // Step 2: Index all sample documents
  const documentsPath = getDocumentsPath();
  const files = await fs.readdir(documentsPath);
  const supportedFiles = files.filter(f => 
    f.endsWith('.txt') || f.endsWith('.pdf') || f.endsWith('.docx')
  ).slice(0, 3); // Limit to 3 files for E2E test
  
  if (supportedFiles.length === 0) {
    reporter.reportSkip('E2E test', 'No supported files found');
    await disconnectDB();
    return;
  }
  
  try {
    await runTest(`Index ${supportedFiles.length} sample documents`, async () => {
      for (const file of supportedFiles) {
        const filePath = join(documentsPath, file);
        const fileType = detectFileType(file);
        
        const buffer = await fs.readFile(filePath);
        const { text } = await parseDocument(buffer, fileType);
        const cleanedText = cleanText(text);
        
        const embedding = await withTimeout(
          generateEmbedding(cleanedText.slice(0, 8000)),
          TEST_CONFIG.timeouts.embedding,
          `Generate embedding for ${file}`
        );
        
        const keywords = extractAllKeywords(cleanedText, 30);
        
        const doc = new Document({
          filename: `${TEST_CONFIG.testData.testDocumentPrefix}${file}`,
          filepath: filePath,
          fileType,
          content: cleanedText,
          contentLength: cleanedText.length,
          keywords,
          embedding,
          metadata: {
            title: file,
            fileSize: buffer.length,
            lastModified: new Date()
          }
        });
        
        await doc.save();
      }
      
      // Verify documents were saved
      const count = await Document.countDocuments({
        filename: { $regex: `^${TEST_CONFIG.testData.testDocumentPrefix}` }
      });
      assertTrue(count === supportedFiles.length, 
        `Should have ${supportedFiles.length} indexed documents`);
    });
  } catch (error) {
    reporter.reportTest('Index sample documents', false, 0, error);
    throw error;
  }
  
  // Step 3: Search with multiple queries
  const testQueries = [
    'machine learning',
    'financial report',
    'system documentation'
  ];
  
  for (const query of testQueries) {
    try {
      await runTest(`Search: "${query}"`, async () => {
        const queryEmbedding = await withTimeout(
          generateEmbedding(query),
          TEST_CONFIG.timeouts.embedding,
          'Generate query embedding'
        );
        
        const documents = await Document.find({ 
          filename: { $regex: `^${TEST_CONFIG.testData.testDocumentPrefix}` },
          embedding: { $exists: true } 
        }).lean();
        
        assertTrue(documents.length > 0, 'Should have documents to search');
        
        const results = documents.map(doc => ({
          ...doc,
          similarity: calculateCosineSimilarity(queryEmbedding, doc.embedding)
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 3);
        
        assertTrue(results.length > 0, 'Should return search results');
        assertTrue(results[0].similarity > 0, 'Top result should have positive similarity');
        
        // Verify results are sorted
        for (let i = 1; i < results.length; i++) {
          assertTrue(
            results[i - 1].similarity >= results[i].similarity,
            'Results should be sorted by similarity'
          );
        }
      });
    } catch (error) {
      reporter.reportTest(`Search: "${query}"`, false, 0, error);
      throw error;
    }
  }
  
  // Step 4: Verify results make semantic sense
  try {
    await runTest('Verify semantic relevance of results', async () => {
      // Search for "machine learning"
      const mlQuery = 'machine learning artificial intelligence';
      const mlEmbedding = await generateEmbedding(mlQuery);
      
      const documents = await Document.find({ 
        filename: { $regex: `^${TEST_CONFIG.testData.testDocumentPrefix}` }
      }).lean();
      
      const results = documents.map(doc => ({
        ...doc,
        similarity: calculateCosineSimilarity(mlEmbedding, doc.embedding)
      })).sort((a, b) => b.similarity - a.similarity);
      
      // The tech overview document should have higher similarity
      const techDoc = results.find(r => r.filename.includes('tech'));
      const reportDoc = results.find(r => r.filename.includes('report'));
      
      if (techDoc && reportDoc) {
        assertTrue(
          techDoc.similarity >= reportDoc.similarity * 0.8,
          'Tech document should have comparable or higher similarity for ML query'
        );
      }
    });
  } catch (error) {
    reporter.reportTest('Verify semantic relevance', false, 0, error);
    throw error;
  }
  
  // Step 5: Cleanup test data
  try {
    await runTest('Cleanup test data', async () => {
      const result = await Document.deleteMany({
        filename: { $regex: `^${TEST_CONFIG.testData.testDocumentPrefix}` }
      });
      assertTrue(result.deletedCount >= supportedFiles.length, 
        'Should delete all test documents');
    });
  } catch (error) {
    reporter.reportTest('Cleanup test data', false, 0, error);
    throw error;
  }
  
  await disconnectDB();
  
  const totalDuration = Date.now() - startTime;
  console.log('  ✅ End-to-end test completed successfully!');
  console.log(`  ⏱️  Total E2E duration: ${(totalDuration / 1000).toFixed(1)}s`);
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

export default runE2ETests;
export { runE2ETests };
