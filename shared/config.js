import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '..', '.env') });

export const config = {
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/document_search'
  },
  openrouter: {
    baseURL: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY,
    embeddingModel: process.env.EMBEDDING_MODEL || 'openai/text-embedding-3-small',
    embeddingDimensions: 1536
  },
  indexer: {
    documentsFolder: process.env.DOCUMENTS_FOLDER || './documents',
    batchSize: parseInt(process.env.BATCH_SIZE, 10) || 10,
    supportedExtensions: ['.pdf', '.docx', '.txt']
  },
  search: {
    defaultResultsCount: parseInt(process.env.DEFAULT_RESULTS_COUNT, 10) || 5
  }
};

export default config;
