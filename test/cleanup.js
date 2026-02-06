#!/usr/bin/env node

import { connectDB, disconnectDB, Document } from '../shared/models/Document.js';
import TEST_CONFIG from './testConfig.js';

const cleanup = async () => {
  console.log('\n🧹 Cleaning up test data...\n');
  
  try {
    await connectDB();
    
    const result = await Document.deleteMany({
      filename: { $regex: `^${TEST_CONFIG.testData.testDocumentPrefix}` }
    });
    
    console.log(`✅ Removed ${result.deletedCount} test document(s)`);
    
    await disconnectDB();
    console.log('\n👋 Cleanup completed!\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Cleanup failed:', error.message);
    process.exit(1);
  }
};

cleanup();
