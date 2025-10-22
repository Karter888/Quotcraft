// config/database.js

const { Pool } = require('pg');

// You will need to configure these based on your docker-compose file
// and environment variables for production.
const pool = new Pool({
    user: process.env.DB_USER || 'karter2',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'kartersupplies',
    password: process.env.DB_PASSWORD || '12345678',
    port: process.env.DB_PORT || 5432,
});

const connectDB = async () => {
    try {
        await pool.query('SELECT 1');
        console.log('Database connection has been established successfully.');
    } catch (error) {
        console.error('Unable to connect to the database:', error);
        // Do not exit the process, let the application run without DB if needed
        // Exit the process with a failure code if we cannot connect to the database.
        process.exit(1);
    }
};

module.exports = {
    query: (text, params) => pool.query(text, params),
    pool, // Export the pool for direct access if needed
    connectDB
};
