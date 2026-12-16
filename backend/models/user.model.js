const mongoose = require('mongoose');
const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Tên người dùng là bắt buộc'],
            trim: true,
        },
        email: {
            type: String,
            required: [true, 'Email là bắt buộc'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email không hợp lệ'],
        },
        password: {
            type: String,
            required: [true, 'Mật khẩu là bắt buộc'],
            minlength: [6, 'Mật khẩu phải có ít nhất 6 ký tự'],
            select: false,
        },
        role: {
            type: String,
            enum: ['admin', 'manager', 'member'],
            default: 'member',
        },
        isLocked: {
            type: Boolean,
            default: false,
        },
        avatar: {
            type: String,
            default: '',
        },
        phone: {
            type: String,
            default: '',
            trim: true,
        },
        bio: {
            type: String,
            default: '',
            trim: true,
        },
        tokenVersion: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
        collection: 'users',
    }
);

userSchema.pre('save', async function () {
    if (!this.isModified('password')) {
        return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await scrypt(this.password, salt, 64);
    this.password = `scrypt$${salt}$${hash.toString('hex')}`;
});

module.exports = mongoose.model('User', userSchema);
