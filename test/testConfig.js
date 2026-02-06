import { config } from '../shared/config.js';

export const TEST_CONFIG = {
  timeouts: {
    embedding: 15000,      // 15 seconds for OpenRouter API calls
    database: 5000,        // 5 seconds for database operations
    parsing: 10000,        // 10 seconds for file parsing
    e2e: 60000,           // 60 seconds for full end-to-end test
    default: 10000        // 10 seconds default
  },
  
  testData: {
    testDocumentPrefix: 'TEST_DOC_',
    sampleQueries: [
      'machine learning',
      'quarterly financial report',
      'system architecture documentation',
      'artificial intelligence'
    ]
  },
  
  expectedDimensions: 1536,  // For openai/text-embedding-3-small
  
  verbose: process.argv.includes('--verbose'),
  noCleanup: process.argv.includes('--no-cleanup'),
  specificSuite: process.argv.find(arg => arg.startsWith('--suite='))?.split('=')[1],
  
  exitOnFailure: true
};

export const withTimeout = (promise, timeoutMs, operationName) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error(`${operationName} timed out after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
};

export default TEST_CONFIG;
