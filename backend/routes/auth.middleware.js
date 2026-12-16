const crypto = require('crypto');
const User = require('../models/user.model');

const encode = (value) => Buffer.from(value).toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

const decode = (value) => Buffer.from(
    value.replace(/-/g, '+').replace(/_/g, '/'),
    'base64'
).toString();

const getExpirySeconds = () => {
    const value = process.env.JWT_EXPIRES_IN || '7d';
    const match = value.match(/^(\d+)([smhd])$/);
    if (!match) {
        throw new Error('JWT_EXPIRES_IN phải có dạng số kèm s, m, h hoặc d');
    }

    const units = { s: 1, m: 60, h: 3600, d: 86400 };
    return Number(match[1]) * units[match[2]];
};

const createToken = (user) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('Thiếu biến môi trường JWT_SECRET');
    }

    const now = Math.floor(Date.now() / 1000);
    const header = encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = encode(JSON.stringify({
        sub: user._id.toString(),
        version: user.tokenVersion,
        iat: now,
        exp: now + getExpirySeconds(),
    }));
    const content = `${header}.${payload}`;
    const signature = crypto.createHmac('sha256', secret).update(content).digest();
    return `${content}.${encode(signature)}`;
};

const verifyToken = (token) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('Thiếu biến môi trường JWT_SECRET');
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
        return null;
    }

    const [headerPart, payloadPart, signaturePart] = parts;
    let header;
    let payload;
    let receivedSignature;

    try {
        header = JSON.parse(decode(headerPart));
        payload = JSON.parse(decode(payloadPart));
        receivedSignature = Buffer.from(
            signaturePart.replace(/-/g, '+').replace(/_/g, '/'),
            'base64'
        );
    } catch (error) {
        return null;
    }

    if (header.alg !== 'HS256' || typeof payload.sub !== 'string' ||
        typeof payload.version !== 'number' ||
        typeof payload.exp !== 'number' || payload.exp <= Date.now() / 1000) {
        return null;
    }

    const content = `${headerPart}.${payloadPart}`;
    const expectedSignature = crypto.createHmac('sha256', secret).update(content).digest();
    if (receivedSignature.length !== expectedSignature.length ||
        !crypto.timingSafeEqual(receivedSignature, expectedSignature)) {
        return null;
    }

    return payload;
};

const authenticate = async (req, res, next) => {
    const authorization = req.get('Authorization') || '';
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) {
        return res.status(401).json({ error: 'Vui lòng đăng nhập' });
    }

    try {
        const payload = verifyToken(match[1]);
        if (!payload) {
            return res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn' });
        }

        const user = await User.findById(payload.sub);
        if (!user || user.isLocked || user.tokenVersion !== payload.version) {
            return res.status(401).json({ error: 'Tài khoản không tồn tại hoặc đã bị khóa' });
        }

        req.user = user;
        return next();
    } catch (error) {
        return next(error);
    }
};

const requireRole = (role) => (req, res, next) => {
    const allowedRoles = Array.isArray(role) ? role : [role];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Bạn không có quyền thực hiện thao tác này' });
    }
    return next();
};

module.exports = { createToken, authenticate, requireRole };
