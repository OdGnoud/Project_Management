const express = require('express');
const router = express.Router();
const {
    addComment,
    getCommentsByTask,
    updateComment,
    deleteComment,
} = require('../controllers/comment.controller');

router.post('/', addComment);
router.get('/task/:taskId', getCommentsByTask);
router.put('/:id', updateComment);
router.delete('/:id', deleteComment);

module.exports = router;
