import { useCallback, useEffect, useState } from "react";
import {
  CircleAlert,
  LayoutGrid,
  List,
  LoaderCircle,
  Plus,
} from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router";
import { getTasks, updateTaskStatus } from "../api/tasks";
import PageHeader from "../components/PageHeader";
import TaskCard from "../components/TaskCard";
import TaskFilters from "../components/TaskFilters";
import { getErrorMessage, STATUSES } from "../constants/tasks";

const initialFilters = {
  search: "",
  status: "",
  priority: "",
  deadlineFrom: "",
  deadlineTo: "",
  sortBy: "createdAt",
  sortOrder: "desc",
};

function TaskBoardPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    project: searchParams.get("project") || "",
  }));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draggedTask, setDraggedTask] = useState("");

  const loadTasks = useCallback(async () => {
    if (!filters.project) {
      setTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const firstPage = await getTasks({ ...filters, page: 1, limit: 50 });
      const remainingPages = await Promise.all(
        Array.from(
          { length: firstPage.pagination.totalPages - 1 },
          (_, index) => getTasks({ ...filters, page: index + 2, limit: 50 }),
        ),
      );
      setTasks([
        ...firstPage.data,
        ...remainingPages.flatMap(({ data }) => data),
      ]);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (!location.state?.backgroundLocation) loadTasks();
  }, [loadTasks, location.key, location.state?.backgroundLocation]);

  useEffect(() => {
    const project = searchParams.get("project") || "";
    setFilters((current) =>
      current.project === project ? current : { ...current, project },
    );
  }, [searchParams]);

  const changeFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    if (key === "project") {
      const nextParams = new URLSearchParams(searchParams);
      if (value) nextParams.set("project", value);
      else nextParams.delete("project");
      setSearchParams(nextParams);
    }
  };
  const moveTask = async (id, status) => {
    const task = tasks.find((item) => item._id === id);
    if (!task || task.status === status) return;
    setTasks((current) =>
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
        <TaskFilters
          filters={filters}
          onChange={changeFilter}
          includeSort={false}
        />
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
                      draggedTask || event.dataTransfer.getData("text/plain"),
                      status.value,
                    );
                    setDraggedTask("");
                  }}
                >
                  <div className="column-heading">
                    <span className={`column-dot ${status.value}`} />
                    <h3>{status.label}</h3>
                    <span className="column-count">{columnTasks.length}</span>
                    <Link
                      className="icon-button column-add"
                      to="/tasks/new"
                      state={{
                        backgroundLocation: location,
                        initialStatus: status.value,
                        initialProject: filters.project,
                      }}
                      aria-label={`Tạo task ${status.label}`}
                    >
                      <Plus size={17} />
                    </Link>
                  </div>
                  <div className="column-cards">
                    {columnTasks.map((task) => (
                      <TaskCard
                        key={task._id}
                        task={task}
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
