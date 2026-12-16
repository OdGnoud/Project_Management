import { useCallback, useEffect, useState } from 'react';
import { CircleAlert, LayoutGrid, List, LoaderCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { getTasks } from '../api/tasks';
import PageHeader from '../components/PageHeader';
import TaskFilters from '../components/TaskFilters';
import { formatDate, getErrorMessage, getName, PRIORITIES, STATUSES } from '../constants/tasks';

const initialFilters = { search: '', status: '', priority: '', deadlineFrom: '', deadlineTo: '', sortBy: 'createdAt', sortOrder: 'desc' };

function TaskListPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    project: searchParams.get('project') || '',
  }));
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    if (!filters.project) {
      setTasks([]);
      setPagination({ total: 0, totalPages: 1 });
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await getTasks({ ...filters, page, limit: 10 });
      setTasks(response.data);
      setPagination(response.pagination);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    if (!location.state?.backgroundLocation) loadTasks();
  }, [loadTasks, location.key, location.state?.backgroundLocation]);

  useEffect(() => {
    const project = searchParams.get('project') || '';
    setFilters((current) => current.project === project ? current : { ...current, project });
    setPage(1);
  }, [searchParams]);

  const changeFilter = (key, value) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
    if (key === 'project') {
      const nextParams = new URLSearchParams(searchParams);
      if (value) nextParams.set('project', value);
      else nextParams.delete('project');
      setSearchParams(nextParams);
    }
  };

  return (
    <section className="page-content">
      <PageHeader title="Task List" subtitle="Tìm kiếm, lọc và sắp xếp công việc trong dự án đang chọn." />
      <section className="tasks-panel card shadow-sm">
        <div className="panel-heading">
          <div><h2>Danh sách công việc</h2><p>{pagination.total} công việc trong dự án này</p></div>
          <div className="view-switch">
            <Link to={`/tasks/board${location.search}`}><LayoutGrid size={16} />Bảng</Link>
            <Link className="active" to={`/tasks${location.search}`}><List size={16} />Danh sách</Link>
          </div>
        </div>
        <TaskFilters filters={filters} onChange={changeFilter} />
        {error && <div className="error-banner alert alert-danger" role="alert"><CircleAlert size={17} /><span>{error}</span><button onClick={() => setError('')} aria-label="Đóng thông báo">×</button></div>}
        {loading ? <div className="loading-state"><LoaderCircle className="spin" size={24} />Đang tải công việc...</div> : (
          <div className="table-wrap table-responsive">
            <table className="task-table table table-hover align-middle mb-0">
              <thead><tr><th>TÊN CÔNG VIỆC</th><th>TRẠNG THÁI</th><th>ƯU TIÊN</th><th>NGƯỜI PHỤ TRÁCH</th><th>DEADLINE</th></tr></thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task._id}>
                    <td><Link className="table-task-title" to={`/tasks/${task._id}`} state={{ backgroundLocation: location }}>{task.title}</Link><small>{task.project?.name || 'Chưa phân dự án'}</small></td>
                    <td><span className={`status-badge badge ${task.status}`}>{STATUSES.find((item) => item.value === task.status)?.label}</span></td>
                    <td><span className={`priority-badge badge ${task.priority}`}>{PRIORITIES.find((item) => item.value === task.priority)?.label}</span></td>
                    <td><span className="table-assignee">{getName(task.assignee) || 'Chưa giao'}</span></td>
                    <td className="table-deadline">{formatDate(task.deadline)}</td>
                  </tr>
                ))}
                {!tasks.length && <tr><td className="empty-table" colSpan="5">Không tìm thấy công việc phù hợp.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="pagination">
          <span>Hiển thị {tasks.length ? (page - 1) * 10 + 1 : 0}–{Math.min(page * 10, pagination.total)} trong {pagination.total}</span>
          <div><button disabled={page <= 1} aria-label="Trang trước" onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={17} /></button>
            <span>Trang {page} / {Math.max(pagination.totalPages, 1)}</span>
            <button disabled={page >= pagination.totalPages} aria-label="Trang sau" onClick={() => setPage((current) => current + 1)}><ChevronRight size={17} /></button>
          </div>
        </div>
      </section>
    </section>
  );
}

export default TaskListPage;
