import { promises as fs } from 'fs';
import { join } from 'path';
import { reporter } from '../utils/testReporter.js';
import { measureTime, assertTrue, assertString, assertExists, getDocumentsPath } from '../utils/testHelpers.js';
import { parseDocument, cleanText, detectFileType, isSupportedFile } from '../../shared/utils/fileParser.js';

const runTest = async (testName, testFn) => {
  const { result, duration } = await measureTime(testFn);
  reporter.reportTest(testName, true, duration);
  return result;
};

const runParserTests = async () => {
  reporter.startSuite('02-parser.test.js - File Parsing');
  
  const documentsPath = getDocumentsPath();
  const files = await fs.readdir(documentsPath);
  const txtFiles = files.filter(f => f.endsWith('.txt'));
  const pdfFiles = files.filter(f => f.endsWith('.pdf'));
  const docxFiles = files.filter(f => f.endsWith('.docx'));
  
  // Test 1: Parse TXT file
  if (txtFiles.length > 0) {
    try {
      await runTest(`Parse TXT file (${txtFiles[0]})`, async () => {
        const buffer = await fs.readFile(join(documentsPath, txtFiles[0]));
        const result = await parseDocument(buffer, 'txt');
        assertExists(result, 'Parse result should exist');
        assertString(result.text, 'Parsed text should be a string');
        assertTrue(result.text.length > 0, 'Parsed text should not be empty');
      });
    } catch (error) {
      reporter.reportTest('Parse TXT file', false, 0, error);
      throw error;
    }
  } else {
    reporter.reportSkip('Parse TXT file', 'No TXT files found');
  }
  
  // Test 2: Parse PDF file
  if (pdfFiles.length > 0) {
    try {
      await runTest(`Parse PDF file (${pdfFiles[0]})`, async () => {
        const buffer = await fs.readFile(join(documentsPath, pdfFiles[0]));
        const result = await parseDocument(buffer, 'pdf');
        assertExists(result, 'Parse result should exist');
        assertString(result.text, 'Parsed text should be a string');
      });
    } catch (error) {
      reporter.reportTest('Parse PDF file', false, 0, error);
      throw error;
    }
  } else {
    reporter.reportSkip('Parse PDF file', 'No PDF files found');
  }
  
  // Test 3: Parse DOCX file
  if (docxFiles.length > 0) {
    try {
      await runTest(`Parse DOCX file (${docxFiles[0]})`, async () => {
        const buffer = await fs.readFile(join(documentsPath, docxFiles[0]));
        const result = await parseDocument(buffer, 'docx');
        assertExists(result, 'Parse result should exist');
        assertString(result.text, 'Parsed text should be a string');
      });
    } catch (error) {
      reporter.reportTest('Parse DOCX file', false, 0, error);
      throw error;
    }
  } else {
    reporter.reportSkip('Parse DOCX file', 'No DOCX files found');
  }
  
  // Test 4: Detect file type
  try {
    await runTest('Detect file types', () => {
      assertTrue(detectFileType('document.pdf') === 'pdf', 'Should detect PDF');
      assertTrue(detectFileType('document.docx') === 'docx', 'Should detect DOCX');
      assertTrue(detectFileType('document.txt') === 'txt', 'Should detect TXT');
      assertTrue(detectFileType('document.exe') === null, 'Should return null for unsupported');
    });
  } catch (error) {
    reporter.reportTest('Detect file types', false, 0, error);
    throw error;
  }
  
  // Test 5: Check supported files
  try {
    await runTest('Check supported file extensions', () => {
      assertTrue(isSupportedFile('document.pdf'), 'PDF should be supported');
      assertTrue(isSupportedFile('document.docx'), 'DOCX should be supported');
      assertTrue(isSupportedFile('document.txt'), 'TXT should be supported');
      assertTrue(!isSupportedFile('document.exe'), 'EXE should not be supported');
    });
  } catch (error) {
    reporter.reportTest('Check supported file extensions', false, 0, error);
    throw error;
  }
  
  // Test 6: Clean text
  try {
    await runTest('Clean text content', () => {
      const dirtyText = '  Multiple   spaces   and\n\n\nnewlines  ';
      const cleaned = cleanText(dirtyText);
      assertTrue(!cleaned.includes('  '), 'Should remove multiple spaces');
      assertTrue(cleaned.length < dirtyText.length, 'Should reduce length');
    });
  } catch (error) {
    reporter.reportTest('Clean text content', false, 0, error);
    throw error;
  }
  
  console.log('  ✅ All parser tests passed!');
};

export default runParserTests;
export { runParserTests };
