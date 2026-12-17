import { useEffect, useState } from "react";
import { AlignLeft, CalendarDays, LoaderCircle } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useAuth } from "../auth";
import { assignTask, deleteTask, getTask, getTaskOptions } from "../api/tasks";
import {
  formatDate,
  getErrorMessage,
  getName,
  PRIORITIES,
  STATUSES,
} from "../constants/tasks";
import ModalDialog from "./ModalDialog";

function TaskDetailModal() {
  const { user } = useAuth();
  const canManageTasks = ["manager", "admin"].includes(user?.role);
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backgroundLocation = location.state?.backgroundLocation;
  const close = () => navigate("/tasks");
  const [task, setTask] = useState(null);
  const [members, setMembers] = useState([]);
  const [error, setError] = useState("");
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    let active = true;
    setTask(null);
    setMembers([]);
    setError("");
    const requests = [getTask(id)];
    if (canManageTasks) requests.push(getTaskOptions());
    Promise.all(requests)
      .then(([taskData, options]) => {
        if (!active) return;
        setTask(taskData);
        if (options) {
          if (options) {
            const project = options.projects.find(
              (item) => item._id === (taskData.project?._id || taskData.project),
            );
            setMembers(
              project?.members?.map((member) => member.user).filter(Boolean) || [],
            );
          }
        }
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, [canManageTasks, id]);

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
      setTask(await getTask(id)); // cập nhật lại mới nhất
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setAssigning(false);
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
  const status = STATUSES.find((item) => item.value === task.status);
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
            <span className={`status-badge badge ${task.status}`}>
              {status?.label || task.status}
            </span>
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
            <span>{canManageTasks ? "Giao cho member" : "Người phụ trách"}</span>
            {canManageTasks ? (
              <select
                className="form-select"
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
            ) : (
              <strong>{getName(task.assignee) || "Chưa giao"}</strong>
            )}
          </div>
        </div>
        {canManageTasks && (
          <div className="detail-actions">
            <button
              className="secondary-button btn btn-outline-danger danger-button"
              onClick={remove}
            >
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
        )}
      </div>
    </ModalDialog>
  );
}

export default TaskDetailModal;
