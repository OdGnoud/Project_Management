import { useCallback, useEffect, useRef, useState } from "react";
import {
  CircleAlert,
  LayoutGrid,
  List,
  LoaderCircle,
  Plus,
} from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useAuth } from "../auth";
import { getTasks, updateTaskStatus } from "../api/tasks";
import PageHeader from "../components/PageHeader";
import TaskCard from "../components/TaskCard";
import { getErrorMessage, STATUSES } from "../constants/tasks";

function TaskBoardPage() {
  const { user } = useAuth();
  const canManageTasks = ["manager", "admin"].includes(user?.role);
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const project = searchParams.get("project") || "";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draggedTask, setDraggedTask] = useState("");
  const requestId = useRef(0);

  const loadTasks = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    if (!project) {
      setTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const firstPage = await getTasks({ project, page: 1, limit: 50 });
      const remainingPages = await Promise.all(
        Array.from(
          { length: firstPage.pagination.totalPages - 1 },
          (_, index) => getTasks({ project, page: index + 2, limit: 50 }),
        ),
      );
      if (currentRequestId !== requestId.current) return;
      setTasks([
        ...firstPage.data,
        ...remainingPages.flatMap(({ data }) => data),
      ]);
    } catch (requestError) {
      if (currentRequestId !== requestId.current) return;
      setError(getErrorMessage(requestError));
      setTasks([]);
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [project]);

  useEffect(() => {
    if (!location.state?.backgroundLocation) loadTasks();
  }, [loadTasks, location.key, location.state?.backgroundLocation]);

  const moveTask = async (id, status) => {
    const task = tasks.find((item) => item._id === id);
    if (!task || task.status === status) return;
    setTasks(
      // thực hiện ở frontend trước
      (current) =>
        current.map((item) => (item._id === id ? { ...item, status } : item)),
    );
    try {
      await updateTaskStatus(id, status);
      await loadTasks();
    } catch (requestError) {
      await loadTasks();
      setError(getErrorMessage(requestError));
    }
  };

  return (
    <section className="page-content">
      <PageHeader
        title="Task Board"
        subtitle="Kéo thả công việc để cập nhật tiến độ dự án."
        showAction={canManageTasks}
      />
      <section className="tasks-panel card shadow-sm">
        <div className="panel-heading">
          <div>
            <h2>Bảng Kanban</h2>
          </div>
          <div className="view-switch">
            <Link className="active" to={`/tasks/board${location.search}`}>
              <LayoutGrid size={16} />
              Bảng
            </Link>
            <Link to={`/tasks${location.search}`}>
              <List size={16} />
              Danh sách
            </Link>
          </div>
        </div>
        {error && (
          <div className="error-banner alert alert-danger" role="alert">
            <CircleAlert size={17} />
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Đóng thông báo">
              ×
            </button>
          </div>
        )}
        {loading ? (
          <div className="loading-state">
            <LoaderCircle className="spin" size={24} />
            Đang tải công việc...
          </div>
        ) : (
          <div className="board">
            {STATUSES.map((status) => {
              const columnTasks = tasks.filter(
                (task) => task.status === status.value,
              );
              return (
                <section
                  className={`board-column column-${status.value} col`}
                  key={status.value}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    moveTask(
                      draggedTask || event.dataTransfer.getData("text/plain"), // lấy dữ liệu từ data
                      status.value,
                    );
                    setDraggedTask("");
                  }}
                >
                  <div className="column-heading">
                    <span className={`column-dot ${status.value}`} />
                    <h3>{status.label}</h3>
                    <span className="column-count">{columnTasks.length}</span>
                    {canManageTasks && (
                      <Link
                        className="icon-button column-add"
                        to="/tasks/new"
                        state={{
                          backgroundLocation: location,
                          initialStatus: status.value,
                          initialProject: project,
                        }}
                        aria-label={`Tạo task ${status.label}`}
                      >
                        <Plus size={17} />
                      </Link>
                    )}
                  </div>
                  <div className="column-cards">
                    {columnTasks.map((task) => (
                      <TaskCard
                        key={task._id}
                        task={task}
                        draggable={canManageTasks}
                        onDragStart={(event, id) => {
                          setDraggedTask(id);
                          event.dataTransfer.setData("text/plain", id);
                          event.dataTransfer.effectAllowed = "move";
                        }}
                      />
                    ))}
                    {!columnTasks.length && (
                      <div className="empty-column">Chưa có công việc</div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
}

export default TaskBoardPage;
