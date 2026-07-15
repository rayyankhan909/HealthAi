const vectorStoreService = require('../services/vectorStoreService');
const geminiService = require('../services/geminiService');

/**
 * Controller to handle chatbot questions using RAG.
 */
class ChatController {
  async askQuestion(req, res, next) {
    try {
      const { question, history } = req.body;

      if (!question || question.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Question is required.',
          data: {}
        });
      }

      console.log(`Received question: "${question}"`);

      // 1. Query ChromaDB for top-k similar chunks
      let relevantChunks = [];
      try {
        relevantChunks = await vectorStoreService.similaritySearch(question, 6);
      } catch (dbError) {
        console.error('ChromaDB query error:', dbError.message);
        // If DB query fails (e.g. collection doesn't exist yet because no files uploaded)
        return res.status(200).json({
          success: true,
          message: 'Question processed.',
          data: {
            answer: 'No healthcare documents have been uploaded or processed yet. Please upload a PDF document first.',
            sources: []
          }
        });
      }

      // If no chunks returned (empty collection)
      if (relevantChunks.length === 0) {
        return res.status(200).json({
          success: true,
          message: 'Question processed.',
          data: {
            answer: 'No relevant information could be found. Please upload a healthcare PDF containing relevant information first.',
            sources: []
          }
        });
      }

      // 2. Extract unique source citations (document name + page number)
      const sources = [];
      const seenSources = new Set();
      
      relevantChunks.forEach(chunk => {
        const docName = chunk.metadata.documentName;
        const pageNum = chunk.metadata.pageNumber;
        const sourceKey = `${docName}_p${pageNum}`;

        if (!seenSources.has(sourceKey)) {
          seenSources.add(sourceKey);
          sources.push({
            documentName: docName,
            pageNumber: pageNum
          });
        }
      });

      // 3. Construct context by concatenating chunk text with labels
      const context = relevantChunks
        .map(chunk => `[Document: ${chunk.metadata.documentName}, Page: ${chunk.metadata.pageNumber}]\n${chunk.text}`)
        .join('\n\n---\n\n');

      // 4. Generate answer from Gemini LLM using injected context and history
      const answer = await geminiService.generateAnswer(context, question, history || []);

      // Return answer + source citations
      return res.status(200).json({
        success: true,
        message: 'Question answered successfully.',
        data: {
          answer,
          sources
        }
      });
    } catch (error) {
      console.error('Chat controller failed:', error.message);
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to process question',
        data: {}
      });
    }
  }
}

module.exports = new ChatController();
