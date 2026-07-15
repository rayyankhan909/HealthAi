const pdf = require('pdf-parse');

/**
 * Service to handle PDF parsing and text extraction.
 */
class PDFService {
  /**
   * Extracts text from a PDF buffer page-by-page.
   * @param {Buffer} pdfBuffer - The raw PDF file buffer.
   * @returns {Promise<Array<{pageNumber: number, text: string}>>} - Array of pages with page numbers and text.
   */
  async extractTextByPage(pdfBuffer) {
    try {
      if (!pdfBuffer || pdfBuffer.length === 0) {
        throw new Error('Empty PDF buffer provided');
      }

      const pages = [];
      let pageCounter = 0;

      // Custom page renderer to intercept text extraction page-by-page
      const pagerender = async (pageData) => {
        // Synchronously capture the page number when this page's render starts
        pageCounter++;
        const pageNum = pageCounter;

        const textContent = await pageData.getTextContent();
        let lastY, text = '';
        
        for (const item of textContent.items) {
          // Add a newline when vertical position (Y coordinate) changes
          if (lastY === undefined || lastY === item.transform[5]) {
            text += item.str;
          } else {
            text += '\n' + item.str;
          }
          lastY = item.transform[5];
        }

        pages.push({
          pageNumber: pageNum,
          text: text.trim()
        });

        return text;
      };

      // Call pdf-parse with our custom page renderer
      await pdf(pdfBuffer, { pagerender });

      // Sort pages to ensure they are strictly ordered, in case of async callback resolution order
      pages.sort((a, b) => a.pageNumber - b.pageNumber);

      if (pages.length === 0) {
        throw new Error('No readable text could be extracted from this PDF');
      }

      return pages;
    } catch (error) {
      console.error('Error in PDFService.extractTextByPage:', error.message);
      throw new Error(`PDF Parsing failed: ${error.message}`);
    }
  }
}

module.exports = new PDFService();
