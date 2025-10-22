const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');

// CRUD routes
// Create a new invoice
router.post('/', invoiceController.createInvoice);

// Get all invoices for a business
router.get('/business/:businessId', invoiceController.getInvoicesByBusiness);

// Get a single invoice by ID
router.get('/:id', invoiceController.getInvoiceById);

// Update an invoice by ID
router.put('/:id', invoiceController.updateInvoice);

// Delete an invoice by ID
router.delete('/:id', invoiceController.deleteInvoice);

// Generate PDF for an invoice
router.get('/:id/pdf', invoiceController.generateInvoicePdf);

module.exports = router;
