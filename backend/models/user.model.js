const mongoose = require('mongoose');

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
    },
    {
        timestamps: true,
        collection: 'users',
    }
);

module.exports = mongoose.model('User', userSchema);
