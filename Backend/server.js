const express = require('express');
const cors = require('cors'); // add cors
const app = express();
const PORT = process.env.PORT || 3001;
const path = require('path');

// Allow requests from Vite dev server (adjust origin as needed)
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

// JSON body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// simple request logger (helps debug network issues)
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// Import database connection and models 
const db = require('./config/database'); 

// Import all router files 
const authRoutes = require('./routes/authRoutes'); 
const businessRoutes = require('./routes/businessRoutes'); 
const userRoutes = require('./routes/userRoutes'); 
const quotationRoutes = require('./routes/quotationRoutes'); 
const invoiceRoutes = require('./routes/invoiceRoutes'); 
const uploadRoutes = require('./routes/uploadRoutes'); 

// Define all API routes with their corresponding routers 
// This is the correct way to delegate routing to a dedicated router file 
app.use('/api/v1/users', userRoutes); 
app.use('/api/v1/auth', authRoutes); 
app.use('/api/v1/businesses', businessRoutes); 
app.use('/api/v1/quotations', quotationRoutes); 
app.use('/api/v1/invoices', invoiceRoutes); 
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));
app.use('/api/v1/uploads', uploadRoutes);

// You can add a basic health check or welcome route here 
app.get('/', (req, res) => { 
    res.send('Welcome to the Karter Supplies API!'); 
}); 

// A single function to connect to the DB and start the server 
const startServer = async () => { 
    try { 
        // Test the database connection with a simple query 
        // This line assumes your database.js file exports a 'query' method 
        await db.query('SELECT NOW()'); 
        console.log('Database connection has been established successfully.'); 

        // Start the server, listening on the specified port 
        app.listen(PORT, () => { 
            console.log(`Server is running on http://localhost:${PORT}`); 
        }); 
    } catch (error) { 
        console.error('Failed to start server:', error); 
    } 
}; 

startServer();
