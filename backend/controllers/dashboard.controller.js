const Task = require('../models/task.model');
const Project = require('../models/project.model');
const User = require('../models/user.model');

const buildDateFilter = (startDate, endDate) => {
    const filter = {};
    if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(endDate);
    }
    return filter;
};

const computeTaskMetrics = async (baseFilter = {}) => {
    const now = new Date();
    const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const [totalTasks, statusAgg, overdueTasks, upcomingTasks] = await Promise.all([
        Task.countDocuments(baseFilter),
        Task.aggregate([
            { $match: baseFilter },
            { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Task.find({
            ...baseFilter,
            deadline: { $lt: now, $ne: null },
            status: { $ne: 'done' },
        })
            .populate('assignee', 'name email')
            .populate('project', 'name')
            .sort({ deadline: 1 }),
        Task.find({
            ...baseFilter,
            deadline: { $gte: now, $lte: soon },
            status: { $ne: 'done' },
        })
            .populate('assignee', 'name email')
            .populate('project', 'name')
            .sort({ deadline: 1 }),
    ]);

    const statusCounts = { todo: 0, in_progress: 0, review: 0, done: 0 };
    statusAgg.forEach((item) => {
        if (statusCounts[item._id] !== undefined) {
            statusCounts[item._id] = item.count;
        }
    });

    const completionRate =
        totalTasks > 0 ? Math.round((statusCounts.done / totalTasks) * 100) : 0;

    return {
        totalTasks,
        statusCounts,
        overdueCount: overdueTasks.length,
        overdueTasks,
        upcomingCount: upcomingTasks.length,
        upcomingTasks,
        completionRate,
    };
};

/**
 * GET /api/dashboard/admin
 * Dashboard tổng quan dành cho Admin
 */
const getAdminDashboard = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const dateFilter = buildDateFilter(startDate, endDate);

        const [totalUsers, totalProjects, taskMetrics] = await Promise.all([
            User.countDocuments(),
            Project.countDocuments(),
            computeTaskMetrics(dateFilter),
        ]);

        return res.status(200).json({
            role: 'admin',
            totalUsers,
            totalProjects,
            ...taskMetrics,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * GET /api/dashboard/manager
 * Dashboard dành cho Manager
 */
const getManagerDashboard = async (req, res) => {
    try {
        const managerId = req.user?._id || req.query.managerId;
        const { startDate, endDate } = req.query;

        const projectFilter = managerId ? { manager: managerId } : {};
        const projects = await Project.find(projectFilter).select('_id name status');
        const projectIds = projects.map((p) => p._id);

        const dateFilter = buildDateFilter(startDate, endDate);
        const taskFilter = {
            ...dateFilter,
            ...(managerId ? { project: { $in: projectIds } } : {}),
        };

        const taskMetrics = await computeTaskMetrics(taskFilter);

        return res.status(200).json({
            role: 'manager',
            totalProjects: projects.length,
            ...taskMetrics,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * GET /api/dashboard/member
 * Dashboard dành cho Member
 */
const getMemberDashboard = async (req, res) => {
    try {
        const memberId = req.user?._id || req.query.memberId;
        const { startDate, endDate } = req.query;

        const dateFilter = buildDateFilter(startDate, endDate);
        const taskFilter = {
            ...dateFilter,
            ...(memberId ? { assignee: memberId } : {}),
        };

        const taskMetrics = await computeTaskMetrics(taskFilter);

        return res.status(200).json({
            role: 'member',
            ...taskMetrics,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * GET /api/dashboard/tasks/stats
 * Thống kê tổng số Task, theo Status, quá hạn, tỷ lệ hoàn thành
 */
const getTaskStats = async (req, res) => {
    try {
        const { startDate, endDate, projectId } = req.query;
        const filter = buildDateFilter(startDate, endDate);
        if (projectId) filter.project = projectId;

        const stats = await computeTaskMetrics(filter);
        return res.status(200).json(stats);
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * GET /api/dashboard/projects/progress
 * Thống kê tiến độ từng dự án
 */
const getProjectProgress = async (req, res) => {
    try {
        const projects = await Project.find()
            .populate('manager', 'name email')
            .select('name status manager startDate endDate');

        const progressList = await Promise.all(
            projects.map(async (project) => {
                const [totalTasks, doneTasks] = await Promise.all([
                    Task.countDocuments({ project: project._id }),
                    Task.countDocuments({ project: project._id, status: 'done' }),
                ]);
                const progress =
                    totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

                return {
                    projectId: project._id,
                    name: project.name,
                    status: project.status,
                    manager: project.manager,
                    totalTasks,
                    doneTasks,
                    progress,
                };
            })
        );

        return res.status(200).json({
            total: progressList.length,
            data: progressList,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

module.exports = {
    getAdminDashboard,
    getManagerDashboard,
    getMemberDashboard,
    getTaskStats,
    getProjectProgress,
};
