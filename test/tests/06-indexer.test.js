import { promises as fs } from 'fs';
import { join } from 'path';
import { reporter } from '../utils/testReporter.js';
import { measureTime, assertTrue, assertExists, getDocumentsPath } from '../utils/testHelpers.js';
import { Document, connectDB, disconnectDB } from '../../shared/models/Document.js';
import { parseDocument, cleanText, detectFileType } from '../../shared/utils/fileParser.js';
import { generateEmbedding } from '../../shared/utils/embeddings.js';
import { extractAllKeywords } from '../../shared/utils/keywords.js';
import TEST_CONFIG, { withTimeout } from '../testConfig.js';
import { config } from '../../shared/config.js';

const runTest = async (testName, testFn) => {
  const { result, duration } = await measureTime(testFn);
  reporter.reportTest(testName, true, duration);
  return result;
};

const runIndexerTests = async () => {
  reporter.startSuite('06-indexer.test.js - Document Indexing');
  
  await connectDB();
  
  const documentsPath = getDocumentsPath();
  const files = await fs.readdir(documentsPath);
  const txtFile = files.find(f => f.endsWith('.txt'));
  
  if (!txtFile) {
    reporter.reportSkip('All indexer tests', 'No TXT files available for testing');
    await disconnectDB();
    return;
  }
  
  const testFilePath = join(documentsPath, txtFile);
  const testFileName = `${TEST_CONFIG.testData.testDocumentPrefix}${txtFile}`;
  
  // Test 1: Index single document
  try {
    await runTest(`Index single document (${txtFile})`, async () => {
      const buffer = await fs.readFile(testFilePath);
      const fileType = detectFileType(txtFile);
      
      const { text } = await parseDocument(buffer, fileType);
      const cleanedText = cleanText(text);
      
      // Generate embedding
      const embedding = await withTimeout(
        generateEmbedding(cleanedText.slice(0, 8000)),
        TEST_CONFIG.timeouts.embedding,
        'Generate embedding'
      );
      
      // Extract keywords
      const keywords = extractAllKeywords(cleanedText, 30);
      
      // Create document
      const doc = new Document({
        filename: testFileName,
        filepath: testFilePath,
        fileType,
        content: cleanedText,
        contentLength: cleanedText.length,
        keywords,
        embedding,
        metadata: {
          title: txtFile,
          fileSize: buffer.length,
          lastModified: new Date()
        }
      });
      
      const saved = await doc.save();
      assertExists(saved._id, 'Document should be saved');
      assertTrue(saved.embedding.length === config.openrouter.embeddingDimensions, 
        'Should have correct embedding dimensions');
      assertTrue(saved.keywords.length > 0, 'Should have keywords');
    });
  } catch (error) {
    reporter.reportTest('Index single document', false, 0, error);
    throw error;
  }
  
  // Test 2: Verify document stored with embedding
  try {
    await runTest('Verify document stored with embedding', async () => {
      const doc = await Document.findOne({ filename: testFileName });
      assertExists(doc, 'Should find indexed document');
      assertTrue(doc.embedding.length === config.openrouter.embeddingDimensions, 
        'Should have embedding');
      assertTrue(doc.keywords.length > 0, 'Should have keywords');
      assertTrue(doc.content.length > 0, 'Should have content');
    });
  } catch (error) {
    reporter.reportTest('Verify document stored with embedding', false, 0, error);
    throw error;
  }
  
  // Test 3: Test incremental indexing (skip unchanged)
  try {
    await runTest('Test incremental indexing (skip unchanged)', async () => {
      const existingDoc = await Document.findOne({ filename: testFileName });
      assertExists(existingDoc, 'Should find existing document');
      
      // Simulate checking if file should be processed
      const stats = await fs.stat(testFilePath);
      const shouldProcess = stats.mtime > existingDoc.metadata.lastModified;
      
      assertTrue(!shouldProcess, 'Should skip unchanged file');
    });
  } catch (error) {
    reporter.reportTest('Test incremental indexing', false, 0, error);
    throw error;
  }
  
  // Test 4: Force reindex
  try {
    await runTest('Force reindex document', async () => {
      const existingDoc = await Document.findOne({ filename: testFileName });
      const originalId = existingDoc._id;
      
      // Reindex (update)
      const newContent = existingDoc.content + ' Updated content';
      const newEmbedding = await withTimeout(
        generateEmbedding(newContent.slice(0, 8000)),
        TEST_CONFIG.timeouts.embedding,
        'Generate new embedding'
      );
      
      const updated = await Document.findByIdAndUpdate(
        originalId,
        { 
          content: newContent,
          embedding: newEmbedding,
          'metadata.processedAt': new Date()
        },
        { new: true }
      );
      
      assertExists(updated, 'Should update document');
      assertTrue(updated.content.includes('Updated content'), 'Should have updated content');
    });
  } catch (error) {
    reporter.reportTest('Force reindex document', false, 0, error);
    throw error;
  }
  
  console.log('  ✅ All indexer tests passed!');
  
  await disconnectDB();
};

export default runIndexerTests;
export { runIndexerTests };
