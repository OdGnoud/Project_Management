import { useEffect, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { getTaskOptions } from "../api/tasks";
import { getErrorMessage, PRIORITIES, STATUSES } from "../constants/tasks";
import ModalDialog from "./ModalDialog";

function TaskForm({
  task,
  initialStatus = "todo",
  initialProject = "",
  onSubmit,
  onCancel,
}) {
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [values, setValues] = useState({
    title: task?.title || "",
    description: task?.description || "",
    project: task?.project?._id || task?.project || initialProject,
    createdBy: task?.createdBy?._id || task?.createdBy || "",
    assignee: task?.assignee?._id || task?.assignee || "",
    status: task?.status || initialStatus,
    priority: task?.priority || "medium",
    deadline: task?.deadline
      ? new Date(task.deadline).toISOString().slice(0, 10)
      : "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getTaskOptions()
      .then(({ projects: projectList, users: userList }) => {
        // đổi tên biến
        setProjects(projectList);
        setUsers(userList);
        setValues((current) => ({
          ...current,
          project: current.project || projectList[0]?._id || "",
          createdBy: current.createdBy || userList[0]?._id || "",
        }));
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setOptionsLoading(false));
  }, []);

  const selectedProject = projects.find(
    (project) => project._id === values.project,
  );
  const members =
    selectedProject?.members?.map((member) => member.user).filter(Boolean) || // filter(Boolean) để loại bỏ giá trị null, undefined, false, ''
    [];
  const change = (key, value) =>
    setValues((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      project: values.project,
      createdBy: values.createdBy,
      assignee: values.assignee || null,
      status: values.status,
      priority: values.priority,
      deadline: values.deadline || null,
    };
    try {
      await onSubmit( // nếu tồn tại task cập nhật không thì tạo mới
        task
          ? {
              title: payload.title,
              description: payload.description,
              assignee: payload.assignee,
              status: payload.status,
              priority: payload.priority,
              deadline: payload.deadline,
            }
          : payload,
      );
    } catch (requestError) {
      setError(requestError.message || getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      title={task ? "Chỉnh sửa công việc" : "Tạo công việc"}
      subtitle={
        task
          ? "Cập nhật thông tin và người phụ trách."
          : "Điền thông tin để thêm task vào dự án."
      }
      onClose={onCancel}
    >
      <form onSubmit={submit}>
        <label className="form-field">
          <span>
            Tên công việc <b>*</b>
          </span>
          <input
            className="form-control"
            required
            maxLength="150"
            value={values.title}
            onChange={(event) => change("title", event.target.value)}
            placeholder="Ví dụ: Hoàn thiện giao diện đăng nhập"
          />
        </label>
        <label className="form-field">
          <span>Mô tả</span>
          <textarea
            className="form-control"
            rows="4"
            maxLength="2000"
            value={values.description}
            onChange={(event) => change("description", event.target.value)}
            placeholder="Thêm thông tin cho công việc..."
          />
        </label>
        <div className="form-grid">
          <label className="form-field">
            <span>
              Dự án <b>*</b>
            </span>
            <select
              className="form-select"
              required
              disabled={Boolean(task)}
              value={values.project}
              onChange={(event) => {
                change("project", event.target.value);
                change("assignee", "");
              }}
            >
              <option value="">Chọn dự án</option>
              {projects.map((project) => (
                <option key={project._id} value={project._id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>
              Người tạo <b>*</b>
            </span>
            <select
              className="form-select"
              required
              disabled={Boolean(task)}
              value={values.createdBy}
              onChange={(event) => change("createdBy", event.target.value)}
            >
              <option value="">Chọn người tạo</option>
              {users.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-grid">
          <label className="form-field">
            <span>Người phụ trách</span>
            <select
              className="form-select"
              value={values.assignee}
              onChange={(event) => change("assignee", event.target.value)}
            >
              <option value="">Chưa giao</option>
              {members.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Hạn hoàn thành</span>
            <input
              className="form-control"
              type="date"
              value={values.deadline}
              onChange={(event) => change("deadline", event.target.value)}
            />
          </label>
        </div>
        <div className="form-grid">
          <label className="form-field">
            <span>Trạng thái</span>
            <select
              className="form-select"
              value={values.status}
              onChange={(event) => change("status", event.target.value)}
            >
              {STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Độ ưu tiên</span>
            <select
              className="form-select"
              value={values.priority}
              onChange={(event) => change("priority", event.target.value)}
            >
              {PRIORITIES.map((priority) => (
                <option key={priority.value} value={priority.value}>
                  {priority.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}
        {!optionsLoading && (!projects.length || !users.length) && (
          <p className="form-hint">
            Cần có ít nhất một dự án và một người dùng để tạo công việc.
          </p>
        )}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button btn btn-outline-secondary"
            onClick={onCancel}
          >
            Hủy
          </button>
          <button
            type="submit"
            className="primary-button btn btn-primary"
            disabled={
              saving || optionsLoading || !projects.length || !users.length
            }
          >
            {saving ? (
              <LoaderCircle className="spin" size={17} />
            ) : (
              <Check size={17} />
            )}
            {task ? "Lưu thay đổi" : "Tạo công việc"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

export default TaskForm;
