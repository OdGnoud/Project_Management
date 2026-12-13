const express = require('express');
const {
    list,
    create,
    detail,
    update,
    remove,
    assign,
    updateStatus,
    updatePriority,
    updateDeadline,
} = require('../controllers/task.controller');

const router = express.Router();

router.get('/', list);
router.post('/', create);
router.get('/:id', detail);
router.patch('/:id', update);
router.delete('/:id', remove);
router.patch('/:id/assignee', assign);
router.patch('/:id/status', updateStatus);
router.patch('/:id/priority', updatePriority);
router.patch('/:id/deadline', updateDeadline);


module.exports = router;