import { reporter } from '../utils/testReporter.js';
import { measureTime, assertTrue, assertExists, assertString } from '../utils/testHelpers.js';
import { Document, connectDB, disconnectDB } from '../../shared/models/Document.js';
import TEST_CONFIG, { withTimeout } from '../testConfig.js';
import { config } from '../../shared/config.js';

let testDocId = null;

const runTest = async (testName, testFn) => {
  const { result, duration } = await measureTime(testFn);
  reporter.reportTest(testName, true, duration);
  return result;
};

const runDatabaseTests = async () => {
  reporter.startSuite('05-database.test.js - MongoDB Operations');
  
  // Test 1: Connect to MongoDB
  try {
    await runTest('Connect to MongoDB', async () => {
      await withTimeout(
        connectDB(),
        TEST_CONFIG.timeouts.database,
        'Connect to MongoDB'
      );
    });
  } catch (error) {
    reporter.reportTest('Connect to MongoDB', false, 0, error);
    throw error;
  }
  
  // Test 2: Create test document
  try {
    await runTest('Create test document', async () => {
      const testDoc = new Document({
        filename: `${TEST_CONFIG.testData.testDocumentPrefix}test.txt`,
        filepath: `/test/path/${TEST_CONFIG.testData.testDocumentPrefix}test.txt`,
        fileType: 'txt',
        content: 'This is a test document for database testing.',
        contentLength: 45,
        keywords: ['test', 'document', 'database'],
        embedding: new Array(config.openrouter.embeddingDimensions).fill(0.1),
        metadata: {
          title: 'Test Document',
          fileSize: 1024,
          lastModified: new Date()
        }
      });
      
      const saved = await withTimeout(
        testDoc.save(),
        TEST_CONFIG.timeouts.database,
        'Save test document'
      );
      
      testDocId = saved._id;
      assertExists(saved._id, 'Document should have _id');
      assertString(saved.filename, 'Document should have filename');
    });
  } catch (error) {
    reporter.reportTest('Create test document', false, 0, error);
    throw error;
  }
  
  // Test 3: Read test document
  try {
    await runTest('Read test document', async () => {
      const doc = await withTimeout(
        Document.findById(testDocId),
        TEST_CONFIG.timeouts.database,
        'Read test document'
      );
      assertExists(doc, 'Should find document');
      assertTrue(doc.filename.includes(TEST_CONFIG.testData.testDocumentPrefix), 
        'Should have test prefix in filename');
    });
  } catch (error) {
    reporter.reportTest('Read test document', false, 0, error);
    throw error;
  }
  
  // Test 4: Update test document
  try {
    await runTest('Update test document', async () => {
      const updated = await withTimeout(
        Document.findByIdAndUpdate(
          testDocId,
          { content: 'Updated content' },
          { new: true }
        ),
        TEST_CONFIG.timeouts.database,
        'Update test document'
      );
      assertExists(updated, 'Should return updated document');
      assertTrue(updated.content === 'Updated content', 'Content should be updated');
    });
  } catch (error) {
    reporter.reportTest('Update test document', false, 0, error);
    throw error;
  }
  
  // Test 5: Verify Document schema validation
  try {
    await runTest('Verify Document schema validation', async () => {
      // Test with invalid embedding dimensions
      const invalidDoc = new Document({
        filename: 'invalid.txt',
        filepath: '/test/invalid.txt',
        fileType: 'txt',
        content: 'Test',
        contentLength: 4,
        embedding: new Array(100).fill(0.1), // Wrong dimensions
        keywords: ['test']
      });
      
      let validationError = null;
      try {
        await invalidDoc.save();
      } catch (error) {
        validationError = error;
      }
      
      assertExists(validationError, 'Should throw validation error for invalid embedding');
    });
  } catch (error) {
    reporter.reportTest('Verify Document schema validation', false, 0, error);
    throw error;
  }
  
  // Test 6: Query with keywords
  try {
    await runTest('Query documents by keywords', async () => {
      const docs = await withTimeout(
        Document.find({ keywords: { $in: ['test'] } }),
        TEST_CONFIG.timeouts.database,
        'Query by keywords'
      );
      assertTrue(Array.isArray(docs), 'Should return array');
      assertTrue(docs.length >= 1, 'Should find at least one document');
    });
  } catch (error) {
    reporter.reportTest('Query documents by keywords', false, 0, error);
    throw error;
  }
  
  console.log('  ✅ All database tests passed!');
  
  // Cleanup - disconnect but don't delete yet (will cleanup at end)
  await disconnectDB();
};

export default runDatabaseTests;
export { runDatabaseTests, testDocId };
