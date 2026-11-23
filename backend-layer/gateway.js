const express = require('express');
const cors = require('cors');
const axios = require('axios');

function createApp({ aiUrl = process.env.AI_LAYER_URL || 'http://127.0.0.1:3000', timeout = 230000 } = {}) {
  const app = express();
  const origins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',');
  app.use(cors({ origin: origins }));
  app.use(express.json({ limit: '512kb' }));
  app.get('/health', (_req, res) => res.json({ success: true, service: 'backend-layer', status: 'ok' }));

  async function forward(req, res, path) {
    try {
      const upstream = await axios({ url: `${aiUrl}${path}`, method: req.method, data: req.method === 'GET' ? undefined : req.body, timeout });
      res.status(upstream.status).json({ success: true, data: upstream.data });
    } catch (error) {
      let status = error.response?.status || (error.code === 'ECONNABORTED' ? 504 : 503);
      const detail = error.response?.data?.detail;
      let message = 'The AI service is unavailable. Check that the Python service is running.';
      if (status === 504) message = 'The request timed out. For blog generation, reopen the draft to check its saved progress before retrying.';
      if (Array.isArray(detail)) message = detail.map(item => `${item.loc?.slice(1).join('.') || 'input'}: ${item.msg}`).join('; ');
      else if (typeof detail === 'string' && status < 500) message = detail;
      // Only return known, curated service errors, never arbitrary upstream HTML or tracebacks.
      else if (typeof detail === 'string' && /^(Set ANTHROPIC|Anthropic |AI generation |Could not connect to Anthropic|The generated response|The AI (did not|returned|service could))/.test(detail)) message = detail;
      res.status(status).json({ success: false, error: message });
    }
  }
  app.post('/api/chat', (req, res) => {
    if (typeof req.body.message !== 'string' || !req.body.message.trim()) return res.status(400).json({ success: false, error: 'message is required and must be a string' });
    return forward(req, res, '/chat');
  });
  app.get('/api/status', (req, res) => forward(req, res, '/health'));
  app.get('/api/blogs', (req, res) => forward(req, res, '/blogs'));
  app.post('/api/blogs/outline', (req, res) => forward(req, res, '/blogs/outline'));
  app.post('/api/seo/advice', (req, res) => forward(req, res, '/seo/advice'));
  app.get('/api/blogs/:id', (req, res) => forward(req, res, `/blogs/${encodeURIComponent(req.params.id)}`));
  app.put('/api/blogs/:id', (req, res) => forward(req, res, `/blogs/${encodeURIComponent(req.params.id)}`));
  app.post('/api/blogs/:id/generate', (req, res) => forward(req, res, `/blogs/${encodeURIComponent(req.params.id)}/generate`));
  app.use((error, _req, res, _next) => res.status(error.status === 413 ? 413 : 400).json({ success: false, error: error.status === 413 ? 'Request is too large.' : 'Invalid JSON request.' }));
  return app;
}

module.exports = { createApp };
