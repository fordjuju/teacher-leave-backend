const express = require('express');
const router = express.Router();
const leaveController = require('../controllers/leaveController');
const authMiddleware = require('../middleware/authMiddleware');

// All leave routes require authentication
router.use(authMiddleware);

// Apply for leave
router.post('/apply', leaveController.applyLeave);

// Get my leaves
router.get('/my-leaves', leaveController.getMyLeaves);

module.exports = router;