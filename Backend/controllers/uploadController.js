const fs = require('fs');
const path = require('path');

exports.uploadSuccess = (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const filename = req.file.filename;

  // prefer explicit BASE_URL env var, otherwise build from request host
  const base = (process.env.BASE_URL && process.env.BASE_URL.replace(/\/$/, '')) || `${req.protocol}://${req.get('host')}`;
  const url = `${base}/uploads/${filename}`;

  return res.json({ url, filename });
}; 