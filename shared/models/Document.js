import mongoose from 'mongoose';
import { config } from '../config.js';

const documentSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
    index: true
  },
  filepath: {
    type: String,
    required: true,
    unique: true
  },
  fileType: {
    type: String,
    required: true,
    enum: ['pdf', 'docx', 'txt']
  },
  content: {
    type: String,
    required: true
  },
  contentLength: {
    type: Number,
    required: true
  },
  keywords: [{
    type: String
  }],
  embedding: {
    type: [Number],
    validate: {
      validator: function(v) {
        return v.length === config.openrouter.embeddingDimensions;
      },
      message: `Embedding must have exactly ${config.openrouter.embeddingDimensions} dimensions`
    }
  },
  metadata: {
    title: String,
    processedAt: {
      type: Date,
      default: Date.now
    },
    fileSize: Number,
    lastModified: Date
  }
}, {
  timestamps: true
});

documentSchema.index({ keywords: 1 });

documentSchema.methods.calculateSimilarity = function(queryEmbedding) {
  if (!this.embedding || !queryEmbedding) return 0;
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < this.embedding.length; i++) {
    dotProduct += this.embedding[i] * queryEmbedding[i];
    normA += this.embedding[i] * this.embedding[i];
    normB += queryEmbedding[i] * queryEmbedding[i];
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};

export const Document = mongoose.model('Document', documentSchema);

export const connectDB = async () => {
  try {
    await mongoose.connect(config.mongodb.uri);
    console.log('✅ Connected to MongoDB successfully');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  console.log('👋 Disconnected from MongoDB');
};
