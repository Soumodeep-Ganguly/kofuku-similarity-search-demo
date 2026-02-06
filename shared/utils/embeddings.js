import { OpenAIEmbeddings } from '@langchain/openai';
import { config } from '../config.js';

if (!config.openrouter.apiKey) {
  console.error('❌ OPENROUTER_API_KEY is not set in environment variables');
  process.exit(1);
}

const embeddings = new OpenAIEmbeddings({
  modelName: config.openrouter.embeddingModel,
  apiKey: config.openrouter.apiKey,
  configuration: {
    baseURL: config.openrouter.baseURL,
    defaultHeaders: {
      'HTTP-Referer': process.env.REFERER_URL || 'http://localhost:3000',
      'X-Title': 'Document Similarity Search'
    }
  }
});

export const generateEmbedding = async (text, retries = 3) => {
  try {
    const result = await embeddings.embedQuery(text);
    return result;
  } catch (error) {
    console.log("Error generating embedding: ", error.message);
    if (retries > 0) {
      console.warn(`⚠️  Embedding generation failed, retrying... (${retries} attempts left)`);
      await sleep(1000 * (4 - retries));
      return generateEmbedding(text, retries - 1);
    }
    throw new Error(`Failed to generate embedding: ${error.message}`);
  }
};

export const generateEmbeddingsBatch = async (texts, batchSize = 10) => {
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    console.log(`🔄 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(texts.length / batchSize)}`);

    try {
      const batchEmbeddings = await embeddings.embedDocuments(batch);
      allEmbeddings.push(...batchEmbeddings);
    } catch (error) {
      console.error(`❌ Batch processing failed: ${error.message}`);
      throw error;
    }
  }

  return allEmbeddings;
};

export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const validateEmbedding = (embedding) => {
  return Array.isArray(embedding) && 
         embedding.length === config.openrouter.embeddingDimensions &&
         embedding.every(n => typeof n === 'number' && !isNaN(n));
};
