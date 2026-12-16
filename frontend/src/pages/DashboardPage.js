import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Container,
  Form,
  ProgressBar,
  Row,
  Table,
} from "react-bootstrap";
import { apiRequest, useAuth } from "../auth";

const STATUS_META = [
  { key: "todo", label: "To Do", variant: "secondary" },
  { key: "in_progress", label: "In Progress", variant: "primary" },
  { key: "review", label: "Review", variant: "warning" },
  { key: "done", label: "Done", variant: "success" },
];

function DashboardPage() {
  const { user } = useAuth();
  const [role, setRole] = useState(user?.role || "admin");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dashboard, setDashboard] = useState({
    totalTasks: 0,
    completionRate: 0,
    overdueCount: 0,
    upcomingCount: 0,
    statusCounts: { todo: 0, in_progress: 0, review: 0, done: 0 },
    overdueTasks: [],
    upcomingTasks: [],
  });
  const [projectsProgress, setProjectsProgress] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (role === "manager" && user?.id) params.set("managerId", user.id);
      if (role === "member" && user?.id) params.set("memberId", user.id);

      const query = params.toString();
      const [dashData, progData] = await Promise.all([
        apiRequest(`/dashboard/${role}${query ? `?${query}` : ""}`),
        apiRequest("/dashboard/projects/progress"),
      ]);

      setDashboard({
        totalTasks: dashData.totalTasks || 0,
        completionRate: dashData.completionRate || 0,
        overdueCount: dashData.overdueCount || 0,
        upcomingCount: dashData.upcomingCount || 0,
        statusCounts: dashData.statusCounts || {
          todo: 0,
          in_progress: 0,
          review: 0,
          done: 0,
        },
        overdueTasks: dashData.overdueTasks || [],
        upcomingTasks: dashData.upcomingTasks || [],
      });
      setProjectsProgress(progData.data || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [role, startDate, endDate, user?.id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalTasks = dashboard.totalTasks || 0;

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <h1 className="h2 mb-0">Dashboard Thống Kê</h1>
        <Form
          className="d-flex flex-wrap gap-2 align-items-center"
          onSubmit={(event) => {
            event.preventDefault();
            loadDashboard();
          }}
        >
          <Form.Select
            aria-label="Chọn vai trò thống kê"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            style={{ width: "auto" }}
          >
            <option value="admin">Admin Dashboard</option>
            <option value="manager">Manager Dashboard</option>
            <option value="member">Member Dashboard</option>
          </Form.Select>
          <Form.Control
            type="date"
            aria-label="Từ ngày"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            style={{ width: "auto" }}
          />
          <Form.Control
            type="date"
            aria-label="Đến ngày"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            style={{ width: "auto" }}
          />
          <Button type="submit" disabled={loading}>
            {loading ? "Đang tải..." : "Lọc thống kê"}
          </Button>
        </Form>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Row className="g-3 mb-4">
        <Col sm={6} lg={3}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Body>
              <div className="text-muted small mb-1">Tổng số Task</div>
              <div className="fs-2 fw-bold">{dashboard.totalTasks}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col sm={6} lg={3}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Body>
              <div className="text-muted small mb-1">Tỷ lệ hoàn thành</div>
              <div className="fs-2 fw-bold text-success">
                {dashboard.completionRate}%
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col sm={6} lg={3}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Body>
              <div className="text-muted small mb-1">Task quá hạn</div>
              <div className="fs-2 fw-bold text-danger">
                {dashboard.overdueCount}
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col sm={6} lg={3}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Body>
              <div className="text-muted small mb-1">Gần Deadline (3 ngày)</div>
              <div className="fs-2 fw-bold text-warning">
                {dashboard.upcomingCount}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="g-4 mb-4">
        <Col lg={6}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Body>
              <Card.Title className="h6 text-muted mb-3">
                Thống kê Task theo Status
              </Card.Title>
              {STATUS_META.map((item) => {
                const count = dashboard.statusCounts[item.key] || 0;
                const percent =
                  totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
                return (
                  <div key={item.key} className="mb-3">
                    <div className="d-flex justify-content-between small mb-1">
                      <span>{item.label}</span>
                      <span className="fw-semibold">
                        {count} ({percent}%)
                      </span>
                    </div>
                    <ProgressBar now={percent} variant={item.variant} />
                  </div>
                );
              })}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Body>
              <Card.Title className="h6 text-muted mb-3">
                Tiến độ dự án (%)
              </Card.Title>
              {!projectsProgress.length ? (
                <p className="text-muted mb-0">Chưa có dự án nào.</p>
              ) : (
                projectsProgress.map((project) => (
                  <div key={project.projectId} className="mb-3">
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-medium">{project.name}</span>
                      <span>
                        {project.doneTasks}/{project.totalTasks} task (
                        {project.progress}%)
                      </span>
                    </div>
                    <ProgressBar
                      now={project.progress}
                      variant="primary"
                      label={`${project.progress}%`}
                    />
                  </div>
                ))
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="g-4">
        <Col lg={6}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Body>
              <Card.Title className="h6 text-muted mb-3">
                Danh sách Task quá hạn
              </Card.Title>
              <Table responsive hover size="sm" className="mb-0">
                <thead>
                  <tr>
                    <th>Tiêu đề</th>
                    <th>Dự án</th>
                    <th>Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {!dashboard.overdueTasks.length ? (
                    <tr>
                      <td colSpan={3} className="text-center text-muted">
                        Không có dữ liệu
                      </td>
                    </tr>
                  ) : (
                    dashboard.overdueTasks.map((task) => (
                      <tr key={task._id}>
                        <td>{task.title}</td>
                        <td>{task.project?.name || "-"}</td>
                        <td>
                          {task.deadline
                            ? new Date(task.deadline).toLocaleDateString("vi-VN")
                            : "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Body>
              <Card.Title className="h6 text-muted mb-3">
                Công việc gần Deadline
              </Card.Title>
              <Table responsive hover size="sm" className="mb-0">
                <thead>
                  <tr>
                    <th>Tiêu đề</th>
                    <th>Dự án</th>
                    <th>Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {!dashboard.upcomingTasks.length ? (
                    <tr>
                      <td colSpan={3} className="text-center text-muted">
                        Không có dữ liệu
                      </td>
                    </tr>
                  ) : (
                    dashboard.upcomingTasks.map((task) => (
                      <tr key={task._id}>
                        <td>{task.title}</td>
                        <td>{task.project?.name || "-"}</td>
                        <td>
                          {task.deadline
                            ? new Date(task.deadline).toLocaleDateString("vi-VN")
                            : "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default DashboardPage;
