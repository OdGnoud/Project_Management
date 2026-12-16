const express = require('express');
const router = express.Router();
const { authenticate } = require('./auth.middleware');
const {
    getTaskActivities,
    getProjectActivities,
    getAccessibleTasks,
} = require('../controllers/activity.controller');

router.get('/tasks', authenticate, getAccessibleTasks);
router.get('/task/:taskId', getTaskActivities);
router.get('/project/:projectId', getProjectActivities);

module.exports = router;
