const mongoose = require("mongoose");
const Task = require("../models/task.model");
const Project = require("../models/project.model");
const User = require("../models/user.model");

const STATUSES = ["todo", "in_progress", "review", "done"];
const PRIORITIES = ["low", "medium", "high", "urgent"];
const SORT_FIELDS = [
  "title",
  "status",
  "priority",
  "deadline",
  "order",
  "createdAt",
  "updatedAt",
];
const PAGE_SIZE_MAX = 50;

const isValidId = (value) =>
  typeof value === "string" && mongoose.Types.ObjectId.isValid(value);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const sendError = (resp, error) => {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return resp.status(400).json({ message: error.message });
  }

  console.error(error);
  return resp.status(500).json({ message: "Internal server error" });
};

const loadTask = async (req, resp) => {
  if (!isValidId(req.params.id)) {
    resp.status(400).json({ message: "Task ID không hợp lệ" });
    return null;
  }

  const task = await Task.findById(req.params.id);
  if (!task) {
    resp.status(404).json({ message: "Không tìm thấy Task" });
    return null;
  }
  return task;
};

const loadProject = async (projectId, resp) => {
  if (!isValidId(projectId)) {
    resp.status(400).json({ message: "Project ID không hợp lệ" });
    return null;
  }
  // tìm project theo id và chỉ lấy trường members
  const project = await Project.findById(projectId).select("members"); // select chỉ lấy trường members
  if (!project) {
    resp.status(404).json({ message: "Không tìm thấy Project" });
    return null;
  }
  return project;
};

const validateProjectMember = async (project, userId, resp) => {
  if (!isValidId(userId)) {
    resp.status(400).json({ message: "Member ID không hợp lệ" });
    return false;
  }

  const userExists = await User.exists({ _id: userId });
  if (!userExists) {
    resp.status(404).json({ message: "Không tìm thấy Member" });
    return false;
  }

  const isMember = project.members.some(
    (member) => String(member.user) === userId,
  ); // some trả về true nếu ít nhất 1 phần tử thỏa điều kiện, false nếu không có phần tử nào thỏa điều kiện
  if (!isMember) {
    resp.status(400).json({ message: "User không thuộc Project này" });
    return false;
  }
  return true;
};

// Danh sách task với phân trang, lọc và sắp xếp
const list = async (req, resp) => {
  try {
    const pageValue = req.query.page ?? "1";
    const limitValue = req.query.limit ?? "10";
    if (
      typeof pageValue !== "string" ||
      !/^\d+$/.test(pageValue) ||
      Number(pageValue) < 1 ||
      !Number.isSafeInteger(Number(pageValue))
    ) {
      return resp.status(400).json({ message: "page phải là số nguyên dương" });
    }
    if (
      typeof limitValue !== "string" ||
      !/^\d+$/.test(limitValue) ||
      Number(limitValue) < 1 ||
      !Number.isSafeInteger(Number(limitValue))
    ) {
      return resp
        .status(400)
        .json({ message: "limit phải là số nguyên dương" });
    }

    const page = Number(pageValue);
    const limit = Math.min(Number(limitValue), PAGE_SIZE_MAX);
    const status = req.query.status;
    const priority = req.query.priority;
    const projectId = req.query.project;
    const memberId = req.query.member ?? req.query.assignee;
    const search = req.query.search ?? req.query.q;
    const deadlineFrom = req.query.deadlineFrom;
    const deadlineTo = req.query.deadlineTo;

    for (const [name, value] of Object.entries({
      status,
      priority,
      projectId,
      memberId,
      search,
      deadlineFrom,
      deadlineTo,
    })) {
      if (value !== undefined && typeof value !== "string") {
        return resp
          .status(400)
          .json({ message: `${name} phải là một giá trị đơn` });
      }
    }
    if (status && !STATUSES.includes(status)) {
      return resp.status(400).json({ message: "Status không hợp lệ" });
    }
    if (priority && !PRIORITIES.includes(priority)) {
      return resp.status(400).json({ message: "Priority không hợp lệ" });
    }
    if (projectId && !isValidId(projectId)) {
      return resp.status(400).json({ message: "Project ID không hợp lệ" });
    }
    if (memberId && !isValidId(memberId)) {
      return resp.status(400).json({ message: "Member ID không hợp lệ" });
    }
    if (search && search.length > 100) {
      return resp
        .status(400)
        .json({ message: "Từ khóa tìm kiếm tối đa 100 ký tự" });
    }

    const filters = {};
    if (status) filters.status = status;
    if (priority) filters.priority = priority;
    if (projectId) filters.project = projectId;
    if (memberId) filters.assignee = memberId;
    if (search) {
      const searchPattern = new RegExp(escapeRegex(search), "i");
      filters.$or = [{ title: searchPattern }, { description: searchPattern }];
    }

    if (deadlineFrom || deadlineTo) {
      const deadlineFilter = {};
      if (deadlineFrom) {
        const from = new Date(deadlineFrom);
        if (Number.isNaN(from.getTime())) {
          return resp
            .status(400)
            .json({ message: "deadlineFrom không phải ngày hợp lệ" });
        }
        deadlineFilter.$gte = from;
      }
      if (deadlineTo) {
        const to = new Date(deadlineTo);
        if (Number.isNaN(to.getTime())) {
          return resp
            .status(400)
            .json({ message: "deadlineTo không phải ngày hợp lệ" });
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(deadlineTo)) {
          to.setUTCHours(23, 59, 59, 999);
        }
        deadlineFilter.$lte = to;
      }
      if (
        deadlineFilter.$gte &&
        deadlineFilter.$lte &&
        deadlineFilter.$gte > deadlineFilter.$lte
      ) {
        return resp
          .status(400)
          .json({ message: "deadlineFrom phải trước hoặc bằng deadlineTo" });
      }
      filters.deadline = deadlineFilter;
    }

    const sortBy = req.query.sortBy ?? "createdAt";
    const sortOrder = req.query.sortOrder ?? "desc";
    if (typeof sortBy !== "string" || !SORT_FIELDS.includes(sortBy)) {
      return resp
        .status(400)
        .json({ message: `sortBy phải thuộc: ${SORT_FIELDS.join(", ")}` });
    }
    if (typeof sortOrder !== "string" || !["asc", "desc"].includes(sortOrder)) {
      return resp
        .status(400)
        .json({ message: "sortOrder chỉ nhận asc hoặc desc" });
    }

    const direction = sortOrder === "asc" ? 1 : -1;
    const sort = { [sortBy]: direction, _id: direction };
    const [tasks, total] = await Promise.all([
      Task.find(filters)
        .populate("project", "name")
        .populate("assignee", "name email avatar")
        .populate("createdBy", "name email avatar")
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit),
      Task.countDocuments(filters),
    ]);

    return resp.status(200).json({
      data: tasks,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return sendError(resp, error);
  }
};

// tạo task mới
const create = async (req, resp) => {
  try {
    const {
      title,
      description,
      project: projectId, // đổi tên biến project thành projectId
      createdBy,
      assignee,
      status,
      priority,
      deadline,
      order,
    } = req.body;
    const project = await loadProject(projectId, resp);
    if (!project) return;

    if (!isValidId(createdBy)) {
      return resp
        .status(400)
        .json({ message: "createdBy phải là User ID hợp lệ" });
    }
    if (!(await User.exists({ _id: createdBy }))) {
      return resp
        .status(404)
        .json({ message: "Không tìm thấy người tạo Task" });
    }
    if (
      assignee != null &&
      !(await validateProjectMember(project, assignee, resp))
    )
      return;

    const task = await Task.create({
      title,
      description,
      project: projectId,
      createdBy,
      assignee,
      status,
      priority,
      deadline,
      order,
    });
    return resp.status(201).json(task);
  } catch (error) {
    return sendError(resp, error);
  }
};

// lấy chi tiết task
const detail = async (req, resp) => {
  try {
    const task = await loadTask(req, resp);
    if (!task) return;
    await task.populate([
      { path: "project", select: "name status" },
      { path: "assignee", select: "name email" },
      { path: "createdBy", select: "name email" },
    ]);
    return resp.status(200).json(task);
  } catch (error) {
    return sendError(resp, error);
  }
};

// cập nhật task
const update = async (req, resp) => {
  try {
    const task = await loadTask(req, resp);
    if (!task) return;

    const updates = req.body;
    const allowedFields = [
      "title",
      "description",
      "assignee",
      "status",
      "priority",
      "deadline",
      "order",
    ];
    const fields = Object.keys(updates); // object.keys lấy tất cả các trường được gửi lên
    if (
      !fields.length ||
      fields.some((field) => !allowedFields.includes(field))
    ) {
      return resp
        .status(400)
        .json({ message: `Chỉ được cập nhật các trường dữ liệu cho phép` });
    }

    // hasOwn kiểm tra xem object có thuộc tính cần hay không
    if (Object.hasOwn(updates, "assignee") && updates.assignee != null) {
      const project = await loadProject(String(task.project), resp);
      if (
        !project ||
        !(await validateProjectMember(project, updates.assignee, resp))
      )
        return;
    }

    Object.assign(task, updates); // sao chép các trường dữ liệu từ updates sang task
    await task.save();
    return resp.status(200).json(task);
  } catch (error) {
    return sendError(resp, error);
  }
};

// xóa task
const remove = async (req, resp) => {
  try {
    const task = await loadTask(req, resp);
    if (!task) return;
    await task.deleteOne();
    return resp.status(200).json({ message: "Đã xóa Task" });
  } catch (error) {
    return sendError(resp, error);
  }
};

// giao task cho user
const assign = async (req, resp) => {
  try {
    const task = await loadTask(req, resp);
    if (!task) return;
    const { assignee } = req.body;
    if (assignee === undefined) {
      return resp
        .status(400)
        .json({ message: "Vui lòng cung cấp assignee (hoặc null để bỏ giao)" });
    }
    if (assignee != null) {
      const project = await loadProject(String(task.project), resp);
      if (!project || !(await validateProjectMember(project, assignee, resp)))
        return;
    }
    task.assignee = assignee;
    await task.save();
    return resp.status(200).json(task);
  } catch (error) {
    return sendError(resp, error);
  }
};

// cập nhật trạng thái task
const updateStatus = async (req, resp) => {
  try {
    const task = await loadTask(req, resp);
    if (!task) return;
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return resp.status(400).json({ message: `Status không hợp lệ` });
    }
    task.status = status;
    await task.save();
    return resp.status(200).json(task);
  } catch (error) {
    return sendError(resp, error);
  }
};

// cập nhật độ ưu tiên task
const updatePriority = async (req, resp) => {
  try {
    const task = await loadTask(req, resp);
    if (!task) return;
    const { priority } = req.body;
    if (!PRIORITIES.includes(priority)) {
      return resp.status(400).json({ message: `Priority không hợp lệ` });
    }
    task.priority = priority;
    await task.save();
    return resp.status(200).json(task);
  } catch (error) {
    return sendError(resp, error);
  }
};

// cập nhật deadline task
const updateDeadline = async (req, resp) => {
  try {
    const task = await loadTask(req, resp);
    if (!task) return;
    const { deadline } = req.body;
    if (
      deadline !== null &&
      (typeof deadline !== "string" ||
        Number.isNaN(new Date(deadline).getTime()))
    ) {
      return resp
        .status(400)
        .json({ message: "deadline phải là ngày hợp lệ hoặc null" });
    }
    task.deadline = deadline;
    await task.save();
    return resp.status(200).json(task);
  } catch (error) {
    return sendError(resp, error);
  }
};

const options = async (req, resp) => {
  try {
    const [projects, users] = await Promise.all([
      Project.find()
        .select("name members")
        .populate("members.user", "name email")
        .sort({ name: 1 }),
      User.find().select("name").sort({ name: 1 }),
    ]);

    return resp.status(200).json({ projects, users });
  } catch (error) {
    return sendError(resp, error);
  }
};

module.exports = {
  list,
  create,
  detail,
  update,
  remove,
  assign,
  updateStatus,
  updatePriority,
  updateDeadline,
  options,
};
