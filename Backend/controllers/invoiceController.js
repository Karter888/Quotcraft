const db = require('../config/database');
const { StatusCodes } = require('http-status-codes');
const { generatePDF } = require('../services/pdfService');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const handlebars = require('handlebars');

// Helper function to calculate total amount from line items
const calculateTotalAmount = (items) => {
    if (!Array.isArray(items)) {
        return 0;
    }

    const subtotal = items.reduce((acc, item) => {
        const quantity = parseFloat(item.quantity) || 0;
        const unitPrice = parseFloat(item.unitPrice) || 0;
        return acc + (quantity * unitPrice);
    }, 0);

    // This is a placeholder for tax calculation. The schema only has total_amount.
    // TODO: In a real-world scenario, tax should be configurable, not hardcoded.
    const tax = subtotal * 0.10; // Example: 10% tax.
    const total = subtotal + tax;

    return parseFloat(total.toFixed(2));
};

// Create a new invoice
const createInvoice = async (req, res) => {
    const {
        businessId,
        userId,
        receiverCompany,
        dueDate,
        items, // Expected: [{ description, quantity, unitPrice }]
        notes,
        status = 'Draft', // Default status: Draft, Sent, Paid, Overdue, Canceled
        quotationId = null // Optional: link to a quotation
    } = req.body;

    if (!businessId || !userId || !receiverCompany || !dueDate || !items || !items.length) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide businessId, userId, receiverCompany, dueDate, and at least one item.' });
    }

    try {
        // Backend calculation of totals for data integrity
        const totalAmount = calculateTotalAmount(items);
        const invoiceId = uuidv4();

        // Note: The schema has `date_created` which defaults to NOW(), so we don't need to pass it.
        // The old `issueDate` field is now handled by `date_created`.
        const { rows: [invoice] } = await db.query(
            `INSERT INTO invoices (id, business_id, user_id, receiver_company, due_date, items, total_amount, notes, status, quotation_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING *`,
            [invoiceId, businessId, userId, receiverCompany, dueDate, JSON.stringify(items), totalAmount, notes, status, quotationId]
        );

        // If an invoice is created from a quotation, you might want to update the quotation's status.
        if (quotationId) {
            await db.query(`UPDATE quotations SET status = 'invoiced' WHERE id = $1 AND business_id = $2`, [quotationId, businessId]);
        }

        res.status(StatusCodes.CREATED).json({ invoice });
    } catch (error) {
        console.error('Error creating invoice:', error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while creating the invoice.' });
    }
};

// Get all invoices for a business
const getInvoicesByBusiness = async (req, res) => {
    const { businessId } = req.params;

    try {
        const { rows: invoices } = await db.query(
            'SELECT id, receiver_company, total_amount, status, date_created, due_date FROM invoices WHERE business_id = $1 ORDER BY date_created DESC',
            [businessId]
        );
        res.status(StatusCodes.OK).json({ invoices });
    } catch (error) {
        console.error('Error fetching invoices:', error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while fetching invoices.' });
    }
};

// Get a single invoice by ID
const getInvoiceById = async (req, res) => {
    const { id } = req.params;

    try {
        const { rows: [invoice] } = await db.query('SELECT * FROM invoices WHERE id = $1', [id]);

        if (!invoice) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: `No invoice found with id ${id}` });
        }

        res.status(StatusCodes.OK).json({ invoice });
    } catch (error) {
        console.error(`Error fetching invoice ${id}:`, error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while fetching the invoice.' });
    }
};

// Update an invoice by ID
const updateInvoice = async (req, res) => {
    const { id } = req.params;
    const { receiverCompany, dueDate, items, notes, status } = req.body;

    if (!receiverCompany || !dueDate || !items || !items.length) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide receiverCompany, dueDate, and at least one item.' });
    }

    try {
        const totalAmount = calculateTotalAmount(items);

        const { rows: [updatedInvoice] } = await db.query(
            `UPDATE invoices
             SET receiver_company = $1, due_date = $2, items = $3, total_amount = $4, notes = $5, status = $6, updated_at = NOW()
             WHERE id = $7 RETURNING *`,
            [receiverCompany, dueDate, JSON.stringify(items), totalAmount, notes, status, id]
        );

        if (!updatedInvoice) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: `No invoice found with id ${id}` });
        }

        res.status(StatusCodes.OK).json({ invoice: updatedInvoice });
    } catch (error) {
        console.error(`Error updating invoice ${id}:`, error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while updating the invoice.' });
    }
};

// Delete an invoice by ID
const deleteInvoice = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query('DELETE FROM invoices WHERE id = $1', [id]);

        if (result.rowCount === 0) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: `No invoice found with id ${id}` });
        }

        res.status(StatusCodes.OK).json({ msg: 'Invoice deleted successfully.' });
    } catch (error) {
        console.error(`Error deleting invoice ${id}:`, error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while deleting the invoice.' });
    }
};

// Generate PDF for an invoice (by id)
const generateInvoicePdf = async (req, res) => {
    const { id } = req.params;

    try {
        let { rows: [invoice] } = await db.query('SELECT * FROM invoices WHERE id = $1', [id]);

        if (!invoice) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: `No invoice found with id ${id}` });
        }

        // If the invoice is a draft, update its status to 'Sent' before generating the PDF.
        if (invoice.status === 'Draft') {
            const { rows: [updatedInvoice] } = await db.query(
                `UPDATE invoices SET status = 'Sent', updated_at = NOW() WHERE id = $1 RETURNING *`,
                [id]
            );
            invoice = updatedInvoice; // Use the updated invoice data
        }

        // Fetch related business and user info
        const { rows: [business] } = await db.query('SELECT * FROM businesses WHERE business_id = $1', [invoice.business_id]);
        const { rows: [user] } = await db.query('SELECT first_name, last_name FROM users WHERE id = $1', [invoice.user_id]);
        if (!business) {
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: `Business details not found for the invoice.` });
        }

        // Safely parse items
        let itemsList = [];
        try {
            itemsList = typeof invoice.items === 'string' ? JSON.parse(invoice.items) : invoice.items || [];
        } catch (parseError) {
            console.error(`Error parsing items for invoice ${id}:`, parseError);
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'Failed to parse invoice items.' });
        }

        // Prepare data for the template
        const items = itemsList.map(item => {
            const qty = parseFloat(item.quantity) || 0;
            const unit = parseFloat(item.unitPrice) || 0;
            return {
                description: item.description || '',
                quantity: qty,
                unitPrice: unit,
                lineTotal: +(qty * unit)
            };
        });

        const data = {
            invoiceId: invoice.id,
            dateCreated: new Date(invoice.date_created).toLocaleDateString(),
            dueDate: new Date(invoice.due_date).toLocaleDateString(),
            receiverCompany: invoice.receiver_company,
            receiverAddress: '', // Not in schema
            receiverEmail: '',
            receiverPhone: '',
            items,
            taxRate: 0,
            subtotal: items.reduce((s, it) => s + (it.lineTotal || 0), 0),
            taxAmount: 0,
            total: invoice.total_amount,
            businessName: business.name,
            logoUrl: (business.template_settings && business.template_settings.logoUrl) || '',
            address: (business.template_settings && business.template_settings.address) || '',
            phoneNumber: (business.template_settings && business.template_settings.phoneNumber) || '',
            email: (business.template_settings && business.template_settings.email) || '',
            preparedBy: user ? `${user.first_name} ${user.last_name}` : 'N/A',
            receivedBy: ''
        };

        const { buffer, filename } = await generatePDF('invoice', data);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.send(buffer);
    } catch (error) {
        console.error(`Error generating PDF for invoice ${id}:`, error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while generating the PDF.' });
    }
};

// createInvoicePdf - generate invoice PDF from posted payload
const createInvoicePdf = async (req, res) => {
  try {
    const payload = req.body || {};
    payload.invoiceId = payload.invoiceId || uuidv4();

    const { buffer, filename } = await generatePDF('invoice', payload);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length
    });
    return res.send(buffer);
  } catch (err) {
    console.error('createInvoicePdf error', err);
    return res.status(500).json({ error: 'Failed to generate invoice PDF' });
  }
};

async function generateInvoicePdfFromTemplate(req, res) {
  try {
    const { id } = req.params;
    const { rows: invRows } = await db.query('SELECT * FROM invoices WHERE id = $1', [id]);
    if (!invRows.length) return res.status(404).json({ error: 'Invoice not found' });
    const invoice = invRows[0];

    const { rows: bRows } = await db.query('SELECT * FROM businesses WHERE id = $1', [invoice.business_id]);
    const business = bRows[0] || {};

    let logoPath = business.logo_path || path.join(__dirname, '..', 'public', 'logo.png');
    if (!path.isAbsolute(logoPath)) logoPath = path.join(__dirname, '..', 'public', logoPath);

    let logoDataUri = '';
    try {
      const logoBuffer = fs.readFileSync(logoPath);
      const ext = path.extname(logoPath).slice(1) || 'png';
      logoDataUri = `data:image/${ext};base64,${logoBuffer.toString('base64')}`;
    } catch (err) {
      console.warn('Could not read logo file:', logoPath, err.message);
      logoDataUri = '';
    }

    const templatePath = path.join(__dirname, '..', 'templates', 'invoiceTemplate.hbs');
    const templateSource = fs.readFileSync(templatePath, 'utf8');
    const template = handlebars.compile(templateSource);

    const html = template(Object.assign({}, invoice, business, { logo: logoDataUri }));

    const pdfBuffer = await pdfService.generatePdfFromHtml(html);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=invoice-${invoice.id}.pdf`,
      'Content-Length': pdfBuffer.length,
    });
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('Failed to generate invoice PDF:', error);
    return res.status(500).json({ error: 'Failed to generate PDF' });
  }
}

module.exports = {
    createInvoice,
    getInvoicesByBusiness,
    getInvoiceById,
    updateInvoice,
    deleteInvoice,
    generateInvoicePdf,
    createInvoicePdf,
    generateInvoicePdfFromTemplate
};