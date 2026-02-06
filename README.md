# Document Similarity Search System

A powerful Node.js-based document similarity search system using **LangChain** + **OpenRouter** embeddings and MongoDB.

## 📋 Overview

This system consists of two separate Node.js applications:

1. **Indexer (App 1)**: Reads documents from a folder, processes them, generates embeddings using LangChain + OpenRouter, and stores them in MongoDB with extracted keywords
2. **Search (App 2)**: Performs similarity searches on the indexed documents and prints top-N results

## 🚀 Features

- ✅ **Multi-format Support**: PDF, DOCX, and TXT files
- ✅ **Semantic Search**: Uses LangChain + OpenRouter embeddings for intelligent similarity matching
- ✅ **Flexible Model Selection**: Support for multiple embedding models via OpenRouter
- ✅ **Keyword Extraction**: Automatically extracts keywords from documents
- ✅ **Incremental Indexing**: Only processes new or modified files
- ✅ **Cosine Similarity**: Efficient vector similarity calculation
- ✅ **Configurable**: Environment-based configuration
- ✅ **Batch Processing**: Handles large document collections efficiently

## 🛠️ Prerequisites

- Node.js 18 or higher
- MongoDB (local or Atlas)
- OpenRouter API key (get one at https://openrouter.ai/keys)

## 📦 Installation

1. **Clone or download this repository**

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your configuration:
    ```env
    # Database
    MONGODB_URI=mongodb://localhost:27017/document_search

    # OpenRouter Configuration (Required)
    OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
    OPENROUTER_API_KEY=your_openrouter_api_key_here
    EMBEDDING_MODEL=openai/text-embedding-3-small

    # Indexer
    DOCUMENTS_FOLDER=./documents
    BATCH_SIZE=10

    # Search
    DEFAULT_RESULTS_COUNT=5
    ```

4. **Create documents folder**:
   ```bash
   mkdir documents
   ```
   
   Add your PDF, DOCX, or TXT files to this folder.

## 📝 Usage

### 1. Index Documents (App 1)

Process all documents in the folder and store them in MongoDB:

```bash
npm run index
```

**Options:**
```bash
# Use a different folder
node indexer/index.js --folder /path/to/documents

# Force reindex all documents (skip cache)
node indexer/index.js --reindex
```

**Example Output:**
```
🚀 Starting Document Indexer

📁 Found 3 supported files in ./documents
📄 Processing: report.pdf
🤖 Generating embedding for: report.pdf
✅ Indexed: report.pdf (27 keywords, 1536 dimensions)
⏭️  Skipping (up to date): summary.docx
📄 Processing: notes.txt
🤖 Generating embedding for: notes.txt
✅ Indexed: notes.txt (15 keywords, 1536 dimensions)

📊 Indexing Summary:
   ✅ Processed: 2
   ⏭️  Skipped: 1
   ❌ Errors: 0
   📁 Total: 3
```

### 2. Search Documents (App 2)

Search for documents similar to your query:

```bash
npm run search "your search query"
```

**Options:**
```bash
# Get top 10 results
node search/index.js "machine learning" --limit 10

# Show keywords
node search/index.js "quarterly report" --keywords

# Show full content preview
node search/index.js "budget planning" --content

# Combine options
node search/index.js "marketing strategy" --limit 10 --keywords --content
```

**Example Output:**
```
🔍 Searching for: "quarterly report"
📊 Requesting top 5 results...

🤖 Generating query embedding...
📚 Retrieving documents from database...
🧮 Calculating similarity for 3 documents...

================================================================================
📋 SEARCH RESULTS (3 documents found)
================================================================================

1. Q1_Report.pdf
   📄 File Type: PDF
   🎯 Similarity: 🟢 92.45%
   📏 Content Length: 12,456 characters
   🏷️  Keywords: revenue, growth, profit, analysis, sales
   📝 Preview: This quarterly report outlines the financial performance...
   📁 Path: ./documents/Q1_Report.pdf
--------------------------------------------------------------------------------

2. Financial_Summary.docx
   📄 File Type: DOCX
   🎯 Similarity: 🟡 76.23%
   📏 Content Length: 8,234 characters
   🏷️  Keywords: expenses, budget, forecast, metrics
   📝 Preview: Overview of financial metrics for the current fiscal...
   📁 Path: ./documents/Financial_Summary.docx
--------------------------------------------------------------------------------

✅ Found 3 most similar document(s) to your query.
📝 Query: "quarterly report"

⏱️  Search completed in 2.34s
```

## 🏗️ Architecture

```
document-similarity-search/
├── shared/
│   ├── config.js              # Environment configuration
│   ├── models/
│   │   └── Document.js        # MongoDB schema and model
│   └── utils/
│       ├── fileParser.js      # PDF, DOCX, TXT parsers
│       ├── embeddings.js      # LangChain + OpenRouter embedding generator
│       └── keywords.js        # Keyword extraction utility
├── indexer/
│   └── index.js               # Document indexer application
├── search/
│   └── index.js               # Search application
├── documents/                 # Your documents folder
├── .env                       # Environment variables
├── .env.example               # Environment template
└── package.json               # Project dependencies
```

## 📊 Database Schema

Documents are stored in MongoDB with the following structure:

```javascript
{
  filename: String,           // "report.pdf"
  filepath: String,           // Full path to file
  fileType: String,           // "pdf", "docx", or "txt"
  content: String,            // Extracted text content
  contentLength: Number,      // Character count
  keywords: [String],         // Extracted keywords
  embedding: [Number],        // 1536-dimension embedding via OpenRouter
  metadata: {
    title: String,            // Document title
    processedAt: Date,        // Indexing timestamp
    fileSize: Number,         // File size in bytes
    lastModified: Date        // File modification time
  },
  createdAt: Date,            // Document creation time
  updatedAt: Date             // Last update time
}
```

## ⚙️ Configuration

All configuration is done via environment variables in `.env`:

| Variable               | Description                                     | Default                                     |
|------------------------|-------------------------------------------------|---------------------------------------------|
| `MONGODB_URI`          | MongoDB connection string                       | `mongodb://localhost:27017/document_search` |
| `OPENROUTER_BASE_URL`  | OpenRouter API base URL                         | `https://openrouter.ai/api/v1`              |
| `OPENROUTER_API_KEY`   | Your OpenRouter API key                         | Required                                    |
| `EMBEDDING_MODEL`      | Embedding model to use                          | `openai/text-embedding-3-small`             |
| `DOCUMENTS_FOLDER`     | Path to documents folder                        | `./documents`                               |
| `BATCH_SIZE`           | Batch size for embedding generation             | `10`                                        |
| `DEFAULT_RESULTS_COUNT`| Default number of search results                | `5`                                         |

## 🔍 How It Works

1. **Indexing Process**:
   - Scans the documents folder for supported files
   - Parses each file to extract text content
   - Generates keywords using TF-IDF-like frequency analysis
   - Uses LangChain's OpenAIEmbeddings with OpenRouter to generate 1536-dimensional embeddings
   - Supports multiple embedding models (default: openai/text-embedding-3-small)
   - Stores document metadata, content, keywords, and embeddings in MongoDB
   - Tracks file modification times to skip unchanged files

2. **Search Process**:
   - Generates embedding for the search query using LangChain + OpenRouter
   - Retrieves all documents from MongoDB
   - Calculates cosine similarity between query embedding and document embeddings
   - Sorts results by similarity score (highest first)
   - Returns top-N most similar documents

## 🎨 Similarity Scoring

Results are color-coded based on similarity:
- 🟢 **90%+**: Excellent match
- 🟡 **70-89%**: Good match
- 🟠 **50-69%**: Moderate match
- 🔴 **<50%**: Weak match

## 🚦 Performance Tips

1. **Batch Processing**: The indexer processes documents in batches to respect OpenAI rate limits
2. **Incremental Updates**: Only new or modified files are processed on subsequent runs
3. **Text Chunking**: Large documents are automatically handled
4. **Connection Pooling**: MongoDB connection is reused across operations

## 🐛 Troubleshooting

**Error: "OPENAI_API_KEY is not set"**
- Make sure you've created a `.env` file and added your OpenAI API key

**Error: "MongoDB connection error"**
- Verify MongoDB is running locally or your Atlas connection string is correct
- Check network connectivity and firewall settings

**No documents found**
- Ensure documents are in the configured folder
- Check that files have supported extensions (.pdf, .docx, .txt)
- Run the indexer first before searching

**Low similarity scores**
- Try more specific search queries
- Ensure documents are properly indexed
- Check that embeddings were generated successfully

**OpenRouter API errors**
- Verify your OpenRouter API key is valid at https://openrouter.ai/keys
- Check that you have sufficient credits in your OpenRouter account
- Ensure the embedding model (e.g., `openai/text-embedding-3-small`) is available on OpenRouter

## 📝 License

MIT

## 🤝 Contributing

Feel free to submit issues and enhancement requests!
