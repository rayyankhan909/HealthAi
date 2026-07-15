const { RecursiveCharacterTextSplitter } = require('@langchain/textsplitters');

/**
 * Service to handle text chunking and splitting.
 */
class ChunkingService {
  constructor() {
    // Recommended config: size ~1000, overlap ~200
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200
    });
  }

  /**
   * Splits extracted pages into semantic chunks.
   * Splitting page-by-page ensures chunks do not bleed across unrelated pages, 
   * and preserves page numbers with 100% accuracy.
   * 
   * @param {Array<{pageNumber: number, text: string}>} pages - Extracted PDF pages.
   * @param {string} documentName - The name of the original PDF document.
   * @returns {Promise<Array<{id: string, text: string, metadata: {documentName: string, pageNumber: number, chunkIndex: number}}>>}
   */
  async splitPages(pages, documentName) {
    try {
      if (!pages || pages.length === 0) {
        throw new Error('No pages provided for chunking');
      }

      const chunks = [];
      let globalChunkIndex = 0;

      for (const page of pages) {
        if (!page.text || page.text.trim() === '') {
          // Skip empty pages
          continue;
        }

        // Split text of the current page
        const pageTextChunks = await this.splitter.splitText(page.text);

        for (const textChunk of pageTextChunks) {
          const trimmedChunk = textChunk.trim();
          if (!trimmedChunk) {
            // Skip empty chunks to prevent API/ChromaDB errors
            continue;
          }

          // Create a unique chunk ID
          const sanitizedDocName = documentName.replace(/[^a-zA-Z0-9.-]/g, '_');
          const chunkId = `${sanitizedDocName}-p${page.pageNumber}-c${globalChunkIndex}`;

          chunks.push({
            id: chunkId,
            text: trimmedChunk,
            metadata: {
              documentName: documentName,
              pageNumber: page.pageNumber,
              chunkIndex: globalChunkIndex
            }
          });

          globalChunkIndex++;
        }
      }

      if (chunks.length === 0) {
        throw new Error('No semantic chunks could be created from the document');
      }

      return chunks;
    } catch (error) {
      console.error('Error in ChunkingService.splitPages:', error.message);
      throw new Error(`Chunking failed: ${error.message}`);
    }
  }
}

module.exports = new ChunkingService();
