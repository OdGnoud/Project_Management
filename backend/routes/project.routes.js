const express = require('express');
const Project = require('../models/project.model');
const User = require('../models/user.model');
const { authenticate, requireRole } = require('./auth.middleware');

const router = express.Router();
const projectStatuses = ['planning', 'in_progress', 'on_hold', 'completed', 'cancelled'];

const populateProject = (query) => query
    .populate('manager', 'name email')
    .populate('members.user', 'name email role');

const findManagedProject = async (req, res, next) => {
    const project = await Project.findOne({
        _id: req.params.projectId,
        manager: req.user._id,
    });
    if (!project) {
        return res.status(404).json({ error: 'Không tìm thấy Project hoặc bạn không phải Manager' });
    }
    req.project = project;
    return next();
};

const findAccessibleProject = async (req, res, next) => {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
        return res.status(404).json({ error: 'Không tìm thấy Project' });
    }

    const isAdmin = req.user.role === 'admin';
    const isManager = project.manager.toString() === req.user._id.toString();
    const isMember = project.members.some(
        (member) => member.user.toString() === req.user._id.toString()
    );
    if (!isAdmin && !isManager && !isMember) {
        return res.status(403).json({ error: 'Bạn không có quyền xem Project này' });
    }

    req.project = project;
    return next();
};

router.use(authenticate);

router.post('/', requireRole('manager'), async (req, res) => {
    const { name, description, startDate, endDate } = req.body || {};
    const project = await Project.create({
        name,
        description,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        manager: req.user._id,
    });
    return res.status(201).json({ data: await populateProject(Project.findById(project._id)) });
});

router.get('/', async (req, res) => {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;
    if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({ error: 'page phải từ 1; limit phải từ 1 đến 100' });
    }

    const filter = {};
    if (req.user.role === 'manager') {
        filter.manager = req.user._id;
    } else if (req.user.role === 'member') {
        filter['members.user'] = req.user._id;
    }
    if (req.query.status) {
        if (!projectStatuses.includes(req.query.status)) {
            return res.status(400).json({ error: 'Trạng thái Project không hợp lệ' });
        }
        filter.status = req.query.status;
    }
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
        const escapedSearch = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = [
            { name: { $regex: escapedSearch, $options: 'i' } },
            { description: { $regex: escapedSearch, $options: 'i' } },
        ];
    }

    const total = await Project.countDocuments(filter);
    const projects = await populateProject(
        Project.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
    );
    return res.status(200).json({
        data: projects,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
});

router.get('/:projectId', findAccessibleProject, async (req, res) => {
    return res.status(200).json({
        data: await populateProject(Project.findById(req.project._id)),
    });
});

router.put('/:projectId', requireRole('manager'), findManagedProject, async (req, res) => {
    const allowedFields = ['name', 'description', 'startDate', 'endDate'];
    const updates = {};
    const body = req.body || {};
    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
            updates[field] = ['startDate', 'endDate'].includes(field) && body[field] === ''
                ? null
                : body[field];
        }
    }
    if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: 'Vui lòng cung cấp thông tin cần cập nhật' });
    }

    const project = await Project.findByIdAndUpdate(req.project._id, updates, {
        new: true,
        runValidators: true,
    });
    return res.status(200).json({ data: await populateProject(Project.findById(project._id)) });
});

router.delete('/:projectId', requireRole('manager'), findManagedProject, async (req, res) => {
    await req.project.deleteOne();
    return res.status(200).json({ message: 'Đã xóa Project' });
});

router.patch('/:projectId/status', requireRole('manager'), findManagedProject, async (req, res) => {
    const { status } = req.body || {};
    if (!projectStatuses.includes(status)) {
        return res.status(400).json({ error: 'Trạng thái Project không hợp lệ' });
    }

    req.project.status = status;
    await req.project.save();
    return res.status(200).json({ data: await populateProject(Project.findById(req.project._id)) });
});

router.get('/:projectId/members', findAccessibleProject, async (req, res) => {
    const project = await populateProject(Project.findById(req.project._id));
    return res.status(200).json({ data: project.members });
});

router.get(
    '/:projectId/available-members',
    requireRole('manager'),
    findManagedProject,
    async (req, res) => {
        const excludedUsers = [
            req.project.manager,
            ...req.project.members.map((member) => member.user),
        ];
        const users = await User.find({
            _id: { $nin: excludedUsers },
            isLocked: { $ne: true },
        }).select('name email role').sort({ name: 1 });
        return res.status(200).json({ data: users });
    }
);

router.post('/:projectId/members', requireRole('manager'), findManagedProject, async (req, res) => {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email) {
        return res.status(400).json({ error: 'Vui lòng nhập email thành viên' });
    }

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(404).json({ error: 'Không tìm thấy User với email này' });
    }
    if (user._id.toString() === req.project.manager.toString()) {
        return res.status(400).json({ error: 'Manager không thể được thêm lại làm thành viên' });
    }
    if (req.project.members.some((member) => member.user.toString() === user._id.toString())) {
        return res.status(409).json({ error: 'User đã là thành viên của Project' });
    }

    req.project.members.push({ user: user._id });
    await req.project.save();
    const project = await populateProject(Project.findById(req.project._id));
    return res.status(201).json({ data: project.members });
});

router.delete(
    '/:projectId/members/:userId',
    requireRole('manager'),
    findManagedProject,
    async (req, res) => {
        const memberIndex = req.project.members.findIndex(
            (member) => member.user.toString() === req.params.userId
        );
        if (memberIndex === -1) {
            return res.status(404).json({ error: 'Không tìm thấy thành viên trong Project' });
        }

        req.project.members.splice(memberIndex, 1);
        await req.project.save();
        return res.status(200).json({ message: 'Đã xóa thành viên khỏi Project' });
    }
);

module.exports = router;
