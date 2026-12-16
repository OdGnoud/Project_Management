import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Container, Form, Table } from 'react-bootstrap';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { apiRequest, useAuth } from './auth';

function AuthLayout({ title, children }) {
  return (
    <Container className="py-4" style={{ maxWidth: 520 }}>
      <h1 className="h3 mb-3">{title}</h1>
      {children}
    </Container>
  );
}

export function RequireAuth({ admin = false }) {
  const { user, loading, authError, retrySession } = useAuth();
  if (loading) {
    return <Container className="py-4">Đang kiểm tra đăng nhập...</Container>;
  }
  if (authError) {
    return (
      <Container className="py-4">
        <Alert variant="danger">{authError}</Alert>
        <Button onClick={retrySession}>Thử lại</Button>
      </Container>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (admin && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

export function LoginPage() {
  const { user, setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    try {
      const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSession(result);
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <AuthLayout title="Đăng nhập">
      {error && <Alert variant="danger">{error}</Alert>}
      {location.state?.message && <Alert variant="info">{location.state.message}</Alert>}
      <Form onSubmit={submit}>
        <Form.Group className="mb-3">
          <Form.Label>Email</Form.Label>
          <Form.Control
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            required
          />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Mật khẩu</Form.Label>
          <Form.Control
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            required
          />
        </Form.Group>
        <Button type="submit">Đăng nhập</Button>
      </Form>
      <p className="mt-3 mb-0">Chưa có tài khoản? <Link to="/register">Đăng ký</Link></p>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { user, setSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    try {
      const result = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSession(result);
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <AuthLayout title="Đăng ký">
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={submit}>
        <Form.Group className="mb-3">
          <Form.Label>Họ tên</Form.Label>
          <Form.Control
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
          />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Email</Form.Label>
          <Form.Control
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            required
          />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Mật khẩu (ít nhất 6 ký tự)</Form.Label>
          <Form.Control
            type="password"
            autoComplete="new-password"
            minLength={6}
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            required
          />
        </Form.Group>
        <Button type="submit">Tạo tài khoản</Button>
      </Form>
      <p className="mt-3 mb-0">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
    </AuthLayout>
  );
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    bio: user.bio || '',
    avatar: user.avatar || '',
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    try {
      await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshUser();
      setMessage('Đã cập nhật hồ sơ');
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <AuthLayout title="Hồ sơ cá nhân">
      {error && <Alert variant="danger">{error}</Alert>}
      {message && <Alert variant="success">{message}</Alert>}
      <Form onSubmit={submit}>
        <Form.Group className="mb-3">
          <Form.Label>Họ tên</Form.Label>
          <Form.Control value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Email</Form.Label>
          <Form.Control type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Số điện thoại</Form.Label>
          <Form.Control value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Ảnh đại diện (URL)</Form.Label>
          <Form.Control value={form.avatar} onChange={(event) => setForm({ ...form, avatar: event.target.value })} />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Giới thiệu</Form.Label>
          <Form.Control as="textarea" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} />
        </Form.Group>
        <Button type="submit">Lưu hồ sơ</Button>
      </Form>
    </AuthLayout>
  );
}

export function ChangePasswordPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    try {
      await apiRequest('/auth/change-password', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      await logout(false);
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <AuthLayout title="Đổi mật khẩu">
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={submit}>
        <Form.Group className="mb-3">
          <Form.Label>Mật khẩu hiện tại</Form.Label>
          <Form.Control
            type="password"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={(event) => setForm({ ...form, currentPassword: event.target.value })}
            required
          />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Mật khẩu mới (ít nhất 6 ký tự)</Form.Label>
          <Form.Control
            type="password"
            autoComplete="new-password"
            minLength={6}
            value={form.newPassword}
            onChange={(event) => setForm({ ...form, newPassword: event.target.value })}
            required
          />
        </Form.Group>
        <Button type="submit">Đổi mật khẩu</Button>
      </Form>
    </AuthLayout>
  );
}

const emptyUserForm = { name: '', email: '', password: '', role: 'member', phone: '', bio: '' };

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyUserForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      const result = await apiRequest('/users');
      setUsers(result.data);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const saveUser = async (event) => {
    event.preventDefault();
    const body = { ...form };
    if (editingId && !body.password) delete body.password;
    try {
      await apiRequest(editingId ? `/users/${editingId}` : '/users', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      setForm(emptyUserForm);
      setEditingId(null);
      setMessage(editingId ? 'Đã cập nhật User' : 'Đã tạo User');
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const editUser = (selectedUser) => {
    setEditingId(selectedUser.id);
    setForm({
      name: selectedUser.name,
      email: selectedUser.email,
      password: '',
      role: selectedUser.role,
      phone: selectedUser.phone || '',
      bio: selectedUser.bio || '',
    });
  };

  const toggleLock = async (selectedUser) => {
    try {
      await apiRequest(`/users/${selectedUser.id}/${selectedUser.isLocked ? 'unlock' : 'lock'}`, {
        method: 'PATCH',
      });
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const deleteUser = async (selectedUser) => {
    if (!window.confirm(`Xóa tài khoản ${selectedUser.email}?`)) return;
    try {
      await apiRequest(`/users/${selectedUser.id}`, { method: 'DELETE' });
      setMessage('Đã xóa User');
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <Container className="py-4">
      <h1 className="h3 mb-3">Quản lý User</h1>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {message && <Alert variant="success" dismissible onClose={() => setMessage('')}>{message}</Alert>}
      <Form onSubmit={saveUser} className="border rounded p-3 mb-4">
        <h2 className="h5">{editingId ? 'Cập nhật User' : 'Tạo User'}</h2>
        <div className="row">
          <Form.Group className="col-md-6 mb-2">
            <Form.Label>Họ tên</Form.Label>
            <Form.Control value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
          </Form.Group>
          <Form.Group className="col-md-6 mb-2">
            <Form.Label>Email</Form.Label>
            <Form.Control type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </Form.Group>
          <Form.Group className="col-md-6 mb-2">
            <Form.Label>{editingId ? 'Mật khẩu mới (để trống để giữ nguyên)' : 'Mật khẩu'}</Form.Label>
            <Form.Control
              type="password"
              minLength={6}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              disabled={editingId === currentUser.id}
              required={!editingId}
            />
          </Form.Group>
          <Form.Group className="col-md-6 mb-2">
            <Form.Label>Phân quyền</Form.Label>
            <Form.Select
              value={form.role}
              disabled={editingId === currentUser.id}
              onChange={(event) => setForm({ ...form, role: event.target.value })}
            >
              <option value="member">Member</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </Form.Select>
          </Form.Group>
          <Form.Group className="col-md-6 mb-2">
            <Form.Label>Số điện thoại</Form.Label>
            <Form.Control value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          </Form.Group>
          <Form.Group className="col-md-6 mb-2">
            <Form.Label>Giới thiệu</Form.Label>
            <Form.Control value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} />
          </Form.Group>
        </div>
        <Button type="submit" className="me-2">{editingId ? 'Lưu thay đổi' : 'Tạo User'}</Button>
        {editingId && <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setForm(emptyUserForm); }}>Hủy</Button>}
      </Form>
      <Table bordered responsive>
        <thead>
          <tr><th>Họ tên</th><th>Email</th><th>Role</th><th>Trạng thái</th><th>Thao tác</th></tr>
        </thead>
        <tbody>
          {users.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{item.email}</td>
              <td>{item.role}</td>
              <td>{item.isLocked ? 'Đã khóa' : 'Hoạt động'}</td>
              <td className="text-nowrap">
                <Button size="sm" variant="outline-primary" className="me-1" onClick={() => editUser(item)}>Sửa</Button>
                <Button size="sm" variant="outline-warning" className="me-1" disabled={item.id === currentUser.id} onClick={() => toggleLock(item)}>
                  {item.isLocked ? 'Mở khóa' : 'Khóa'}
                </Button>
                <Button size="sm" variant="outline-danger" disabled={item.id === currentUser.id} onClick={() => deleteUser(item)}>Xóa</Button>
              </td>
            </tr>
          ))}
          {!users.length && <tr><td colSpan="5" className="text-center">Không có User</td></tr>}
        </tbody>
      </Table>
    </Container>
  );
}

export function AccountNavigation() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
      navigate('/login', {
        replace: true,
        state: { message: `Đã đăng xuất ở trình duyệt nhưng API báo lỗi: ${requestError.message}` },
      });
    }
  };

  return (
    <>
      {error && <Alert variant="danger" className="m-2">{error}</Alert>}
      <div className="container d-flex flex-wrap align-items-center gap-3 py-2 border-bottom">
        <span className="me-auto fw-medium">{user?.name} ({user?.role})</span>
        <Link to="/">Projects</Link>
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/collaboration">Collaboration</Link>
        {(user?.role === 'manager' || user?.role === 'admin') && (
          <Link to="/tasks/board">Kanban Board</Link>
        )}
        <Link to="/profile">Hồ sơ</Link>
        <Link to="/change-password">Đổi mật khẩu</Link>
        {user?.role === 'admin' && <Link to="/admin/users">Quản lý User</Link>}
        <Button size="sm" variant="outline-secondary" onClick={handleLogout}>Đăng xuất</Button>
      </div>
    </>
  );
}
