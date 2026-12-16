import { useEffect, useState } from "react";
import { AlignLeft, CalendarDays, LoaderCircle } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import {
  assignTask,
  deleteTask,
  getTask,
  getTaskOptions,
  updateTaskStatus,
} from "../api/tasks";
import {
  formatDate,
  getErrorMessage,
  getName,
  PRIORITIES,
  STATUSES,
} from "../constants/tasks";
import ModalDialog from "./ModalDialog";
import TaskCollaborationPanel from "./TaskCollaborationPanel";

function TaskDetailModal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backgroundLocation = location.state?.backgroundLocation;
  const close = () =>
    navigate(
      backgroundLocation
        ? `${backgroundLocation.pathname}${backgroundLocation.search}${backgroundLocation.hash}`
        : "/tasks",
    );
  const [task, setTask] = useState(null);
  const [members, setMembers] = useState([]);
  const [error, setError] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [collabVersion, setCollabVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setTask(null);
    setMembers([]);
    setError("");
    Promise.all([getTask(id), getTaskOptions()])
      .then(([taskData, options]) => {
        if (!active) return;
        setTask(taskData);
        const project = options.projects.find(
          (item) => item._id === (taskData.project?._id || taskData.project),
        );
        setMembers(
          project?.members?.map((member) => member.user).filter(Boolean) || [],
        );
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, [id]);

  const remove = async () => {
    if (!window.confirm("Bạn có chắc muốn xóa công việc này?")) return;
    try {
      await deleteTask(id);
      close();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const changeAssignee = async (assignee) => {
    setAssigning(true);
    setError("");
    try {
      await assignTask(id, assignee);
      setTask(await getTask(id));
      setCollabVersion((version) => version + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setAssigning(false);
    }
  };

  const changeStatus = async (nextStatus) => {
    setUpdatingStatus(true);
    setError("");
    try {
      await updateTaskStatus(id, nextStatus);
      setTask(await getTask(id));
      setCollabVersion((version) => version + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (error && !task)
    return (
      <ModalDialog title="Không thể tải công việc" onClose={close}>
        <div className="task-modal-content">
          <div className="error-banner alert alert-danger" role="alert">
            {error}
          </div>
        </div>
      </ModalDialog>
    );
  if (!task)
    return (
      <ModalDialog title="Đang tải công việc" onClose={close}>
        <div className="loading-state">
          <LoaderCircle className="spin" size={24} />
          Đang tải công việc...
        </div>
      </ModalDialog>
    );
  const priority = PRIORITIES.find((item) => item.value === task.priority);

  return (
    <ModalDialog
      title={task.title}
      subtitle={task.project?.name || "Công việc dự án"}
      onClose={close}
      className="task-detail-modal"
    >
      {error && (
        <div className="error-banner alert alert-danger" role="alert">
          {error}
        </div>
      )}
      <div className="task-modal-content">
        <h3>Mô tả</h3>
        <p className="detail-description">
          {task.description || "Chưa có mô tả cho công việc này."}
        </p>
        <div className="detail-meta">
          <div>
            <span>Trạng thái</span>
            <select
              className="form-select"
              disabled={updatingStatus}
              value={task.status}
              onChange={(event) => changeStatus(event.target.value)}
            >
              {STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span>Độ ưu tiên</span>
            <span className={`priority-badge badge ${task.priority}`}>
              {priority?.label || task.priority}
            </span>
          </div>
          <div>
            <span>Hạn hoàn thành</span>
            <strong>
              <CalendarDays size={15} />
              {formatDate(task.deadline)}
            </strong>
          </div>
          <div>
            <span>Dự án</span>
            <strong>{task.project?.name || "Chưa có dự án"}</strong>
          </div>
          <div>
            <span>Người tạo</span>
            <strong>{getName(task.createdBy) || "Không rõ"}</strong>
          </div>
          <div className="detail-assignee-row">
            <span>Giao cho member</span>
            <select className="form-select"
              disabled={assigning}
              value={task.assignee?._id || task.assignee || ""}
              onChange={(event) => changeAssignee(event.target.value)}
            >
              <option value="">Chưa giao</option>
              {members.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="detail-actions">
          <button className="secondary-button btn btn-outline-danger danger-button" onClick={remove}>
            Xóa
          </button>
          <Link
            className="primary-button btn btn-primary"
            to={`/tasks/${id}/edit`}
            state={backgroundLocation ? { backgroundLocation } : undefined}
          >
            <AlignLeft size={17} />
            Chỉnh sửa
          </Link>
        </div>
        <TaskCollaborationPanel
          taskId={task._id}
          refreshTrigger={collabVersion}
          compact
        />
      </div>
    </ModalDialog>
  );
}

export default TaskDetailModal;
