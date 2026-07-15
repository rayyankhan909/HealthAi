import axios from 'axios';

// Backend port is 5000, so base API url is http://localhost:5000/api
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

/**
 * Health check to verify backend server status
 */
export const checkHealth = async () => {
  try {
    const response = await apiClient.get('/health');
    return response.data;
  } catch (error) {
    console.error('API health check failed:', error.message);
    throw new Error(error.response?.data?.message || 'Server is unreachable');
  }
};

/**
 * Uploads a PDF file with progress monitoring
 * @param {File} file - The PDF file object
 * @param {Function} onUploadProgress - Callback for progress events
 */
export const uploadPDF = async (file, onUploadProgress) => {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(percentCompleted);
        }
      }
    });
    return response.data;
  } catch (error) {
    console.error('API PDF upload failed:', error.message);
    throw new Error(error.response?.data?.message || 'Failed to upload PDF');
  }
};

/**
 * Submits a question along with conversation memory context
 * @param {string} question - The user's prompt
 * @param {Array<{role: string, content: string}>} history - Previous messages
 */
export const askQuestion = async (question, history = []) => {
  try {
    const response = await apiClient.post('/chat', {
      question,
      history
    });
    return response.data;
  } catch (error) {
    console.error('API chat question failed:', error.message);
    throw new Error(error.response?.data?.message || 'Failed to retrieve answer');
  }
};

export default apiClient;
