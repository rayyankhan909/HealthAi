const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Service to interface with Google Gemini API models.
 */
class GeminiService {
  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('Warning: GEMINI_API_KEY is not set in environment variables.');
    }

    // Initialize the official Google GenAI SDK directly for fine-grained control
    this.genAI = new GoogleGenerativeAI(apiKey || "PLACEHOLDER_KEY");
    this.embeddingModel = this.genAI.getGenerativeModel({ model: "gemini-embedding-2" });

    // Initialize the chat model (gemini-3.5-flash) using official Google SDK directly
    this.chatModel = this.genAI.getGenerativeModel({
      model: "gemini-3.5-flash",
      generationConfig: {
        temperature: 0 // Keep temperature 0 for factual, deterministic healthcare answers
      }
    });

    // Expose a custom embeddings object that matches the LangChain Embeddings interface.
    // This allows it to be passed directly to the LangChain Chroma vector store constructor.
    this.embeddings = {
      embedQuery: async (text) => this.embedText(text),
      embedDocuments: async (texts) => this.embedDocuments(texts)
    };
  }

  /**
   * Helper utility to delay execution (used for rate-limit pacing)
   */
  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Generates a 3072-dimensional embedding vector for a single query text.
   * Includes rate-limit retry logic with exponential backoff.
   * @param {string} text - The input text query.
   * @returns {Promise<Array<number>>} - Vector embedding.
   */
  async embedText(text, retries = 5, initialDelay = 3000) {
    let delayMs = initialDelay;
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        if (!text || text.trim() === '') {
          throw new Error('Text must not be empty for embedding generation');
        }

        const response = await this.embeddingModel.embedContent(text);
        if (response && response.embedding && response.embedding.values && response.embedding.values.length > 0) {
          return response.embedding.values;
        }
        throw new Error("Invalid response structure received from Gemini Embeddings API");
      } catch (error) {
        const isRateLimit = error.message.includes("429") || error.message.toLowerCase().includes("quota");
        if (isRateLimit && attempt < retries) {
          console.warn(`[Gemini API] embedText rate limit hit. Retrying attempt ${attempt}/${retries} in ${delayMs}ms...`);
          await this.delay(delayMs);
          delayMs *= 2; // Exponential backoff
          continue;
        }
        throw new Error(`Embedding query failed: ${error.message}`);
      }
    }
  }

  /**
   * Generates embeddings for an array of document chunks in paced batches.
   * Features rate-limit detection and exponential backoff retries.
   * @param {Array<string>} texts - The input document chunks.
   * @returns {Promise<Array<Array<number>>>} - Array of vector embeddings.
   */
  async embedDocuments(texts) {
    const results = [];
    const batchSize = 30; // Small batch size to stay safely within free-tier request limits
    
    console.log(`[Gemini API] Requesting embeddings for ${texts.length} chunks...`);

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchNumber = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(texts.length / batchSize);
      
      console.log(`[Gemini API] Processing batch ${batchNumber}/${totalBatches} (size: ${batch.length})...`);
      
      let batchSuccess = false;
      let retries = 6;
      let delayMs = 3000;

      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          // Format requests for the raw batch API
          const requests = batch.map(t => ({
            content: { parts: [{ text: t }] }
          }));

          const response = await this.embeddingModel.batchEmbedContents({ requests });
          
          if (response && response.embeddings) {
            const values = response.embeddings.map(e => e.values);
            
            // Validate all vectors in this batch are non-empty
            values.forEach((v, index) => {
              if (!v || v.length === 0) {
                throw new Error(`Empty embedding generated at batch index ${index}`);
              }
            });

            results.push(...values);
            batchSuccess = true;
            break; // Success, break retry loop
          }
          throw new Error("Invalid batch response structure received from Gemini API");
        } catch (error) {
          const isRateLimit = error.message.includes("429") || error.message.toLowerCase().includes("quota");
          if (isRateLimit && attempt < retries) {
            console.warn(`[Gemini API] batchEmbedContents rate limit hit (Attempt ${attempt}/${retries}). Retrying batch in ${delayMs}ms...`);
            await this.delay(delayMs);
            delayMs *= 2.5; // Backoff aggressively
            continue;
          }
          throw error;
        }
      }

      if (!batchSuccess) {
        throw new Error(`Failed to generate embeddings for batch starting at index ${i} after maximum retries.`);
      }

      // Add a small delay between batches to stay under rate limits (100 RPM / free tier)
      if (i + batchSize < texts.length) {
        await this.delay(1500);
      }
    }

    return results;
  }

  /**
   * Generates an answer strictly using the provided context and conversation history.
   * @param {string} context - The retrieved document chunks concatenated.
   * @param {string} question - The user's question.
   * @param {Array<{role: string, content: string}>} history - Brief history of the chat.
   * @returns {Promise<string>} - The LLM's generated response.
   */
  async generateAnswer(context, question, history = []) {
    try {
      if (!question || question.trim() === '') {
        throw new Error('Question must not be empty');
      }

      // Format conversation history for context injection
      const formattedHistory = history
        .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
        .join('\n');

      // Construct a highly-constrained system prompt
      const prompt = `You are a professional Healthcare AI assistant. Your job is to answer the user's healthcare-related question based strictly on the provided context below.

Rules:
1. Answer the question using ONLY the retrieved context. Do not use any external or general medical knowledge not found in the context.
2. Scan the entire retrieved context thoroughly to identify all facts relevant to the question. Do not stop reading after finding the first relevant match.
3. If the user asks for abnormal values, out-of-range results, or issues, inspect all data carefully and list every single abnormal indicator. Report every parameter explicitly flagged as "Low", "High", "Borderline", "Critical", "Positive", or "Negative" in the report.
4. If a value lies within the numeric reference range but is explicitly labeled "Borderline" (such as Platelet Count 150000), do NOT ignore it. Mention it separately as "Borderline (within reference limit but flagged by the report)". Do not ignore report flags in favor of numeric ranges alone.
5. Always include any interpretation, clinician notes, or diagnostic remarks present in the context (such as "Further confirm for Anemia") if it is relevant.
6. If the context does not contain the answer or is insufficient to answer the question, state clearly, politely, and exactly: "I cannot find the answer in the provided documents." Do not invent or extrapolate.
7. Be professional, concise, and helpful.
8. Reference the source document name and page number (e.g. "[Source: document_name.pdf, Page: X]") if available in the context.

Retrieved Context:
---------------------
${context || 'No documents uploaded yet.'}
---------------------

Conversation History:
${formattedHistory || 'No previous conversation.'}

User Question: ${question}

Assistant:`;

      const response = await this.chatModel.generateContent(prompt);
      if (response && response.response) {
        return response.response.text();
      }
      throw new Error("Invalid response structure received from Gemini Chat API");
    } catch (error) {
      console.error('Error in GeminiService.generateAnswer:', error.message);
      throw new Error(`Answer generation failed: ${error.message}`);
    }
  }
}

module.exports = new GeminiService();
