const express = require('express');
const router = express.Router();
const businessController = require('../controllers/businessController');

// Register a new business
router.post('/register', businessController.registerBusiness);

// Check if business exists by name
router.get('/check', businessController.checkBusiness);

// Get template settings for a business
router.get('/:id/template', businessController.getTemplateSettings);

// Update template settings for a business
router.put('/:id/template', businessController.updateTemplateSettings);

module.exports = router;
