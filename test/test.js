#!/usr/bin/env node

import { reporter } from './utils/testReporter.js';
import TEST_CONFIG from './testConfig.js';
import { connectDB, disconnectDB, Document } from '../shared/models/Document.js';

// Import all test suites
import runSetupTests from './tests/01-setup.test.js';
import runParserTests from './tests/02-parser.test.js';
import runKeywordsTests from './tests/03-keywords.test.js';
import runEmbeddingsTests from './tests/04-embeddings.test.js';
import runDatabaseTests from './tests/05-database.test.js';
import runIndexerTests from './tests/06-indexer.test.js';
import runSearchTests from './tests/07-search.test.js';
import runE2ETests from './tests/08-e2e.test.js';

const testSuites = [
  { name: 'setup', run: runSetupTests },
  { name: 'parser', run: runParserTests },
  { name: 'keywords', run: runKeywordsTests },
  { name: 'embeddings', run: runEmbeddingsTests },
  { name: 'database', run: runDatabaseTests },
  { name: 'indexer', run: runIndexerTests },
  { name: 'search', run: runSearchTests },
  { name: 'e2e', run: runE2ETests }
];

const printBanner = () => {
  console.log('\n🧪 Document Search System Test Suite');
  console.log('━'.repeat(60));
  
  if (TEST_CONFIG.verbose) {
    console.log('📋 Verbose mode enabled');
  }
  
  if (TEST_CONFIG.specificSuite) {
    console.log(`🎯 Running specific suite: ${TEST_CONFIG.specificSuite}`);
  } else {
    console.log(`📋 Running all ${testSuites.length} test suites`);
  }
  
  if (TEST_CONFIG.noCleanup) {
    console.log('⚠️  Cleanup disabled - test data will be preserved');
  }
  
  console.log('━'.repeat(60) + '\n');
};

const cleanupTestData = async () => {
  if (TEST_CONFIG.noCleanup) {
    console.log('\n⚠️  Skipping cleanup (--no-cleanup flag set)');
    return;
  }
  
  console.log('\n' + '━'.repeat(60));
  console.log('🧹 Cleanup');
  console.log('━'.repeat(60));
  
  try {
    await connectDB();
    const result = await Document.deleteMany({
      filename: { $regex: `^${TEST_CONFIG.testData.testDocumentPrefix}` }
    });
    console.log(`  ✅ Removed ${result.deletedCount} test document(s)`);
    await disconnectDB();
  } catch (error) {
    console.log(`  ⚠️  Cleanup warning: ${error.message}`);
  }
};

const runAllTests = async () => {
  const startTime = Date.now();
  let failed = false;
  
  printBanner();
  
  // Filter test suites if specific suite requested
  const suitesToRun = TEST_CONFIG.specificSuite
    ? testSuites.filter(s => s.name === TEST_CONFIG.specificSuite)
    : testSuites;
  
  if (TEST_CONFIG.specificSuite && suitesToRun.length === 0) {
    console.error(`❌ Unknown test suite: ${TEST_CONFIG.specificSuite}`);
    console.log(`\nAvailable suites: ${testSuites.map(s => s.name).join(', ')}`);
    process.exit(1);
  }
  
  // Run each test suite
  for (const suite of suitesToRun) {
    try {
      await suite.run();
    } catch (error) {
      failed = true;
      console.log(`\n❌ Test suite "${suite.name}" failed:`);
      console.log(`   ${error.message}`);
      
      if (TEST_CONFIG.verbose && error.stack) {
        console.log(`\n   Stack trace:`);
        console.log(error.stack.split('\n').slice(0, 5).join('\n   '));
      }
      
      if (TEST_CONFIG.exitOnFailure) {
        break;
      }
    }
  }
  
  // Cleanup
  await cleanupTestData();
  
  // Print summary
  const exitCode = reporter.printSummary();
  reporter.printErrors();
  
  const totalDuration = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n⏱️  Total execution time: ${totalDuration}s\n`);
  
  process.exit(exitCode);
};

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('\n❌ Uncaught Exception:');
  console.error(error.message);
  if (TEST_CONFIG.verbose) {
    console.error(error.stack);
  }
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n❌ Unhandled Rejection at:');
  console.error('Promise:', promise);
  console.error('Reason:', reason);
  process.exit(1);
});

// Run tests
runAllTests().catch((error) => {
  console.error('\n❌ Test runner failed:');
  console.error(error.message);
  if (TEST_CONFIG.verbose) {
    console.error(error.stack);
  }
  process.exit(1);
});
