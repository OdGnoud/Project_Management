const crypto = require('crypto');
const { promisify } = require('util');
const express = require('express');
const User = require('../models/user.model');
const { authenticate, createToken } = require('./auth.middleware');

const scrypt = promisify(crypto.scrypt);
const router = express.Router();
const profileFields = ['name', 'email', 'avatar', 'phone', 'bio'];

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

const isScryptHash = (value) => /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/i.test(value);

const verifyPassword = async (password, storedPassword) => {
    if (!isScryptHash(storedPassword)) {
        return password === storedPassword;
    }

    const [, salt, hashHex] = storedPassword.split('$');
    const expectedHash = Buffer.from(hashHex, 'hex');
    const actualHash = await scrypt(password, salt, expectedHash.length);
    return crypto.timingSafeEqual(actualHash, expectedHash);
};

router.post('/register', async (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || !name.trim() ||
        typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({
            error: 'Vui lòng nhập tên, email và mật khẩu (ít nhất 6 ký tự)',
        });
    }

    const user = await User.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
    });
    return res.status(201).json({
        token: createToken(user),
        user: userResponse(user),
    });
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' ||
        !email.trim() || !password) {
        return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await verifyPassword(password, user.password))) {
        return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
    }
    if (user.isLocked) {
        return res.status(403).json({ error: 'Tài khoản đã bị khóa' });
    }

    if (!isScryptHash(user.password)) {
        user.password = password;
        await user.save();
    }

    return res.status(200).json({
        token: createToken(user),
        user: userResponse(user),
    });
});

router.post('/logout', authenticate, async (req, res) => {
    req.user.tokenVersion += 1;
    await req.user.save();
    return res.status(200).json({ message: 'Đã đăng xuất' });
});

router.get('/me', authenticate, (req, res) => {
    return res.status(200).json({ user: userResponse(req.user) });
});

router.put('/profile', authenticate, async (req, res) => {
    const body = req.body || {};
    const fields = profileFields.filter((field) =>
        Object.prototype.hasOwnProperty.call(body, field)
    );
    if (!fields.length) {
        return res.status(400).json({ error: 'Vui lòng cung cấp thông tin cần cập nhật' });
    }

    for (const field of fields) {
        req.user[field] = field === 'email' && typeof body[field] === 'string'
            ? body[field].trim().toLowerCase()
            : body[field];
    }
    await req.user.save();
    return res.status(200).json({ user: userResponse(req.user) });
});

router.patch('/change-password', authenticate, async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' ||
        newPassword.length < 6) {
        return res.status(400).json({
            error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới (ít nhất 6 ký tự)',
        });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await verifyPassword(currentPassword, user.password))) {
        return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng' });
    }
    if (currentPassword === newPassword) {
        return res.status(400).json({ error: 'Mật khẩu mới phải khác mật khẩu hiện tại' });
    }

    user.password = newPassword;
    user.tokenVersion += 1;
    await user.save();
    return res.status(200).json({ message: 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.' });
});

module.exports = router;
