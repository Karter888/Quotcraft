// src/pages/TemplateEditor.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Box, Typography, TextField, Button, Paper, Alert, CircularProgress, Avatar } from '@mui/material';
import axios from 'axios';

const TemplateEditor = () => {
  const [templateSettings, setTemplateSettings] = useState({
    logoUrl: '',
    address: '',
    phoneNumber: '',
    email: '',
  });
  const [status, setStatus] = useState({ message: '', severity: 'info' });
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const clearStatus = () => setStatus({ message: '', severity: 'info' });

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const userString = localStorage.getItem('user');
      if (!userString || !token) {
        setStatus({ message: 'User not logged in. Redirecting...', severity: 'error' });
        setTimeout(() => navigate('/'), 2000);
        return;
      }
      const user = JSON.parse(userString);
      if (!user || !user.businessId) {
        setStatus({ message: 'Failed to load settings: Invalid user data.', severity: 'error' });
        return;
      }
      const response = await axios.get(`http://localhost:3001/api/v1/businesses/${user.businessId}/template`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const fetchedSettings = response.data?.templateSettings || response.data?.settings || response.data;
      if (fetchedSettings && typeof fetchedSettings === 'object') {
        // normalize keys
        setTemplateSettings(prev => ({
          ...prev,
          logoUrl: fetchedSettings.logo_path ?? fetchedSettings.logoUrl ?? fetchedSettings.logoUrl ?? prev.logoUrl,
          address: fetchedSettings.address ?? fetchedSettings.business_address ?? prev.address,
          phoneNumber: fetchedSettings.phoneNumber ?? fetchedSettings.phone_number ?? prev.phoneNumber,
          email: fetchedSettings.email ?? prev.email,
        }));
        // preview if logoUrl present and seems absolute or relative
        const logo = fetchedSettings.logo_path ?? fetchedSettings.logoUrl ?? '';
        if (logo) setPreviewUrl(logo.startsWith('http') ? logo : `http://localhost:3001/${logo}`);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        setStatus({ message: 'Authentication failed. Please log in again. Redirecting...', severity: 'error' });
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setTimeout(() => navigate('/'), 2000);
      } else {
        setStatus({ message: 'Failed to load settings. Please check your network connection and try again.', severity: 'error' });
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setTemplateSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setSelectedFile(file || null);
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl('');
    }
  };

  const uploadLogo = async () => {
    if (!selectedFile) {
      setStatus({ message: 'No file selected to upload.', severity: 'error' });
      return null;
    }
    try {
      setUploading(true);
      const token = localStorage.getItem('token');
      const form = new FormData();
      form.append('file', selectedFile);
      // Upload endpoint - adapt if your backend path differs
      const resp = await axios.post('http://localhost:3001/api/v1/uploads', form, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      // backend might return { path } or { filePath } or { url }
      const path = resp.data?.path || resp.data?.filePath || resp.data?.filename || resp.data?.url;
      if (!path) {
        setStatus({ message: 'Upload succeeded but server did not return file path.', severity: 'warning' });
        return null;
      }
      // store URL/path in templateSettings; if relative, keep relative so backend can resolve.
      setTemplateSettings(prev => ({ ...prev, logoUrl: path }));
      // preview - prefer absolute url when returned; otherwise construct from backend public folder
      setPreviewUrl(path.startsWith('http') ? path : `http://localhost:3001/${path}`);
      setStatus({ message: 'Logo uploaded successfully.', severity: 'success' });
      return path;
    } catch (err) {
      console.error('Upload failed:', err);
      setStatus({ message: 'Logo upload failed. See console for details.', severity: 'error' });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    clearStatus();
    try {
      const token = localStorage.getItem('token');
      const userString = localStorage.getItem('user');
      if (!userString) {
        setStatus({ message: 'Failed to save settings: User not logged in.', severity: 'error' });
        return;
      }
      const user = JSON.parse(userString);
      if (!user || !user.businessId) {
        setStatus({ message: 'Failed to save settings: Invalid user data.', severity: 'error' });
        return;
      }

      // If user selected a new file but hasn't pressed upload, upload it automatically
      if (selectedFile && !templateSettings.logoUrl) {
        const uploaded = await uploadLogo();
        if (!uploaded) return;
      }

      // Normalize payload to typical backend names (logo_path, phone_number)
      const payload = {
        logo_path: templateSettings.logoUrl,
        address: templateSettings.address,
        phone_number: templateSettings.phoneNumber,
        email: templateSettings.email,
      };

      await axios.put(`http://localhost:3001/api/v1/businesses/${user.businessId}/template`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStatus({ message: 'Settings saved successfully!', severity: 'success' });
    } catch (error) {
      console.error('Error saving settings:', error);
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        setStatus({ message: 'Authentication failed. Please log in again.', severity: 'error' });
      } else {
        setStatus({ message: 'Failed to save settings. Please check your network connection.', severity: 'error' });
      }
    }
  };

  return (
    <Container component="main" maxWidth="sm">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Template Editor
        </Typography>
        {status.message && <Alert severity={status.severity} onClose={clearStatus}>{status.message}</Alert>}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Paper elevation={3} sx={{ p: 4, mt: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <input
                id="logo-upload"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <label htmlFor="logo-upload">
                <Button variant="outlined" component="span" sx={{ mr: 2 }}>
                  Choose Logo
                </Button>
              </label>
              <Button
                variant="contained"
                onClick={uploadLogo}
                disabled={!selectedFile || uploading}
                sx={{ mr: 2 }}
              >
                {uploading ? 'Uploading...' : 'Upload Logo'}
              </Button>
              {previewUrl && (
                <Avatar src={previewUrl} variant="square" sx={{ width: 80, height: 80 }} />
              )}
            </Box>

            <TextField
              fullWidth
              label="Logo URL (or use upload)"
              name="logoUrl"
              value={templateSettings.logoUrl || ''}
              onChange={handleChange}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Business Address"
              name="address"
              value={templateSettings.address || ''}
              onChange={handleChange}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Phone Number"
              name="phoneNumber"
              value={templateSettings.phoneNumber || ''}
              onChange={handleChange}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Email"
              name="email"
              value={templateSettings.email || ''}
              onChange={handleChange}
              sx={{ mb: 2 }}
            />
            <Button variant="contained" onClick={handleSave}>
              Save Settings
            </Button>
             <Button variant="outlined" onClick={() => navigate('/dashboard')} sx={{ mr: 2 }} >
              Go to Dashboard
            </Button>
          </Paper>
        )}
      </Box>
    </Container>
  );
};

export default TemplateEditor;