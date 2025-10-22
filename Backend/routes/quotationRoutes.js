const express = require('express');
const router = express.Router();
const quotationController = require('../controllers/quotationController');

// Create a quotation PDF from a payload without saving
router.post('/pdf', quotationController.createQuotationPdf);

// Create a new quotation
router.post('/', quotationController.createQuotation);

// Get all quotations for a business
router.get('/business/:businessId', quotationController.getQuotationsByBusiness);

// Get a single quotation by ID
router.get('/:id', quotationController.getQuotationById);

// Update a quotation by ID
router.put('/:id', quotationController.updateQuotation);

// Delete a quotation by ID
router.delete('/:id', quotationController.deleteQuotation);

// Generate PDF for a quotation
router.get('/:id/pdf', quotationController.generateQuotationPdf);

module.exports = router;
