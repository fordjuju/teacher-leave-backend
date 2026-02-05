const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

// All admin routes require authentication
router.use(authMiddleware);

// Get all pending leaves
router.get('/leaves/pending', adminController.getAllPendingLeaves);

// Get all leaves
router.get('/leaves/all', adminController.getAllLeaves);

// Update leave status (approve/reject)
router.put('/leaves/:leaveId/status', adminController.updateLeaveStatus);

module.exports = router;
