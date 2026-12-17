import { useCallback, useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router";
import { Alert, Button, Container, Form, Modal, Table } from "react-bootstrap";

import { AuthProvider, apiRequest, useAuth } from "./auth";
import {
  AccountNavigation,
  AdminUsersPage,
  ChangePasswordPage,
  LoginPage,
  ProfilePage,
  RegisterPage,
  RequireAuth,
} from "./AuthPages";
import AppLayout from "./components/AppLayout";
import TaskDetailModal from "./components/TaskDetailModal";
import TaskFormModal from "./components/TaskFormModal";
import DashboardPage from "./pages/DashboardPage";
import TaskBoardPage from "./pages/TaskBoardPage";
import TaskCollaborationPage from "./pages/TaskCollaborationPage";
import TaskListPage from "./pages/TaskListPage";

import "./App.css";

const statuses = [
  "planning",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
];

const statusNames = {
  planning: "Planning",
  in_progress: "In progress",
  on_hold: "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
};

function RequireTaskRole() {
  const { user } = useAuth();
  if (!user || !["manager", "admin", "member"].includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

function RequireTaskManager() {
  const { user } = useAuth();
  if (!user || !["manager", "admin"].includes(user.role)) {
    return <Navigate to="/tasks/board" replace />;
  }
  return <Outlet />;
}

function ProjectsPage({ token, user }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [availableMembers, setAvailableMembers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    startDate: "",
    endDate: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadProjects = useCallback(async (page, searchValue, statusValue) => {
    try {
      const query = new URLSearchParams({ page, limit: 5 });
      if (searchValue.trim()) query.set("search", searchValue.trim());
      if (statusValue) query.set("status", statusValue);

      const result = await apiRequest(`/projects?${query.toString()}`);
      setProjects(result.data);
      setPagination(result.pagination);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadProjects(1, "", "");
    }
  }, [token, loadProjects]);

  const updateForm = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const clearForm = () => {
    setForm({ name: "", description: "", startDate: "", endDate: "" });
    setEditingId(null);
  };

  const handleSaveProject = async (event) => {
    event.preventDefault();
    try {
      const isEditing = Boolean(editingId);
      const result = await apiRequest(
        isEditing ? `/projects/${editingId}` : "/projects",
        {
          method: isEditing ? "PUT" : "POST",
          body: JSON.stringify(form),
        },
      );

      clearForm();

      if (!isEditing && result.data?._id) {
        navigate(`/tasks/board?project=${encodeURIComponent(result.data._id)}`);
        return;
      }

      setMessage(isEditing ? "Đã cập nhật Project" : "Đã tạo Project");
      await loadProjects(1, search, statusFilter);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const openProject = async (projectId) => {
    try {
      const requests = [
        apiRequest(`/projects/${projectId}`),
        apiRequest(`/projects/${projectId}/members`),
      ];
      if (user?.role === "manager") {
        requests.push(apiRequest(`/projects/${projectId}/available-members`));
      }

      const [projectResult, membersResult, availableResult] =
        await Promise.all(requests);

      setSelectedProject(projectResult.data);
      setMembers(membersResult.data);
      setAvailableMembers(availableResult?.data || []);
      setMemberEmail("");
      setShowDetails(true);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleEdit = (project) => {
    setEditingId(project._id);
    setForm({
      name: project.name,
      description: project.description || "",
      startDate: project.startDate ? project.startDate.slice(0, 10) : "",
      endDate: project.endDate ? project.endDate.slice(0, 10) : "",
    });
  };

  const handleDelete = async (projectId) => {
    if (!window.confirm("Bạn có chắc muốn xóa Project này?")) return;
    try {
      await apiRequest(`/projects/${projectId}`, { method: "DELETE" });
      if (selectedProject?._id === projectId) {
        setShowDetails(false);
      }
      setMessage("Đã xóa Project");
      await loadProjects(pagination.page, search, statusFilter);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleStatusChange = async (status) => {
    try {
      const result = await apiRequest(
        `/projects/${selectedProject._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      );
      setSelectedProject(result.data);
      setMessage("Đã cập nhật trạng thái");
      await loadProjects(pagination.page, search, statusFilter);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleAddMember = async (event) => {
    event.preventDefault();
    try {
      const result = await apiRequest(
        `/projects/${selectedProject._id}/members`,
        {
          method: "POST",
          body: JSON.stringify({ email: memberEmail }),
        },
      );
      setMembers(result.data);

      const availableResult = await apiRequest(
        `/projects/${selectedProject._id}/available-members`,
      );
      setAvailableMembers(availableResult.data);
      setMemberEmail("");
      setMessage("Đã thêm thành viên");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      await apiRequest(`/projects/${selectedProject._id}/members/${userId}`, {
        method: "DELETE",
      });
      setMembers(members.filter((member) => member.user._id !== userId));

      const availableResult = await apiRequest(
        `/projects/${selectedProject._id}/available-members`,
      );
      setAvailableMembers(availableResult.data);
      setMessage("Đã xóa thành viên");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h1 className="mb-0">Projects</h1>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/dashboard" variant="outline-primary" size="sm">
            Dashboard Thống Kê
          </Button>
          <Button
            as={Link}
            to="/collaboration"
            variant="outline-primary"
            size="sm"
          >
            Collaboration
          </Button>
          {["manager", "admin"].includes(user?.role) && (
            <Button as={Link} to="/tasks/board" variant="primary" size="sm">
              Kanban Board
            </Button>
          )}
        </div>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {message && (
        <Alert variant="success" dismissible onClose={() => setMessage("")}>
          {message}
        </Alert>
      )}

      {user?.role === "manager" && (
        <Form onSubmit={handleSaveProject} className="border rounded p-3 mb-4">
          <h2 className="h5">
            {editingId ? "Chỉnh sửa Project" : "Tạo Project"}
          </h2>

          <Form.Group className="mb-2">
            <Form.Label>Tên Project</Form.Label>
            <Form.Control
              name="name"
              value={form.name}
              onChange={updateForm}
              required
            />
          </Form.Group>

          <Form.Group className="mb-2">
            <Form.Label>Mô tả</Form.Label>
            <Form.Control
              as="textarea"
              name="description"
              value={form.description}
              onChange={updateForm}
            />
          </Form.Group>

          <div className="row">
            <Form.Group className="col-md-6 mb-2">
              <Form.Label>Ngày bắt đầu</Form.Label>
              <Form.Control
                type="date"
                name="startDate"
                value={form.startDate}
                onChange={updateForm}
              />
            </Form.Group>
            <Form.Group className="col-md-6 mb-2">
              <Form.Label>Ngày kết thúc</Form.Label>
              <Form.Control
                type="date"
                name="endDate"
                value={form.endDate}
                onChange={updateForm}
              />
            </Form.Group>
          </div>

          <Button type="submit" className="me-2">
            {editingId ? "Lưu thay đổi" : "Tạo Project"}
          </Button>
          {editingId && (
            <Button variant="secondary" onClick={clearForm}>
              Hủy
            </Button>
          )}
        </Form>
      )}

      <div className="d-flex gap-2 mb-3">
        <Form.Control
          placeholder="Tìm theo tên hoặc mô tả"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              loadProjects(1, search, statusFilter);
            }
          }}
        />
        <Form.Select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            loadProjects(1, search, event.target.value);
          }}
        >
          <option value="">Tất cả trạng thái</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusNames[status]}
            </option>
          ))}
        </Form.Select>
        <Button onClick={() => loadProjects(1, search, statusFilter)}>
          Tìm
        </Button>
      </div>

      <Table bordered responsive>
        <thead>
          <tr>
            <th>Tên</th>
            <th>Trạng thái</th>
            <th>Manager</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project._id}>
              <td>{project.name}</td>
              <td>{statusNames[project.status]}</td>
              <td>{project.manager?.name || "-"}</td>
              <td className="text-nowrap">
                <Button
                  size="sm"
                  variant="outline-primary"
                  className="me-1"
                  onClick={() => openProject(project._id)}
                >
                  Chi tiết
                </Button>
                {user?.role === "manager" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      className="me-1"
                      onClick={() => handleEdit(project)}
                    >
                      Sửa
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => handleDelete(project._id)}
                    >
                      Xóa
                    </Button>
                  </>
                )}
              </td>
            </tr>
          ))}
          {!projects.length && (
            <tr>
              <td colSpan={4} className="text-center">
                Không có Project
              </td>
            </tr>
          )}
        </tbody>
      </Table>

      <div className="d-flex align-items-center gap-2">
        <Button
          size="sm"
          variant="outline-secondary"
          disabled={pagination.page <= 1}
          onClick={() =>
            loadProjects(pagination.page - 1, search, statusFilter)
          }
        >
          Trang trước
        </Button>
        <span>
          Trang {pagination.page} / {pagination.pages || 1}
        </span>
        <Button
          size="sm"
          variant="outline-secondary"
          disabled={pagination.page >= pagination.pages}
          onClick={() =>
            loadProjects(pagination.page + 1, search, statusFilter)
          }
        >
          Trang sau
        </Button>
      </div>

      <Modal show={showDetails} onHide={() => setShowDetails(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{selectedProject?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedProject && (
            <>
              <p>{selectedProject.description || "Không có mô tả"}</p>
              <p>Manager: {selectedProject.manager?.name || "-"}</p>

              {user?.role === "manager" && (
                <Form.Select
                  className="mb-3"
                  value={selectedProject.status}
                  onChange={(event) => handleStatusChange(event.target.value)}
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {statusNames[status]}
                    </option>
                  ))}
                </Form.Select>
              )}

              <h3 className="h6">Thành viên</h3>
              <ul>
                {members.map((member) => (
                  <li key={member._id}>
                    {member.user?.name} ({member.user?.email})
                    {user?.role === "manager" && (
                      <Button
                        size="sm"
                        variant="link"
                        onClick={() => handleRemoveMember(member.user._id)}
                      >
                        Xóa
                      </Button>
                    )}
                  </li>
                ))}
                {!members.length && <li>Chưa có thành viên</li>}
              </ul>

              {user?.role === "manager" && (
                <Form onSubmit={handleAddMember} className="d-flex gap-2">
                  <Form.Select
                    value={memberEmail}
                    onChange={(event) => setMemberEmail(event.target.value)}
                    disabled={!availableMembers.length}
                    required
                  >
                    <option value="">
                      {availableMembers.length
                        ? "Chọn thành viên"
                        : "Không có tài khoản phù hợp"}
                    </option>
                    {availableMembers.map((availableMember) => (
                      <option
                        key={availableMember._id}
                        value={availableMember.email}
                      >
                        {availableMember.name} ({availableMember.email})
                      </option>
                    ))}
                  </Form.Select>
                  <Button type="submit" disabled={!availableMembers.length}>
                    Thêm thành viên
                  </Button>
                </Form>
              )}
              {user?.role === "manager" && !availableMembers.length && (
                <small className="text-muted d-block mt-2">
                  Hãy tạo tài khoản thành viên trước khi thêm vào Project.
                </small>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDetails(false)}>
            Đóng
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

function AuthenticatedLayout() {
  return (
    <>
      <AccountNavigation />
      <Outlet />
    </>
  );
}

function ProjectRoute() {
  const { token, user } = useAuth();
  return <ProjectsPage token={token} user={user} />;
}

function AppRoutes() {
  const location = useLocation();
  const backgroundLocation = location.state?.backgroundLocation;

  return (
    <>
      <Routes location={backgroundLocation || location}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<AuthenticatedLayout />}>
            <Route path="/" element={<ProjectRoute />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/collaboration" element={<TaskCollaborationPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />

            <Route element={<RequireAuth admin />}>
              <Route path="/admin/users" element={<AdminUsersPage />} />
            </Route>

            <Route element={<RequireTaskRole />}>
              <Route element={<AppLayout />}>
                <Route path="/tasks/board" element={<TaskBoardPage />} />
                <Route path="/tasks" element={<TaskListPage />} />
                <Route path="/tasks/:id" element={<TaskDetailModal />} />
                <Route element={<RequireTaskManager />}>
                  <Route path="/tasks/new" element={<TaskFormModal />} />
                  <Route path="/tasks/:id/edit" element={<TaskFormModal />} />
                </Route>
              </Route>
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {backgroundLocation && (
        <Routes>
          <Route element={<RequireAuth />}>
            <Route element={<RequireTaskRole />}>
              <Route path="/tasks/:id" element={<TaskDetailModal />} />
              <Route element={<RequireTaskManager />}>
                <Route path="/tasks/new" element={<TaskFormModal />} />
                <Route path="/tasks/:id/edit" element={<TaskFormModal />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      )}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
