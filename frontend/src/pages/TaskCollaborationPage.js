import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  ListGroup,
  Row,
} from "react-bootstrap";
import { useSearchParams } from "react-router";
import { apiRequest, useAuth } from "../auth";
import TaskCollaborationPanel from "../components/TaskCollaborationPanel";
import { STATUSES } from "../constants/tasks";

const STATUS_BADGE = {
  todo: "secondary",
  in_progress: "primary",
  review: "warning",
  done: "success",
};

const MEMBER_STATUSES = ["todo", "in_progress", "review"];

function TaskCollaborationPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState(
    searchParams.get("taskId") || "",
  );
  const [projectFilter, setProjectFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [collabVersion, setCollabVersion] = useState(0);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiRequest("/activities/tasks")
      .then((result) => {
        if (!active) return;
        const list = result.data || [];
        setTasks(list);

        const paramTaskId = searchParams.get("taskId");
        if (paramTaskId && list.some((t) => t._id === paramTaskId)) {
          setSelectedTaskId(paramTaskId);
        } else if (!paramTaskId && list.length > 0) {
          setSelectedTaskId(list[0]._id);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams]);

  const projects = useMemo(() => {
    const map = new Map();
    tasks.forEach((task) => {
      if (task.project?._id && !map.has(task.project._id)) {
        map.set(task.project._id, task.project.name);
      }
    });
    return Array.from(map, ([id, name]) => ({ id, name }));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (projectFilter && task.project?._id !== projectFilter) return false;
      if (
        keyword &&
        !task.title.toLowerCase().includes(keyword) &&
        !(task.project?.name || "").toLowerCase().includes(keyword)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, projectFilter, search]);

  const selectedTask = tasks.find((task) => task._id === selectedTaskId);

  const selectTask = (taskId) => {
    setSelectedTaskId(taskId);
    setStatusMessage("");
    setSearchParams({ taskId });
  };

  const isPrivileged = user?.role === "manager" || user?.role === "admin";
  const isAssignee =
    selectedTask &&
    (selectedTask.assignee?._id === user?.id ||
      selectedTask.assignee === user?.id);
  const canMemberUpdate =
    user?.role === "member" && isAssignee && selectedTask?.status !== "done";

  const availableStatuses = isPrivileged
    ? STATUSES
    : canMemberUpdate
      ? STATUSES.filter((item) => MEMBER_STATUSES.includes(item.value))
      : [];

  const handleStatusChange = async (nextStatus) => {
    if (!selectedTask || nextStatus === selectedTask.status) return;
    setUpdatingStatus(true);
    setError("");
    setStatusMessage("");
    try {
      await apiRequest(`/tasks/${selectedTask._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setTasks((current) =>
        current.map((item) =>
          item._id === selectedTask._id ? { ...item, status: nextStatus } : item,
        ),
      );
      setCollabVersion((version) => version + 1);
      const label =
        STATUSES.find((item) => item.value === nextStatus)?.label || nextStatus;
      setStatusMessage(`Đã cập nhật trạng thái sang "${label}"`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="mb-3">
        <h1 className="h2 mb-1">Collaboration: Comment & Activity Timeline</h1>
        <p className="text-muted mb-0">
          Nhấn trực tiếp vào một Task để cập nhật tiến độ, xem lịch sử hoạt động và trao đổi bình luận.
        </p>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {statusMessage && (
        <Alert
          variant="success"
          dismissible
          onClose={() => setStatusMessage("")}
        >
          {statusMessage}
        </Alert>
      )}

      <Row className="g-4">
        <Col lg={4}>
          <Card className="shadow-sm border-0">
            <Card.Body>
              <Card.Title className="h6 mb-3">
                Danh sách công việc ({filteredTasks.length})
              </Card.Title>
              <Form.Control
                size="sm"
                className="mb-2"
                placeholder="Tìm theo tên task hoặc dự án..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <Form.Select
                size="sm"
                className="mb-3"
                value={projectFilter}
                onChange={(event) => setProjectFilter(event.target.value)}
              >
                <option value="">Tất cả dự án</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </Form.Select>

              {loading ? (
                <p className="text-muted small mb-0">Đang tải danh sách task...</p>
              ) : !filteredTasks.length ? (
                <p className="text-muted small mb-0">
                  Chưa có công việc nào trong các dự án của bạn.
                </p>
              ) : (
                <ListGroup
                  variant="flush"
                  style={{ maxHeight: 520, overflowY: "auto" }}
                >
                  {filteredTasks.map((task) => {
                    const statusInfo = STATUSES.find(
                      (s) => s.value === task.status,
                    );
                    const active = task._id === selectedTaskId;
                    return (
                      <ListGroup.Item
                        key={task._id}
                        action
                        active={active}
                        onClick={() => selectTask(task._id)}
                        className="rounded mb-1 border"
                      >
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <strong className="small">{task.title}</strong>
                          <Badge
                            bg={
                              active
                                ? "light"
                                : STATUS_BADGE[task.status] || "secondary"
                            }
                            text={active ? "dark" : undefined}
                          >
                            {statusInfo?.label || task.status}
                          </Badge>
                        </div>
                        <div
                          className={`small mt-1 ${
                            active ? "text-white-50" : "text-muted"
                          }`}
                        >
                          {task.project?.name || "Chưa có dự án"}
                          {task.assignee?.name ? ` • ${task.assignee.name}` : ""}
                        </div>
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={8}>
          {selectedTask && (
            <Card className="shadow-sm border-0 mb-3">
              <Card.Body className="py-3">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <div>
                    <h2 className="h5 mb-1">{selectedTask.title}</h2>
                    <div className="small text-muted">
                      Dự án: <strong>{selectedTask.project?.name || "-"}</strong>
                      {" • "}
                      Người thực hiện:{" "}
                      <strong>{selectedTask.assignee?.name || "Chưa giao"}</strong>
                    </div>
                  </div>
                  <Badge bg={STATUS_BADGE[selectedTask.status] || "secondary"}>
                    {STATUSES.find((s) => s.value === selectedTask.status)
                      ?.label || selectedTask.status}
                  </Badge>
                </div>

                {availableStatuses.length > 0 ? (
                  <div className="mt-3 pt-3 border-top">
                    <div className="d-flex align-items-center flex-wrap gap-2">
                      <span className="small text-muted fw-medium">
                        Cập nhật trạng thái:
                      </span>
                      {availableStatuses.map((item) => {
                        const isCurrent = selectedTask.status === item.value;
                        const label =
                          item.value === "review" && user?.role === "member"
                            ? "Gửi duyệt (Review)"
                            : item.value === "done" &&
                                selectedTask.status === "review"
                              ? "Duyệt Hoàn thành"
                              : item.label;
                        return (
                          <Button
                            key={item.value}
                            size="sm"
                            variant={
                              isCurrent
                                ? STATUS_BADGE[item.value] || "primary"
                                : "outline-secondary"
                            }
                            disabled={updatingStatus || isCurrent}
                            onClick={() => handleStatusChange(item.value)}
                          >
                            {label}
                          </Button>
                        );
                      })}
                    </div>
                    {user?.role === "member" && (
                      <div className="small text-muted mt-2">
                        Member có thể chuyển tới <strong>Review</strong> để Manager kiểm tra và duyệt <strong>Hoàn thành</strong>.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 pt-2 border-top small text-muted">
                    {selectedTask.status === "done" && isAssignee
                      ? "Task này đã được Manager duyệt hoàn thành."
                      : "Chỉ người được giao task hoặc Manager mới có thể cập nhật trạng thái."}
                  </div>
                )}
              </Card.Body>
            </Card>
          )}
          <TaskCollaborationPanel
            taskId={selectedTaskId}
            refreshTrigger={collabVersion}
          />
        </Col>
      </Row>
    </Container>
  );
}

export default TaskCollaborationPage;
