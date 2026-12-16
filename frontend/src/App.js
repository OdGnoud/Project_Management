import { useCallback, useEffect, useState } from "react";

import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useLocation,
} from "react-router";

import { Alert, Button, Container, Form, Modal, Table } from "react-bootstrap";

import TaskDetailModal from "./components/TaskDetailModal";
import TaskFormModal from "./components/TaskFormModal";
import AppLayout from "./components/AppLayout";
import TaskBoardPage from "./pages/TaskBoardPage";
import TaskListPage from "./pages/TaskListPage";

import "./App.css";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:9999/api";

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

function App() {
  return (
    <BrowserRouter>
      <TaskRoutes />
    </BrowserRouter>
  );
}

function RequireAuth({ children }) {
  const token = localStorage.getItem("projectToken");
  let role = "";
  try {
    role =
      JSON.parse(localStorage.getItem("projectUser") || "null")?.role || "";
  } catch (error) {
    return <Navigate to="/" replace />;
  }

  if (!token || !["manager", "admin"].includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// ==========================================
// 3. ROUTES PROJECT + TASK
// ==========================================

function TaskRoutes() {
  const location = useLocation();

  const backgroundLocation = location.state?.backgroundLocation;

  return (
    <>
      <Routes location={backgroundLocation || location}>
        {/* PROJECT MANAGEMENT */}
        <Route path="/" element={<ProjectApp />} />

        {/* TASK MANAGEMENT */}
        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="/tasks/board" element={<TaskBoardPage />} />
          <Route path="/tasks" element={<TaskListPage />} />
          <Route path="/tasks/new" element={<TaskFormModal />} />
          <Route path="/tasks/:id" element={<TaskDetailModal />} />
          <Route path="/tasks/:id/edit" element={<TaskFormModal />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* MODAL HIỂN THỊ TRÊN TRANG NỀN */}
      {backgroundLocation && (
        <Routes>
          <Route
            path="/tasks/new"
            element={
              <RequireAuth>
                <TaskFormModal />
              </RequireAuth>
            }
          />

          <Route
            path="/tasks/:id"
            element={
              <RequireAuth>
                <TaskDetailModal />
              </RequireAuth>
            }
          />

          <Route
            path="/tasks/:id/edit"
            element={
              <RequireAuth>
                <TaskFormModal />
              </RequireAuth>
            }
          />
        </Routes>
      )}
    </>
  );
}

// ==========================================
// 4. API PROJECT
// ==========================================

async function request(path, options = {}) {
  const token = localStorage.getItem("projectToken");

  const response = await fetch(`${API_URL}${path}`, {
    ...options,

    headers: {
      "Content-Type": "application/json",

      ...(token ? { Authorization: `Bearer ${token}` } : {}),

      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Yêu cầu không thành công");
  }

  return result;
}

// ==========================================
// 5. PROJECT MANAGEMENT
// GIỮ NGUYÊN LOGIC TỪ MAIN
// ==========================================

function ProjectApp() {
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem("projectToken"));

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("projectUser");

    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  const [members, setMembers] = useState([]);
  const [availableMembers, setAvailableMembers] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    pages: 0,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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

  // LOAD PROJECTS

  const loadProjects = useCallback(async (page, searchValue, statusValue) => {
    try {
      const query = new URLSearchParams({
        page,
        limit: 5,
      });

      if (searchValue.trim()) {
        query.set("search", searchValue.trim());
      }

      if (statusValue) {
        query.set("status", statusValue);
      }

      const result = await request(`/projects?${query.toString()}`);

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

  // UPDATE FORM

  const updateForm = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  // LOGIN

  const handleLogin = async (event) => {
    event.preventDefault();

    try {
      const result = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem("projectToken", result.token);

      localStorage.setItem("projectUser", JSON.stringify(result.user));

      setToken(result.token);
      setUser(result.user);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  // LOGOUT

  const handleLogout = () => {
    localStorage.removeItem("projectToken");
    localStorage.removeItem("projectUser");

    setToken(null);
    setUser(null);

    setProjects([]);
    setSelectedProject(null);
  };

  // CLEAR FORM

  const clearForm = () => {
    setForm({
      name: "",
      description: "",
      startDate: "",
      endDate: "",
    });

    setEditingId(null);
  };

  // CREATE / UPDATE PROJECT

  const handleSaveProject = async (event) => {
    event.preventDefault();

    try {
      const isEditing = Boolean(editingId);
      const result = await request(
        isEditing ? `/projects/${editingId}` : "/projects",
        {
          method: editingId ? "PUT" : "POST",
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

  // OPEN PROJECT

  const openProject = async (projectId) => {
    try {
      const requests = [
        request(`/projects/${projectId}`),
        request(`/projects/${projectId}/members`),
      ];

      if (user?.role === "manager") {
        requests.push(request(`/projects/${projectId}/available-members`));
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

  // EDIT PROJECT

  const handleEdit = (project) => {
    setEditingId(project._id);

    setForm({
      name: project.name,
      description: project.description || "",

      startDate: project.startDate ? project.startDate.slice(0, 10) : "",

      endDate: project.endDate ? project.endDate.slice(0, 10) : "",
    });
  };

  // DELETE PROJECT

  const handleDelete = async (projectId) => {
    if (!window.confirm("Bạn có chắc muốn xóa Project này?")) {
      return;
    }

    try {
      await request(`/projects/${projectId}`, {
        method: "DELETE",
      });

      if (selectedProject?._id === projectId) {
        setShowDetails(false);
      }

      setMessage("Đã xóa Project");

      await loadProjects(pagination.page, search, statusFilter);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  // CHANGE PROJECT STATUS

  const handleStatusChange = async (status) => {
    try {
      const result = await request(`/projects/${selectedProject._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setSelectedProject(result.data);
      setMessage("Đã cập nhật trạng thái");

      await loadProjects(pagination.page, search, statusFilter);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  // ADD MEMBER

  const handleAddMember = async (event) => {
    event.preventDefault();

    try {
      const result = await request(`/projects/${selectedProject._id}/members`, {
        method: "POST",
        body: JSON.stringify({
          email: memberEmail,
        }),
      });

      setMembers(result.data);

      const availableResult = await request(
        `/projects/${selectedProject._id}/available-members`,
      );

      setAvailableMembers(availableResult.data);

      setMemberEmail("");
      setMessage("Đã thêm thành viên");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  // REMOVE MEMBER

  const handleRemoveMember = async (userId) => {
    try {
      await request(`/projects/${selectedProject._id}/members/${userId}`, {
        method: "DELETE",
      });

      setMembers(members.filter((member) => member.user._id !== userId));

      const availableResult = await request(
        `/projects/${selectedProject._id}/available-members`,
      );

      setAvailableMembers(availableResult.data);

      setMessage("Đã xóa thành viên");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  // ==========================================
  // 6. LOGIN UI
  // ==========================================

  if (!token) {
    return (
      <Container className="py-4" style={{ maxWidth: 480 }}>
        <h1 className="mb-3">Đăng nhập</h1>

        {error && <Alert variant="danger">{error}</Alert>}

        <Form onSubmit={handleLogin}>
          <Form.Group className="mb-3">
            <Form.Label>Email</Form.Label>

            <Form.Control
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Mật khẩu</Form.Label>

            <Form.Control
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </Form.Group>

          <Button type="submit">Đăng nhập</Button>
        </Form>
      </Container>
    );
  }

  // ==========================================
  // 7. PROJECT UI
  // ==========================================

  return (
    <Container className="py-4">
      {/* HEADER */}

      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h1 className="mb-1">Projects</h1>
          <div>
            {user?.name} ({user?.role})
          </div>
        </div>

        <Button variant="outline-secondary" onClick={handleLogout}>
          Đăng xuất
        </Button>
      </div>

      {/* CHUYỂN MODULE */}

      <div className="d-flex gap-2 mb-4">
        <Button as={Link} to="/" variant="primary">
          Project Management
        </Button>

        <Button as={Link} to="/tasks/board" variant="outline-primary">
          Kanban Board
        </Button>
      </div>

      {/* ERROR */}

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {/* MESSAGE */}

      {message && (
        <Alert variant="success" dismissible onClose={() => setMessage("")}>
          {message}
        </Alert>
      )}

      {/* CREATE / EDIT PROJECT */}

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

      {/* SEARCH / FILTER */}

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

      {/* PROJECT TABLE */}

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
              <td colSpan="4" className="text-center">
                Không có Project
              </td>
            </tr>
          )}
        </tbody>
      </Table>

      {/* PAGINATION */}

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

      {/* PROJECT DETAILS MODAL */}

      <Modal show={showDetails} onHide={() => setShowDetails(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{selectedProject?.name}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {selectedProject && (
            <>
              <p>{selectedProject.description || "Không có mô tả"}</p>

              <p>Manager: {selectedProject.manager?.name || "-"}</p>

              {/* CHANGE STATUS */}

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

              {/* MEMBERS */}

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

              {/* ADD MEMBER */}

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
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AuthenticatedLayout />}>
          <Route path="/" element={<ProjectRoute />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route element={<RequireAuth admin />}>
            <Route path="/admin/users" element={<AdminUsersPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
