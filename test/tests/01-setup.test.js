import { promises as fs } from 'fs';
import { join } from 'path';
import { reporter } from '../utils/testReporter.js';
import { measureTime, assertTrue, assertExists, fileExists, getProjectRoot, isValidApiKey } from '../utils/testHelpers.js';
import { config } from '../../shared/config.js';

const runTest = async (testName, testFn) => {
  const { result, duration } = await measureTime(testFn);
  reporter.reportTest(testName, true, duration);
  return result;
};

const runSetupTests = async () => {
  reporter.startSuite('01-setup.test.js - Environment & Prerequisites');
  
  // Test 1: .env file exists
  try {
    const rootDir = getProjectRoot();
    const envPath = join(rootDir, '.env');
    const exists = await fileExists(envPath);
    assertTrue(exists, '.env file should exist');
    await runTest('Environment file exists', () => Promise.resolve());
  } catch (error) {
    reporter.reportTest('Environment file exists', false, 0, error);
    throw error;
  }
  
  // Test 2: OPENROUTER_API_KEY is set
  try {
    await runTest('OPENROUTER_API_KEY is set', () => {
      assertExists(config.openrouter.apiKey, 'OPENROUTER_API_KEY should be set');
      assertTrue(isValidApiKey(config.openrouter.apiKey), 'API key should be valid format');
    });
  } catch (error) {
    reporter.reportTest('OPENROUTER_API_KEY is set', false, 0, error);
    throw error;
  }
  
  // Test 3: MongoDB URI configured
  try {
    await runTest('MongoDB URI configured', () => {
      assertExists(config.mongodb.uri, 'MONGODB_URI should be set');
      assertTrue(config.mongodb.uri.includes('mongodb'), 'URI should contain mongodb protocol');
    });
  } catch (error) {
    reporter.reportTest('MongoDB URI configured', false, 0, error);
    throw error;
  }
  
  // Test 4: Documents folder exists with files
  try {
    const rootDir = getProjectRoot();
    const docsPath = join(rootDir, 'documents');
    const exists = await fileExists(docsPath);
    assertTrue(exists, 'Documents folder should exist');
    
    const files = await fs.readdir(docsPath);
    const supportedFiles = files.filter(f => 
      f.endsWith('.pdf') || f.endsWith('.docx') || f.endsWith('.txt')
    );
    
    assertTrue(supportedFiles.length > 0, 'Documents folder should contain supported files');
    await runTest(`Documents folder has ${supportedFiles.length} files`, () => Promise.resolve());
  } catch (error) {
    reporter.reportTest('Documents folder has files', false, 0, error);
    throw error;
  }
  
  // Test 5: Dependencies installed
  try {
    const rootDir = getProjectRoot();
    const nodeModulesPath = join(rootDir, 'node_modules');
    const exists = await fileExists(nodeModulesPath);
    assertTrue(exists, 'node_modules should exist');
    await runTest('Dependencies installed', () => Promise.resolve());
  } catch (error) {
    reporter.reportTest('Dependencies installed', false, 0, error);
    throw error;
  }
  
  console.log('  ✅ All setup tests passed!');
};

export default runSetupTests;
export { runSetupTests };
