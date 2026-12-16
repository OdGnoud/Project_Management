const Comment = require('../models/comment.model');
const Task = require('../models/task.model');
const Activity = require('../models/activity.model');
const { logActivity } = require('./activity.controller');

/**
 * POST /api/comments
 * Thêm comment mới vào task
 */
const addComment = async (req, res) => {
    try {
        const { content, taskId } = req.body;
        const authorId = req.user?._id || req.body.author;

        if (!content || !taskId || !authorId) {
            return res.status(400).json({
                error: 'Thiếu thông tin bắt buộc: content, taskId, author',
            });
        }

        const task = await Task.findById(taskId);
        if (!task) {
            return res.status(404).json({ error: 'Không tìm thấy Task' });
        }

        const comment = await Comment.create({
            content,
            task: taskId,
            author: authorId,
        });

        await Activity.create({
            action: 'comment_added',
            description: `Đã thêm bình luận vào task "${task.title}"`,
            user: authorId,
            project: task.project,
            task: task._id,
            metadata: { commentId: comment._id },
        });

        const populatedComment = await Comment.findById(comment._id).populate(
            'author',
            'name email avatar role'
        );

        return res.status(201).json({
            message: 'Thêm bình luận thành công',
            data: populatedComment,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * GET /api/comments/task/:taskId
 * Lấy danh sách comment của một task
 */
const getCommentsByTask = async (req, res) => {
    try {
        const { taskId } = req.params;

        const comments = await Comment.find({ task: taskId })
            .populate('author', 'name email avatar role')
            .populate('deletedBy', 'name email role')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            total: comments.length,
            data: comments,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * PUT /api/comments/:id
 * Chỉnh sửa comment (chỉ tác giả được sửa)
 */
const updateComment = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;
        const userId = req.user?._id || req.body.userId;

        if (!content) {
            return res.status(400).json({ error: 'Nội dung bình luận không được để trống' });
        }

        const comment = await Comment.findById(id);
        if (!comment) {
            return res.status(404).json({ error: 'Không tìm thấy bình luận' });
        }

        if (comment.isDeleted) {
            return res.status(400).json({ error: 'Không thể sửa bình luận đã bị xóa' });
        }

        if (userId && comment.author.toString() !== userId.toString()) {
            return res.status(403).json({ error: 'Bạn không có quyền sửa bình luận này' });
        }

        comment.content = content;
        comment.isEdited = true;
        await comment.save();

        const updatedComment = await Comment.findById(id).populate(
            'author',
            'name email avatar role'
        );

        return res.status(200).json({
            message: 'Cập nhật bình luận thành công',
            data: updatedComment,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * DELETE /api/comments/:id
 * Xóa comment (tác giả hoặc admin/manager)
 */
const deleteComment = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?._id || req.body.userId;
        const userRole = req.user?.role || req.body.role;

        const comment = await Comment.findById(id);
        if (!comment) {
            return res.status(404).json({ error: 'Không tìm thấy bình luận' });
        }

        const isAuthor = userId && comment.author.toString() === userId.toString();
        const isPrivileged = userRole === 'admin' || userRole === 'manager';

        if (userId && !isAuthor && !isPrivileged) {
            return res.status(403).json({ error: 'Bạn không có quyền xóa bình luận này' });
        }

        if (comment.isDeleted) {
            return res.status(400).json({ error: 'Bình luận này đã được xóa trước đó' });
        }

        comment.isDeleted = true;
        comment.deletedAt = new Date();
        if (userId) {
            comment.deletedBy = userId;
        }
        await comment.save();

        const task = await Task.findById(comment.task).select('title project');
        if (task) {
            await logActivity({
                action: 'comment_deleted',
                description: `Đã xóa một bình luận trong task "${task.title}"`,
                user: userId || comment.author,
                project: task.project,
                task: task._id,
                metadata: { commentId: comment._id },
            });
        }

        const deletedComment = await Comment.findById(id)
            .populate('author', 'name email avatar role')
            .populate('deletedBy', 'name email role');

        return res.status(200).json({
            message: 'Xóa bình luận thành công',
            data: deletedComment,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

module.exports = {
    addComment,
    getCommentsByTask,
    updateComment,
    deleteComment,
};
