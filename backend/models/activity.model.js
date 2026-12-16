const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
    {
        action: {
            type: String,
            required: [true, 'Hành động là bắt buộc'],
            enum: [
                'task_created',
                'task_updated',
                'task_status_changed',
                'task_priority_changed',
                'task_assigned',
                'task_deadline_changed',
                'task_deleted',
                'comment_added',
                'comment_deleted',
                'project_created',
                'project_updated',
                'project_member_added',
                'project_member_removed',
            ],
        },
        description: {
            type: String,
            required: [true, 'Mô tả hoạt động là bắt buộc'],
            trim: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Người thực hiện là bắt buộc'],
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Project',
            required: [true, 'Dự án liên quan là bắt buộc'],
        },
        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Task',
            default: null,
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: true,
        collection: 'activities',
    }
);

module.exports = mongoose.model('Activity', activitySchema);
