const fs = require('fs');
const path = require('path');
const handlebars = require('handlebars');
const pdfService = require('../services/pdfService');
const db = require('../config/database');
const { StatusCodes } = require('http-status-codes');
const { generatePDF } = require('../services/pdfService');
const { v4: uuidv4 } = require('uuid');

// Helper function to safely parse items
const safeParseItems = (items) => {
    try {
        if (!items) return [];
        if (Array.isArray(items)) return items;
        const parsed = JSON.parse(items);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

// Helper function to parse tax rate
const parseTaxRate = (taxRate) => {
    try {
        const parsed = parseFloat(taxRate);
        return isNaN(parsed) ? 0 : parsed;
    } catch {
        return 0;
    }
};

// Helper function to calculate total amount from line items
const calculateTotalAmount = (items, taxRate = 0) => {
    if (!Array.isArray(items)) {
        return { total: 0, subtotal: 0, taxAmount: 0 };
    }

    let subtotal = 0;
    for (const item of items) {
        const quantity = Number(item.quantity ?? item.qty ?? 0);
        const unitPrice = Number(item.unitPrice ?? item.unit_price ?? item.unit ?? 0);
        subtotal += quantity * unitPrice;
    }

    const taxAmount = subtotal * (parseTaxRate(taxRate) / 100);
    const total = subtotal + taxAmount;

    return { total, subtotal, taxAmount };
};

// Create a new quotation
const createQuotation = async (req, res) => {
    // accept both camelCase and snake_case from clients
    const businessId = req.body.businessId || req.body.business_id || req.body.business;
    const userId = req.body.userId || req.body.user_id;
    const receiverCompany = req.body.receiverCompany || req.body.receiver_company;
    const expirationDate = req.body.expirationDate || req.body.expiration_date || req.body.dueDate || req.body.due_date;
    const parsedItems = safeParseItems(req.body.items || req.body.items_raw || req.body.itemsJson);
    const taxVal = (req.body.tax_rate ?? req.body.taxRate ?? 0);
    const notes = req.body.notes || '';

    if (!businessId || !receiverCompany || !expirationDate || !parsedItems.length) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide businessId (or business_id), receiverCompany, expirationDate, and at least one item.' });
    }

    try {
        const { total } = calculateTotalAmount(parsedItems, taxVal);
        const quotationId = uuidv4();

        // insert only columns that are expected to exist in the schema
        const { rows } = await db.query(
            `INSERT INTO quotations (id, business_id, user_id, receiver_company, expiration_date, items, total_amount, notes, status)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
            [quotationId, businessId, userId || null, receiverCompany, expirationDate, JSON.stringify(parsedItems), total, notes, 'Draft']
        );

        return res.status(StatusCodes.CREATED).json({ quotation: rows[0] });
    } catch (error) {
        console.error('Error creating quotation:', error);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while creating the quotation.' });
    }
};

// Get all quotations for a business
const getQuotationsByBusiness = async (req, res) => {
    // accept both route param styles
    const businessId = req.params.businessId || req.params.business_id;
    try {
        const { rows } = await db.query('SELECT * FROM quotations WHERE business_id = $1', [businessId]);
        return res.status(StatusCodes.OK).json({ quotations: rows });
    } catch (error) {
        console.error(`Error fetching quotations for business ${businessId}:`, error);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while fetching the quotations.' });
    }
};

// Get a single quotation by ID
const getQuotationById = async (req, res) => {
    const { id } = req.params;

    try {
        const { rows } = await db.query('SELECT * FROM quotations WHERE id = $1', [id]);
        const quotation = rows[0];

        if (!quotation) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: `No quotation found with id ${id}` });
        }

        return res.status(StatusCodes.OK).json({ quotation });
    } catch (error) {
        console.error(`Error fetching quotation ${id}:`, error);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while fetching the quotation.' });
    }
};

// Update a quotation by ID
const updateQuotation = async (req, res) => {
    const { id } = req.params;
    const { receiverCompany, expirationDate, items, notes, status, tax_rate, taxRate, logoUrl, logo_url, prepared_by, preparedBy, received_by, receivedBy } = req.body;
    const taxVal = (tax_rate ?? taxRate ?? 0);
    const parsedItems = safeParseItems(items);

    if (!receiverCompany || !expirationDate || !parsedItems.length) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide receiverCompany, expirationDate, and at least one item.' });
    }

    try {
        const { total, subtotal, taxAmount } = calculateTotalAmount(parsedItems, taxVal);

        const { rows: [updatedQuotation] } = await db.query(
            `UPDATE quotations 
             SET receiver_company = $1, expiration_date = $2, items = $3, total_amount = $4, subtotal = $5, tax_amount = $6, tax_rate = $7, notes = $8, status = $9, logo_url = $10, logoUrl = $11, prepared_by = $12, preparedBy = $13, received_by = $14, receivedBy = $15, updated_at = NOW()
             WHERE id = $16 RETURNING *`,
            [receiverCompany, expirationDate, JSON.stringify(parsedItems), total, subtotal, taxAmount, parseTaxRate(taxVal), notes, status, logo_url, logoUrl, prepared_by, preparedBy, received_by, receivedBy, id]
        );

        if (!updatedQuotation) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: `No quotation found with id ${id}` });
        }

        return res.status(StatusCodes.OK).json({ quotation: updatedQuotation });
    } catch (error) {
        console.error(`Error updating quotation ${id}:`, error);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while updating the quotation.' });
    }
};

// Delete a quotation by ID
const deleteQuotation = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query('DELETE FROM quotations WHERE id = $1', [id]);

        if (result.rowCount === 0) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: `No quotation found with id ${id}` });
        }

        return res.status(StatusCodes.OK).json({ msg: 'Quotation deleted successfully.' });
    } catch (error) {
        console.error(`Error deleting quotation ${id}:`, error);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred while deleting the quotation.' });
    }
};

// Generate PDF for a quotation (by id)
const generateQuotationPdf = async (req, res) => {
    const { id } = req.params;
    try {
        const { rows } = await db.query('SELECT * FROM quotations WHERE id = $1', [id]);
        const quotation = rows && rows[0];
        if (!quotation) return res.status(StatusCodes.NOT_FOUND).json({ msg: `Quotation ${id} not found` });

        // fetch business template settings if available
        const { rows: bRows } = await db.query('SELECT * FROM businesses WHERE business_id = $1', [quotation.business_id]);
        const business = bRows && bRows[0];

        // parse items safely (quotation.items may be json string)
        let items = [];
        try {
            items = typeof quotation.items === 'string' ? JSON.parse(quotation.items) : (quotation.items || []);
        } catch (e) {
            console.error('Failed to parse quotation items', e);
            items = [];
        }

        // resolve logo: prefer explicit on quotation, then business template settings
        let logoUrl = quotation.logoUrl || quotation.logo_url || '';
        if (!logoUrl && business && business.template_settings) {
            try {
                const tpl = typeof business.template_settings === 'string' ? JSON.parse(business.template_settings) : business.template_settings;
                logoUrl = tpl?.logoUrl || tpl?.logo_url || '';
            } catch (e) { /* ignore parse error */ }
        }

        // normalize items and totals
        const normalizedItems = (items || []).map(it => {
            const qty = Number(it.quantity ?? it.qty ?? 0);
            const unit = Number(it.unitPrice ?? it.unit_price ?? it.unit ?? 0);
            return { description: it.description || '', quantity: qty, unitPrice: unit, lineTotal: +(qty * unit) };
        });

        const subtotal = normalizedItems.reduce((s, i) => s + (i.lineTotal || 0), 0);
        const taxRate = Number(quotation.tax_rate ?? quotation.taxRate ?? 0);
        const taxAmount = +(subtotal * (taxRate / 100));
        const total = +(subtotal + taxAmount);

        // prefer explicit prepared_by on the quotation (do NOT auto-fill DB user full name here)
        const preparedByVal = quotation.prepared_by || quotation.preparedBy || '';
        const receivedByVal = quotation.received_by || quotation.receivedBy || '';

        const data = {
            invoiceId: quotation.id,
            dateCreated: quotation.date_created || quotation.created_at || new Date().toLocaleDateString(),
            dueDate: quotation.due_date || quotation.expiration_date || quotation.expirationDate || '',
            receiverCompany: quotation.receiver_company || '',
            receiverAddress: quotation.receiver_address || '',
            receiverEmail: quotation.receiver_email || '',
            receiverPhone: quotation.receiverPhone,
            phoneNumber: (business && business.phone) || '',
            email: (business && business.email) || '',
            preparedBy: preparedByVal,
            receivedBy: receivedByVal,
            notes: quotation.notes || ''
        };

        const { buffer, filename } = await generatePDF('quotation', data);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(buffer);
    } catch (err) {
        console.error('generateQuotationPdf error:', err.stack || err);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'Failed to generate PDF', error: String(err.message || err) });
    }
};

// Create quotation PDF from payload (no DB save required)
const createQuotationPdf = async (req, res) => {
    try {
        const payload = req.body || {};
        payload.invoiceId = payload.invoiceId || uuidv4();

        // normalize items
        const items = (payload.items || []).map(it => {
            const qty = Number(it.quantity ?? it.qty ?? 0);
            const unit = Number(it.unitPrice ?? it.unit_price ?? it.unit ?? 0);
            return { description: it.description || '', quantity: qty, unitPrice: unit, lineTotal: +(qty * unit) };
        });

        const subtotal = items.reduce((s, i) => s + (i.lineTotal || 0), 0);
        const taxRate = Number(payload.taxRate ?? payload.tax_rate ?? 0);
        const taxAmount = +(subtotal * (taxRate / 100));
        const total = +(subtotal + taxAmount);

        const data = {
            ...payload,
            items,
            subtotal,
            taxAmount,
            total,
            preparedBy: payload.preparedBy || payload.prepared_by || '',
            receivedBy: payload.receivedBy || payload.received_by || '',
            dateCreated: payload.dateCreated || payload.date_created || new Date().toLocaleDateString(),
            dueDate: payload.dueDate || payload.due_date || payload.expirationDate || payload.expiration_date || ''
        };

        const { buffer, filename } = await generatePDF('quotation', data);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', buffer.length);
        return res.send(buffer);
    } catch (err) {
        console.error('createQuotationPdf error:', err.stack || err);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'Failed to create PDF', error: String(err.message || err) });
    }
};

module.exports = {
    createQuotation,
    getQuotationsByBusiness,
    getQuotationById,
    updateQuotation,
    deleteQuotation,
    generateQuotationPdf,
    createQuotationPdf
};