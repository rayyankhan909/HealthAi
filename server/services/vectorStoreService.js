const { Chroma } = require("@langchain/community/vectorstores/chroma");
const geminiService = require("./geminiService");

/**
 * Service to manage ChromaDB operations.
 */
class VectorStoreService {
  constructor() {
    this.collectionName = "healthcare_collection";
    this.chromaUrl = process.env.CHROMA_URL || "http://localhost:8000";
    this.vectorStore = null;
  }

  /**
   * Lazy-initializes the Chroma vector store.
   */
  async init() {
    if (this.vectorStore) return;

    try {
      // Initialize the LangChain Chroma wrapper using Gemini embeddings
      this.vectorStore = new Chroma(geminiService.embeddings, {
        collectionName: this.collectionName,
        url: this.chromaUrl
      });

      // Override the LangChain Chroma query implementation to fix the "Invalid where clause" bug.
      // LangChain's original implementation passes `where: { ..._filter }` which results in `where: {}`
      // when no filter is provided. ChromaDB v2 rejects empty where objects with an "Invalid where clause" error.
      this.vectorStore.similaritySearchVectorWithScore = async function(query, k, filter) {
        if (filter && this.filter) {
          throw new Error("cannot provide both `filter` and `this.filter`");
        }
        
        const _filter = filter ?? this.filter;
        const collection = await this.ensureCollection();
        
        const queryOptions = {
          queryEmbeddings: query,
          nResults: k
        };

        // Only pass where query option if filter is actually defined and non-empty
        if (_filter && Object.keys(_filter).length > 0) {
          queryOptions.where = _filter;
        }

        const result = await collection.query(queryOptions);
        const { ids, distances, documents, metadatas } = result;
        
        if (!ids || !distances || !documents || !metadatas) {
          return [];
        }

        const [firstIds] = ids;
        const [firstDistances] = distances;
        const [firstDocuments] = documents;
        const [firstMetadatas] = metadatas;
        const results = [];

        const { Document } = require("@langchain/core/documents");

        for (let i = 0; i < firstIds.length; i += 1) {
          let metadata = firstMetadatas?.[i] ?? {};
          if (metadata.locFrom && metadata.locTo) {
            metadata = {
              ...metadata,
              loc: {
                lines: {
                  from: metadata.locFrom,
                  to: metadata.locTo,
                },
              },
            };
            delete metadata.locFrom;
            delete metadata.locTo;
          }
          results.push([
            new Document({
              pageContent: firstDocuments?.[i] ?? "",
              metadata,
            }),
            firstDistances?.[i],
          ]);
        }
        return results;
      };

      console.log('ChromaDB Vector Store wrapper initialized with LangChain where-clause override.');
    } catch (error) {
      console.error('Failed to initialize ChromaDB connection:', error.message);
      throw new Error(`ChromaDB Connection Error: Make sure Chroma server is running at ${this.chromaUrl}. Details: ${error.message}`);
    }
  }

  /**
   * Stores chunks and their metadata inside ChromaDB.
   * @param {Array<{id: string, text: string, metadata: {documentName: string, pageNumber: number, chunkIndex: number}}>} chunks
   */
  async addChunks(chunks) {
    await this.init();
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'PLACEHOLDER_KEY') {
      throw new Error('Google Gemini API Key is not configured. Please set GEMINI_API_KEY in the .env file at the root of the project and restart the server.');
    }
    try {
      if (!chunks || chunks.length === 0) {
        throw new Error('No chunks provided to save');
      }

      // Convert our chunk schema to LangChain Document schema, double-checking for empty strings
      const documents = chunks
        .filter(chunk => chunk.text && chunk.text.trim() !== '')
        .map(chunk => ({
          pageContent: chunk.text.trim(),
          metadata: chunk.metadata
        }));

      // In LangChain Chroma, the addDocuments method generates embeddings under the hood
      // using the provided embeddings class (GoogleGenAIEmbeddings) and posts to the Chroma REST API.
      await this.vectorStore.addDocuments(documents);
      console.log(`Successfully saved ${chunks.length} chunks to ChromaDB.`);
    } catch (error) {
      console.error('Error in VectorStoreService.addChunks:', error.message);
      throw new Error(`ChromaDB storage failed: ${error.message}`);
    }
  }

  /**
   * Performs semantic similarity search on stored vectors.
   * @param {string} query - The search query (question).
   * @param {number} k - Number of top documents to retrieve.
   * @returns {Promise<Array<{text: string, metadata: {documentName: string, pageNumber: number, chunkIndex: number}}>>}
   */
  async similaritySearch(query, k = 6) {
    await this.init();
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'PLACEHOLDER_KEY') {
      throw new Error('Google Gemini API Key is not configured. Please set GEMINI_API_KEY in the .env file at the root of the project and restart the server.');
    }
    try {
      if (!query || query.trim() === '') {
        throw new Error('Search query must not be empty');
      }

      // Search matching documents
      const results = await this.vectorStore.similaritySearch(query, k);

      // Map back to our simple structured format
      return results.map(doc => ({
        text: doc.pageContent,
        metadata: doc.metadata
      }));
    } catch (error) {
      console.error('Error in VectorStoreService.similaritySearch:', error.message);
      throw new Error(`ChromaDB similarity search failed: ${error.message}`);
    }
  }
}

module.exports = new VectorStoreService();
