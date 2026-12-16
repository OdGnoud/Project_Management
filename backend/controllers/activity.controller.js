const Activity = require('../models/activity.model');
const Project = require('../models/project.model');
const Task = require('../models/task.model');

/**
 * Helper ghi nhận hoạt động (dùng chung cho Module 2, 3, 4)
 */
const logActivity = async ({ action, description, user, project, task = null, metadata = {} }) => {
    try {
        return await Activity.create({
            action,
            description,
            user,
            project,
            task,
            metadata,
        });
    } catch (error) {
        console.error('Lỗi ghi nhận Activity:', error.message);
        return null;
    }
};

/**
 * GET /api/activities/task/:taskId
 * Lấy lịch sử hoạt động của một Task
 */
const getTaskActivities = async (req, res) => {
    try {
        const { taskId } = req.params;
        const activities = await Activity.find({ task: taskId })
            .populate('user', 'name email avatar role')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            total: activities.length,
            data: activities,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * GET /api/activities/project/:projectId
 * Lấy lịch sử hoạt động của một Project
 */
const getProjectActivities = async (req, res) => {
    try {
        const { projectId } = req.params;
        const activities = await Activity.find({ project: projectId })
            .populate('user', 'name email avatar role')
            .populate('task', 'title status')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            total: activities.length,
            data: activities,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * GET /api/activities/tasks
 * Lấy danh sách Task mà người dùng hiện tại có quyền xem (admin/manager/member)
 */
const getAccessibleTasks = async (req, res) => {
    try {
        const userId = req.user._id;
        const role = req.user.role;

        let filter = {};
        if (role !== 'admin') {
            const projectFilter =
                role === 'manager'
                    ? { $or: [{ manager: userId }, { 'members.user': userId }] }
                    : { 'members.user': userId };
            const projects = await Project.find(projectFilter).select('_id');
            const projectIds = projects.map((p) => p._id);

            filter = {
                $or: [{ project: { $in: projectIds } }, { assignee: userId }],
            };
        }

        const tasks = await Task.find(filter)
            .populate('project', 'name status')
            .populate('assignee', 'name email')
            .populate('createdBy', 'name email')
            .sort({ updatedAt: -1 });

        return res.status(200).json({
            total: tasks.length,
            data: tasks,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

module.exports = {
    logActivity,
    getTaskActivities,
    getProjectActivities,
    getAccessibleTasks,
};
