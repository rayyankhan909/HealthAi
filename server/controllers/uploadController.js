const fs = require('fs');
const pdfService = require('../services/pdfService');
const chunkingService = require('../services/chunkingService');
const vectorStoreService = require('../services/vectorStoreService');

/**
 * Controller to handle PDF uploads and ingestion into ChromaDB.
 */
class UploadController {
  async uploadPDF(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded or invalid file type. Please upload a PDF.',
          data: {}
        });
      }

      const filePath = req.file.path;
      const documentName = req.file.originalname;

      console.log(`Processing upload: ${documentName}`);

      // 1. Read PDF file buffer
      const fileBuffer = fs.readFileSync(filePath);

      // 2. Extract text page-by-page
      const pages = await pdfService.extractTextByPage(fileBuffer);
      console.log(`Extracted ${pages.length} pages from ${documentName}`);

      // 3. Split pages into semantic chunks
      const chunks = await chunkingService.splitPages(pages, documentName);
      console.log(`Generated ${chunks.length} chunks for ${documentName}`);

      // 4. Send chunks to Vector Store (ChromaDB embeds them under the hood)
      await vectorStoreService.addChunks(chunks);

      // 5. Clean up temporary uploaded file from server uploads folder
      try {
        fs.unlinkSync(filePath);
      } catch (unlinkError) {
        console.error('Failed to delete temporary file:', unlinkError.message);
      }

      // Return success response in unified format
      return res.status(200).json({
        success: true,
        message: 'PDF processed, embedded, and stored in ChromaDB successfully.',
        data: {
          documentName: documentName,
          pagesCount: pages.length,
          chunksCount: chunks.length
        }
      });
    } catch (error) {
      // Clean up uploaded file in case of failure
      if (req.file && fs.existsSync(req.file.path)) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.error('Failed to clean up file after error:', unlinkError.message);
        }
      }
      console.error('Upload controller failed:', error.message);
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to process PDF',
        data: {}
      });
    }
  }
}

module.exports = new UploadController();
