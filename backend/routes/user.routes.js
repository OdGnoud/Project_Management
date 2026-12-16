const express = require('express');
const User = require('../models/user.model');
const { authenticate, requireRole } = require('./auth.middleware');

const router = express.Router();
const editableFields = ['name', 'email', 'role', 'avatar', 'phone', 'bio'];

const userResponse = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isLocked: user.isLocked,
    avatar: user.avatar,
    phone: user.phone,
    bio: user.bio,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
});

const ensureActiveAdminRemains = async (user, wasActiveAdmin) => {
    if (!wasActiveAdmin || (user.role === 'admin' && !user.isLocked)) {
        return true;
    }
    return User.exists({
        _id: { $ne: user._id },
        role: 'admin',
        isLocked: false,
    });
};

router.use(authenticate, requireRole('admin'));

router.get('/', async (req, res) => {
    const users = await User.find().sort({ createdAt: -1 });
    return res.status(200).json({ data: users.map(userResponse) });
});

router.post('/', async (req, res) => {
    const { name, email, password, role, phone, bio, avatar } = req.body || {};
    if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' });
    }

    const user = await User.create({
        name,
        email,
        password,
        role,
        phone,
        bio,
        avatar,
    });
    return res.status(201).json({ data: userResponse(user) });
});

router.get('/:userId', async (req, res) => {
    const user = await User.findById(req.params.userId);
    if (!user) {
        return res.status(404).json({ error: 'Không tìm thấy User' });
    }
    return res.status(200).json({ data: userResponse(user) });
});

router.put('/:userId', async (req, res) => {
    const user = await User.findById(req.params.userId);
    if (!user) {
        return res.status(404).json({ error: 'Không tìm thấy User' });
    }

    const body = req.body || {};
    if (Object.prototype.hasOwnProperty.call(body, 'isLocked')) {
        return res.status(400).json({ error: 'Dùng API khóa hoặc mở khóa User để thay đổi trạng thái' });
    }
    const wasActiveAdmin = user.role === 'admin' && !user.isLocked;
    if (user._id.equals(req.user._id) &&
        (Object.prototype.hasOwnProperty.call(body, 'role') ||
            Object.prototype.hasOwnProperty.call(body, 'isLocked'))) {
        return res.status(403).json({ error: 'Không thể thay đổi quyền hoặc trạng thái tài khoản của chính mình' });
    }
    if (user._id.equals(req.user._id) && Object.prototype.hasOwnProperty.call(body, 'password')) {
        return res.status(403).json({ error: 'Dùng API đổi mật khẩu để cập nhật mật khẩu của chính mình' });
    }
    if (!editableFields.some((field) => Object.prototype.hasOwnProperty.call(body, field)) &&
        !Object.prototype.hasOwnProperty.call(body, 'password')) {
        return res.status(400).json({ error: 'Vui lòng cung cấp thông tin cần cập nhật' });
    }

    for (const field of editableFields) {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
            user[field] = field === 'email' && typeof body[field] === 'string'
                ? body[field].trim().toLowerCase()
                : body[field];
        }
    }
    if (Object.prototype.hasOwnProperty.call(body, 'password')) {
        if (typeof body.password !== 'string' || body.password.length < 6) {
            return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' });
        }
        user.password = body.password;
        user.tokenVersion += 1;
    }

    if (!(await ensureActiveAdminRemains(user, wasActiveAdmin))) {
        return res.status(400).json({ error: 'Không thể khóa hoặc hạ quyền Admin cuối cùng đang hoạt động' });
    }

    await user.save();
    return res.status(200).json({ data: userResponse(user) });
});

router.delete('/:userId', async (req, res) => {
    const user = await User.findById(req.params.userId);
    if (!user) {
        return res.status(404).json({ error: 'Không tìm thấy User' });
    }
    if (user._id.equals(req.user._id)) {
        return res.status(403).json({ error: 'Không thể xóa tài khoản đang đăng nhập' });
    }
    if (!(await ensureActiveAdminRemains(user, user.role === 'admin' && !user.isLocked))) {
        return res.status(400).json({ error: 'Không thể xóa Admin cuối cùng đang hoạt động' });
    }

    await user.deleteOne();
    return res.status(200).json({ message: 'Đã xóa User' });
});

const setLocked = (isLocked) => async (req, res) => {
    const user = await User.findById(req.params.userId);
    if (!user) {
        return res.status(404).json({ error: 'Không tìm thấy User' });
    }
    if (user._id.equals(req.user._id)) {
        return res.status(403).json({ error: 'Không thể khóa hoặc mở khóa tài khoản đang đăng nhập' });
    }

    const wasActiveAdmin = user.role === 'admin' && !user.isLocked;
    user.isLocked = isLocked;
    user.tokenVersion += 1;
    if (!(await ensureActiveAdminRemains(user, wasActiveAdmin))) {
        return res.status(400).json({ error: 'Không thể khóa Admin cuối cùng đang hoạt động' });
    }
    await user.save();
    return res.status(200).json({ data: userResponse(user) });
};

router.patch('/:userId/lock', setLocked(true));
router.patch('/:userId/unlock', setLocked(false));

module.exports = router;
