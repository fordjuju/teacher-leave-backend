const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const authMiddleware = require('../middleware/authMiddleware');

// All report routes require authentication
router.use(authMiddleware);

// Generate summary report
router.get('/summary', reportController.generateSummaryReport);

// Export report as CSV
router.get('/export/csv', reportController.exportReportCSV);

module.exports = router;
