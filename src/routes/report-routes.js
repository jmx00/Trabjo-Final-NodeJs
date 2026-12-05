const express = require('express');
const reportController = require('../controllers/report-controller');
const asyncHandler = require('../utils/async-handler');
const router = express.Router();

router.get('/personas', asyncHandler(reportController.people));

module.exports = router;
