const db = require('../config/database');
const { StatusCodes } = require('http-status-codes');
const bcrypt = require('bcryptjs');
// Note: loginUser has been moved to authController.js for consistency
// with the more robust login function that requires a business name.

const registerUser = async (req, res) => {
    // REFACTORED: We now expect businessId directly. This is more reliable than a name lookup.
    // Your frontend should pass this ID after a business is successfully created.
    const { firstName, lastName, email, password, businessId } = req.body;

    if (!firstName || !lastName || !email || !password || !businessId) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide all required fields, including businessId' });
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const { rows: [user] } = await db.query(
            'INSERT INTO users (first_name, last_name, email, password, business_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, first_name, last_name, email, role, business_id',
            [firstName, lastName, email, hashedPassword, businessId]
        );

        // Return the created user object, similar to how business registration works.
        res.status(StatusCodes.CREATED).json({ user });

    } catch (error) {
        if (error.code === '23505') { // Postgres unique_violation error code for email
            return res.status(StatusCodes.CONFLICT).json({ msg: 'Email already in use' });
        }
        // Log the error for debugging purposes
        console.error(error);
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: 'An error occurred during registration' });
    }
};

module.exports = { registerUser };
