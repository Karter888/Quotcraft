const db = require('../config/database');
const { StatusCodes } = require('http-status-codes');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
// You will need to install and configure nodemailer if you want to send emails
// const nodemailer = require('nodemailer'); 

const login = async (req, res) => {
    const { email, password, businessName } = req.body;
    if (!email || !password || !businessName) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide email, password, and business name' });
    }

    const result = await db.query(
  `SELECT u.id, u.password, u.first_name, u.last_name, u.role, u.business_id
   FROM users u
   JOIN businesses b ON u.business_id = b.business_id
   WHERE u.email = $1 AND b.name = $2`,
  [email, businessName]
);


    if (result.rows.length === 0) {
        return res.status(StatusCodes.UNAUTHORIZED).json({ msg: 'Invalid Credentials' });
    }

    const user = result.rows[0];
    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
        return res.status(StatusCodes.UNAUTHORIZED).json({ msg: 'Invalid Credentials' });
    }

    const token = jwt.sign(
        { userId: user.id, role: user.role, businessId: user.business_id },
        process.env.JWT_SECRET || 'your_jwt_secret',
        { expiresIn: '1h' }
    );

    res.status(StatusCodes.OK).json({ 
        msg: 'Login successful', 
        token, 
        user: { 
            id: user.id, 
            firstName: user.first_name, 
            lastName: user.last_name, 
            email, 
            role: user.role,
            businessId: user.business_id
        } 
    });
};

const forgotPassword = async (req, res) => {
    const { email } = req.body;
    const result = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user) {
        return res.status(StatusCodes.OK).json({ msg: 'If a user with that email exists, a password reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour

    await db.query(
        'UPDATE users SET password_reset_token = $1, password_reset_expires = $2 WHERE id = $3',
        [passwordResetToken, passwordResetExpires, user.id]
    );

    res.status(StatusCodes.OK).json({ msg: 'If a user with that email exists, a password reset link has been sent.', token: resetToken });
};

const resetPassword = async (req, res) => {
    const { resetToken, newPassword } = req.body;
    const passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    const result = await db.query(
        'SELECT id FROM users WHERE password_reset_token = $1 AND password_reset_expires > NOW()',
        [passwordResetToken]
    );
    const user = result.rows[0];

    if (!user) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Token is invalid or has expired' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await db.query(
        'UPDATE users SET password = $1, password_reset_token = NULL, password_reset_expires = NULL WHERE id = $2',
        [hashedPassword, user.id]
    );

    res.status(StatusCodes.OK).json({ msg: 'Password has been reset successfully.' });
};

module.exports = {
    login,
    forgotPassword,
    resetPassword,
};
