import { promises as fs } from 'fs';
import { join, basename, extname } from 'path';
import { config } from '../shared/config.js';
import { Document, connectDB, disconnectDB } from '../shared/models/Document.js';
import { parseDocument, cleanText, isSupportedFile, detectFileType } from '../shared/utils/fileParser.js';
import { generateEmbedding } from '../shared/utils/embeddings.js';
import { extractAllKeywords } from '../shared/utils/keywords.js';
import { Command } from 'commander';

const program = new Command();

program
  .option('-f, --folder <path>', 'Documents folder path', config.indexer.documentsFolder)
  .option('-r, --reindex', 'Reindex all documents (skip cache)', false)
  .parse();

const options = program.opts();

class DocumentIndexer {
  constructor(folderPath) {
    this.folderPath = folderPath;
    this.processedCount = 0;
    this.skippedCount = 0;
    this.errorCount = 0;
  }

  async scanFolder() {
    try {
      const files = await fs.readdir(this.folderPath);
      const supportedFiles = files.filter(file => isSupportedFile(file));
      
      console.log(`📁 Found ${supportedFiles.length} supported files in ${this.folderPath}`);
      return supportedFiles.map(file => join(this.folderPath, file));
    } catch (error) {
      console.error(`❌ Error scanning folder: ${error.message}`);
      throw error;
    }
  }

  async shouldProcessFile(filepath) {
    if (options.reindex) return true;
    
    try {
      const stats = await fs.stat(filepath);
      const existingDoc = await Document.findOne({ filepath });
      
      if (!existingDoc) return true;
      
      const fileModified = stats.mtime > existingDoc.metadata.lastModified;
      if (fileModified) {
        console.log(`🔄 File modified since last index: ${basename(filepath)}`);
        return true;
      }
      
      return false;
    } catch (error) {
      return true;
    }
  }

  async processFile(filepath) {
    const filename = basename(filepath);
    const fileType = detectFileType(filename);
    
    try {
      console.log(`📄 Processing: ${filename}`);
      
      const buffer = await fs.readFile(filepath);
      const stats = await fs.stat(filepath);
      
      const { text, metadata } = await parseDocument(buffer, fileType);
      const cleanedText = cleanText(text);
      
      if (cleanedText.length === 0) {
        console.warn(`⚠️  No text extracted from: ${filename}`);
        this.errorCount++;
        return;
      }
      
      console.log(`🤖 Generating embedding for: ${filename}`);
      const embedding = await generateEmbedding(cleanedText.slice(0, 8000));
      
      const keywords = extractAllKeywords(cleanedText, 30);
      
      const documentData = {
        filename,
        filepath,
        fileType,
        content: cleanedText,
        contentLength: cleanedText.length,
        keywords,
        embedding,
        metadata: {
          title: metadata.title || filename,
          fileSize: stats.size,
          lastModified: stats.mtime
        }
      };
      
      await Document.findOneAndUpdate(
        { filepath },
        documentData,
        { upsert: true, new: true }
      );
      
      console.log(`✅ Indexed: ${filename} (${keywords.length} keywords, ${embedding.length} dimensions)`);
      this.processedCount++;
      
    } catch (error) {
      console.error(`❌ Error processing ${filename}: ${error.message}`);
      this.errorCount++;
    }
  }

  async run() {
    console.log('\n🚀 Starting Document Indexer\n');
    
    try {
      const files = await this.scanFolder();
      
      if (files.length === 0) {
        console.log('⚠️  No supported files found in the folder');
        return;
      }
      
      for (const filepath of files) {
        const shouldProcess = await this.shouldProcessFile(filepath);
        
        if (shouldProcess) {
          await this.processFile(filepath);
        } else {
          console.log(`⏭️  Skipping (up to date): ${basename(filepath)}`);
          this.skippedCount++;
        }
        
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      console.log('\n📊 Indexing Summary:');
      console.log(`   ✅ Processed: ${this.processedCount}`);
      console.log(`   ⏭️  Skipped: ${this.skippedCount}`);
      console.log(`   ❌ Errors: ${this.errorCount}`);
      console.log(`   📁 Total: ${files.length}`);
      
    } catch (error) {
      console.error('\n❌ Indexing failed:', error.message);
      process.exit(1);
    }
  }
}

async function main() {
  await connectDB();
  
  const indexer = new DocumentIndexer(options.folder);
  await indexer.run();
  
  await disconnectDB();
  process.exit(0);
}

main();
