// src/pages/QuotationForm.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { Container, Box, Typography, TextField, Button, Grid, Paper, IconButton } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';

const QuotationForm = () => {
  const [formData, setFormData] = useState({
    receiverCompany: '',
    dueDate: '',
    notes: '',
    terms: '',
    taxRate: '',
    preparedBy: '',
    receivedBy: '',
    logoUrl: '', // added
    items: [{ description: '', quantity: '', unitPrice: '', lineTotal: '0.00' }],
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleItemChange = (index, e) => {
    const { name, value } = e.target;
    const newItems = [...formData.items];
    newItems[index][name] = value;

    if (name === 'quantity' || name === 'unitPrice') {
      const qty = parseFloat(newItems[index].quantity) || 0;
      const price = parseFloat(newItems[index].unitPrice) || 0;
      newItems[index].lineTotal = (qty * price).toFixed(2);
    }

    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const handleAddItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: '', unitPrice: '', lineTotal: '0.00' }]
    }));
  };

  const handleRemoveItem = (index) => {
    const newItems = [...formData.items];
    newItems.splice(index, 1);
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const calculateTotal = () => {
    const subtotal = formData.items.reduce((sum, item) => {
      const quantity = parseFloat(item.quantity || 0);
      const unitPrice = parseFloat(item.unitPrice || 0);
      return sum + (quantity * unitPrice);
    }, 0);
    const taxRate = parseFloat(formData.taxRate || 0) / 100;
    const tax = subtotal * taxRate;
    return (subtotal + tax).toFixed(2);
  };

  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  // upload logo file handler (same logic as invoice)
  const handleLogoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await axios.post(`${API_BASE}/api/v1/uploads`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const url = res.data?.url;
      if (url) setFormData(prev => ({ ...prev, logoUrl: url }));
    } catch (err) {
      console.error('Logo upload failed', err?.response?.data || err.message || err);
      alert('Logo upload failed');
    }
  };

  const handleGeneratePdf = async () => {
    try {
      const token = localStorage.getItem('token');
      const userString = localStorage.getItem('user');
      if (!userString || !token) throw new Error('Not authenticated');

      const user = JSON.parse(userString);
      const dataToSend = {
        businessId: user.businessId || user.business_id || null,
        userId: user.id || user.userId || null,
        receiverCompany: formData.receiverCompany || '',
        expirationDate: formData.dueDate || formData.expirationDate || '',
        logoUrl: formData.logoUrl || '', // <- include uploaded URL or pasted URL
        items: (formData.items || []).map(i => ({
          description: i.description || '',
          quantity: Number(i.quantity || 0),
          unitPrice: Number(i.unitPrice || 0)
        })),
        tax_rate: Number(formData.taxRate || 0),
        prepared_by: formData.preparedBy || '',
        received_by: formData.receivedBy || '',
        notes: formData.notes || ''
      };

      // ensure these before submit
      if (!dataToSend.businessId) dataToSend.businessId = user.businessId;
      if (!dataToSend.receiverCompany || !dataToSend.expirationDate || !Array.isArray(dataToSend.items) || dataToSend.items.length === 0) {
        alert('Provide receiverCompany, expirationDate and at least one item');
        return;
      }

      if (!dataToSend.businessId || !dataToSend.userId) throw new Error('Missing businessId/userId (log in required).');
      if (!dataToSend.receiverCompany) throw new Error('Receiver company is required.');

      // create quotation record
      const saveRes = await axios.post(`${API_BASE}/api/v1/quotations`, dataToSend, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      });

      const quotationId = saveRes.data?.quotation?.id || saveRes.data?.id;
      if (!quotationId) throw new Error('No quotation id returned from server');

      // request PDF
      const pdfRes = await axios.get(`${API_BASE}/api/v1/quotations/${quotationId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([pdfRes.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `quotation-${quotationId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      const serverData = err?.response?.data || err?.message || err;
      alert(`Failed to generate PDF: ${JSON.stringify(serverData)}`);
    }
  };

  return (
    <Container component="main" maxWidth="md">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          New Quotation
        </Typography>

        <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Receiver Company"
                name="receiverCompany"
                value={formData.receiverCompany}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Due Date"
                name="dueDate"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={formData.dueDate}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Prepared by"
                name="preparedBy"
                value={formData.preparedBy}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Received by"
                name="receivedBy"
                value={formData.receivedBy}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Tax rate (%)"
                name="taxRate"
                type="number"
                value={formData.taxRate}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Logo URL (or upload below)"
                name="logoUrl"
                value={formData.logoUrl}
                onChange={(e) => setFormData(prev => ({ ...prev, logoUrl: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12} sm={6} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Button variant="outlined" component="label">
                Upload Logo
                <input hidden accept="image/*" type="file" onChange={handleLogoFile} />
              </Button>
              {formData.logoUrl ? <img src={formData.logoUrl} alt="logo" style={{ maxHeight: 48, maxWidth: 120 }} /> : null}
            </Grid>
          </Grid>
        </Paper>

        <Typography variant="h6" gutterBottom>
          Items
        </Typography>
        <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
          {formData.items.map((item, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={item.description}
                onChange={(e) => handleItemChange(index, e)}
              />
              <TextField
                label="Quantity"
                name="quantity"
                type="number"
                value={item.quantity}
                onChange={(e) => handleItemChange(index, e)}
                sx={{ width: '100px' }}
              />
              <TextField
                label="Unit Price"
                name="unitPrice"
                type="number"
                value={item.unitPrice}
                onChange={(e) => handleItemChange(index, e)}
                sx={{ width: '120px' }}
              />
              <TextField
                label="Total"
                name="lineTotal"
                value={item.lineTotal}
                InputProps={{ readOnly: true }}
                sx={{ width: '120px' }}
              />
              <IconButton onClick={() => handleRemoveItem(index)} aria-label="delete">
                <DeleteIcon />
              </IconButton>
            </Box>
          ))}
          <Button onClick={handleAddItem} variant="outlined" sx={{ mt: 2 }}>
            Add Item
          </Button>
        </Paper>

        <Box sx={{ textAlign: 'right', mb: 4 }}>
          <Typography variant="h6">Total: {calculateTotal()}</Typography>
        </Box>

        <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Notes"
            name="notes"
            value={formData.notes}
            onChange={handleInputChange}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Terms"
            name="terms"
            value={formData.terms}
            onChange={handleInputChange}
          />
        </Paper>

        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button variant="contained" onClick={handleGeneratePdf}>
            Generate & Download PDF
          </Button>
        </Box>
      </Box>
    </Container>
  );
};

export default QuotationForm;