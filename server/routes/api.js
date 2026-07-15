const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const chatController = require('../controllers/chatController');

// GET /api/health - Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: "Healthcare AI RAG Chatbot API is healthy",
    data: {
      status: "healthy",
      timestamp: new Date()
    }
  });
});

// POST /api/upload - Upload and process PDF
router.post('/upload', (req, res, next) => {
  const upload = req.app.get('upload');
  if (!upload) {
    return res.status(500).json({
      success: false,
      message: 'Upload middleware not initialized.',
      data: {}
    });
  }

  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload failed',
        data: {}
      });
    }
    next();
  });
}, uploadController.uploadPDF);

// POST /api/chat - Ask question using RAG
router.post('/chat', chatController.askQuestion);

module.exports = router;
