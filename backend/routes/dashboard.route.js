const express = require('express');
const router = express.Router();
const {
    getAdminDashboard,
    getManagerDashboard,
    getMemberDashboard,
    getTaskStats,
    getProjectProgress,
} = require('../controllers/dashboard.controller');

router.get('/admin', getAdminDashboard);
router.get('/manager', getManagerDashboard);
router.get('/member', getMemberDashboard);
router.get('/tasks/stats', getTaskStats);
router.get('/projects/progress', getProjectProgress);

module.exports = router;
