import { promises as fs } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import TEST_CONFIG from '../testConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
};

export const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(message || `Expected ${expected}, but got ${actual}`);
  }
};

export const assertTrue = (value, message) => {
  assert(value === true, message || `Expected true, but got ${value}`);
};

export const assertFalse = (value, message) => {
  assert(value === false, message || `Expected false, but got ${value}`);
};

export const assertExists = (value, message) => {
  assert(value !== null && value !== undefined, message || 'Expected value to exist');
};

export const assertArray = (value, message) => {
  assert(Array.isArray(value), message || `Expected array, but got ${typeof value}`);
};

export const assertNumber = (value, message) => {
  assert(typeof value === 'number' && !isNaN(value), message || `Expected number, but got ${typeof value}`);
};

export const assertString = (value, message) => {
  assert(typeof value === 'string', message || `Expected string, but got ${typeof value}`);
};

export const assertInRange = (value, min, max, message) => {
  assert(value >= min && value <= max, message || `Expected ${value} to be between ${min} and ${max}`);
};

export const measureTime = async (fn) => {
  const start = Date.now();
  const result = await fn();
  const duration = Date.now() - start;
  return { result, duration };
};

export const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const fileExists = async (filepath) => {
  try {
    await fs.access(filepath);
    return true;
  } catch {
    return false;
  }
};

export const getProjectRoot = () => {
  return join(__dirname, '..', '..');
};

export const getDocumentsPath = () => {
  return join(getProjectRoot(), 'documents');
};

export const listDocuments = async () => {
  const docsPath = getDocumentsPath();
  try {
    const files = await fs.readdir(docsPath);
    return files.filter(f => f.endsWith('.pdf') || f.endsWith('.docx') || f.endsWith('.txt'));
  } catch {
    return [];
  }
};

export const isValidApiKey = (key) => {
  return key && key.length > 20 && (key.startsWith('sk-or-') || key.startsWith('sk-'));
};

export const formatBytes = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const truncate = (str, length = 100) => {
  if (str.length <= length) return str;
  return str.substring(0, length) + '...';
};
