const express = require('express');
const { authenticate, requireRole } = require('./auth.middleware');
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
    options,
} = require('../controllers/task.controller');

const router = express.Router();

router.use(authenticate);

// Member được cập nhật trạng thái cho task của mình (tới review); manager/admin toàn quyền
router.patch('/:id/status', updateStatus);

router.get('/', list);
router.get('/options', options);
router.get('/:id', detail);

router.use(requireRole(['manager', 'admin']));

router.post('/', create);
router.patch('/:id', update);
router.delete('/:id', remove);
router.patch('/:id/assignee', assign);
router.patch('/:id/priority', updatePriority);
router.patch('/:id/deadline', updateDeadline);


module.exports = router;