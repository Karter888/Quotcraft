const db = require('../config/database');
const { StatusCodes } = require('http-status-codes');

// Check if a business exists by name
const checkBusiness = async (req, res) => {
    const { businessName } = req.query;
    if (!businessName) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide a business name' });
    }

    // CORRECTED: Selecting the new 'business_id' column
    const result = await db.query('SELECT business_id FROM businesses WHERE name = $1', [businessName]);

    if (result.rows.length === 0) {
        return res.status(StatusCodes.NOT_FOUND).json({ msg: 'Business not found' });
    }
    // CORRECTED: Accessing the new 'business_id' property
    res.status(StatusCodes.OK).json({ businessId: result.rows[0].business_id });
};

// Register a new business
const registerBusiness = async (req, res) => {
    const { businessName } = req.body;
    if (!businessName) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide a business name' });
    }

    try {
        const result = await db.query(
            // CORRECTED: Returning the new 'business_id' column
            'INSERT INTO businesses(name) VALUES($1) RETURNING business_id',
            [businessName]
        );
        // CORRECTED: Accessing the new 'business_id' property
        res.status(StatusCodes.CREATED).json({ business: { businessId: result.rows[0].business_id, name: businessName } });
    } catch (error) {
        if (error.code === '23505') { // Postgres unique_violation error code
            return res.status(StatusCodes.CONFLICT).json({ msg: 'Business name already exists' });
        }
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred during registration' });
    }
};
// Get template settings
const getTemplateSettings = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await db.query(
            'SELECT template_settings FROM businesses WHERE business_id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: 'Business not found' });
        }

        res.status(StatusCodes.OK).json({ templateSettings: result.rows[0].template_settings || {} });
    } catch (error) {
        console.error(error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'Error fetching template settings' });
    }
};

// Update template settings
const updateTemplateSettings = async (req, res) => {
    const { id } = req.params;
    const newSettings = req.body;

    try {
        await db.query(
            'UPDATE businesses SET template_settings = $1 WHERE business_id = $2',
            [newSettings, id]
        );
        res.status(StatusCodes.OK).json({ msg: 'Template settings updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'Error updating template settings' });
    }
};

module.exports = { checkBusiness, registerBusiness, getTemplateSettings, updateTemplateSettings };


