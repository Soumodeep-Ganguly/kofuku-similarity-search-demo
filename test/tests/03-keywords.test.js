import { reporter } from '../utils/testReporter.js';
import { measureTime, assertTrue, assertArray, assertNumber } from '../utils/testHelpers.js';
import { extractKeywords, extractKeyPhrases, extractAllKeywords } from '../../shared/utils/keywords.js';

const sampleText = `
  Machine learning is a subset of artificial intelligence that enables 
  systems to learn and improve from experience. Deep learning is part of 
  machine learning methods based on artificial neural networks. 
  Natural language processing is a subfield of computer science and 
  artificial intelligence concerned with interactions between computers 
  and human language. Machine learning algorithms can analyze data.
`;

const runTest = async (testName, testFn) => {
  const { result, duration } = await measureTime(testFn);
  reporter.reportTest(testName, true, duration);
  return result;
};

const runKeywordsTests = async () => {
  reporter.startSuite('03-keywords.test.js - Keyword Extraction');
  
  // Test 1: Extract single keywords
  try {
    await runTest('Extract single keywords', () => {
      const keywords = extractKeywords(sampleText, 10);
      assertArray(keywords, 'Keywords should be an array');
      assertNumber(keywords.length, 'Should have keywords');
      assertTrue(keywords.length <= 10, 'Should respect max limit');
      assertTrue(keywords.includes('learning') || keywords.includes('machine'), 
        'Should include important terms');
      assertTrue(!keywords.includes('the') && !keywords.includes('and'), 
        'Should not include stop words');
    });
  } catch (error) {
    reporter.reportTest('Extract single keywords', false, 0, error);
    throw error;
  }
  
  // Test 2: Extract key phrases
  try {
    await runTest('Extract key phrases', () => {
      const phrases = extractKeyPhrases(sampleText, 5);
      assertArray(phrases, 'Phrases should be an array');
      assertTrue(phrases.length > 0, 'Should have phrases');
      // Check if phrases are two words
      phrases.forEach(phrase => {
        assertTrue(phrase.split(' ').length === 2, 'Phrase should be two words');
      });
    });
  } catch (error) {
    reporter.reportTest('Extract key phrases', false, 0, error);
    throw error;
  }
  
  // Test 3: Extract all keywords
  try {
    await runTest('Extract all keywords (words + phrases)', () => {
      const allKeywords = extractAllKeywords(sampleText, 20);
      assertArray(allKeywords, 'All keywords should be an array');
      assertTrue(allKeywords.length <= 20, 'Should respect max limit');
      assertTrue(allKeywords.length >= 5, 'Should have reasonable number of keywords');
    });
  } catch (error) {
    reporter.reportTest('Extract all keywords', false, 0, error);
    throw error;
  }
  
  // Test 4: Handle empty text
  try {
    await runTest('Handle empty text gracefully', () => {
      const keywords = extractKeywords('');
      assertArray(keywords, 'Should return array for empty text');
      assertTrue(keywords.length === 0, 'Should return empty array for empty text');
    });
  } catch (error) {
    reporter.reportTest('Handle empty text gracefully', false, 0, error);
    throw error;
  }
  
  // Test 5: Handle special characters
  try {
    await runTest('Handle text with special characters', () => {
      const textWithSpecial = 'Machine learning @ # $ % with special chars!!!';
      const keywords = extractKeywords(textWithSpecial);
      assertArray(keywords, 'Should handle special characters');
      assertTrue(keywords.length > 0, 'Should still extract keywords');
    });
  } catch (error) {
    reporter.reportTest('Handle text with special characters', false, 0, error);
    throw error;
  }
  
  console.log('  ✅ All keyword tests passed!');
};

export default runKeywordsTests;
export { runKeywordsTests };
