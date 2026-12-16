const express = require('express');
const User = require('../models/user.model');
const { createToken } = require('./auth.middleware');

const router = express.Router();

router.post('/login', async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' ||
        !email.trim() || !password) {
        return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || user.password !== password) {
        return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
    }
    if (user.isLocked) {
        return res.status(403).json({ error: 'Tài khoản đã bị khóa' });
    }

    const token = createToken(user);
    return res.status(200).json({
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
    });
});

module.exports = router;
