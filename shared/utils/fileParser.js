import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { extname } from 'path';

export const SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.txt'];

export const detectFileType = (filename) => {
  const ext = extname(filename).toLowerCase();
  switch (ext) {
    case '.pdf':
      return 'pdf';
    case '.docx':
      return 'docx';
    case '.txt':
      return 'txt';
    default:
      return null;
  }
};

export const isSupportedFile = (filename) => {
  const ext = extname(filename).toLowerCase();
  return SUPPORTED_EXTENSIONS.includes(ext);
};

export const parsePDF = async (buffer) => {
  try {
    const data = await pdfParse(buffer);
    return {
      text: data.text,
      metadata: {
        title: data.info?.Title || null,
        pages: data.numpages
      }
    };
  } catch (error) {
    throw new Error(`Failed to parse PDF: ${error.message}`);
  }
};

export const parseDOCX = async (buffer) => {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: result.value,
      metadata: {
        title: null,
        pages: null
      }
    };
  } catch (error) {
    throw new Error(`Failed to parse DOCX: ${error.message}`);
  }
};

export const parseTXT = async (buffer) => {
  try {
    const text = buffer.toString('utf-8');
    return {
      text,
      metadata: {
        title: null,
        pages: null
      }
    };
  } catch (error) {
    throw new Error(`Failed to parse TXT: ${error.message}`);
  }
};

export const parseDocument = async (buffer, fileType) => {
  switch (fileType) {
    case 'pdf':
      return await parsePDF(buffer);
    case 'docx':
      return await parseDOCX(buffer);
    case 'txt':
      return await parseTXT(buffer);
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
};

export const cleanText = (text) => {
  return text
    .replace(/\s+/g, ' ')
    .replace(/\n+/g, '\n')
    .trim();
};

export const chunkText = (text, maxChunkSize = 8000) => {
  if (text.length <= maxChunkSize) {
    return [text];
  }
  
  const chunks = [];
  let currentChunk = '';
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  for (const sentence of sentences) {
    if ((currentChunk + sentence).length <= maxChunkSize) {
      currentChunk += sentence;
    } else {
      if (currentChunk) chunks.push(currentChunk.trim());
      currentChunk = sentence;
    }
  }
  
  if (currentChunk) chunks.push(currentChunk.trim());
  
  return chunks;
};
