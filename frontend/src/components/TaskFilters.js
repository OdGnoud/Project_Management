import { ArrowDownWideNarrow, ChevronDown, Filter, Search, SlidersHorizontal } from 'lucide-react';
import { PRIORITIES, STATUSES } from '../constants/tasks';

function TaskFilters({ filters, onChange, includeSort = true }) {
  return (
    <div className="filters-bar">
      <label className="search-box input-group">
        <Search size={17} />
        <input className="form-control" type="search" maxLength="100" placeholder="Tìm công việc..." value={filters.search} onChange={(event) => onChange('search', event.target.value)} />
      </label>
      <div className="filter-control">
        <Filter size={15} />
        <select className="form-select" aria-label="Lọc trạng thái" value={filters.status} onChange={(event) => onChange('status', event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
        </select><ChevronDown size={14} />
      </div>
      <div className="filter-control">
        <SlidersHorizontal size={15} />
        <select className="form-select" aria-label="Lọc độ ưu tiên" value={filters.priority} onChange={(event) => onChange('priority', event.target.value)}>
          <option value="">Mọi độ ưu tiên</option>
          {PRIORITIES.map((priority) => <option key={priority.value} value={priority.value}>{priority.label}</option>)}
        </select><ChevronDown size={14} />
      </div>
      <label className="date-filter" title="Deadline từ ngày">
        <input className="form-control" aria-label="Deadline từ ngày" type="date" value={filters.deadlineFrom} onChange={(event) => onChange('deadlineFrom', event.target.value)} />
      </label>
      <label className="date-filter" title="Deadline đến ngày">
        <span className="date-to">đến</span>
        <input className="form-control" aria-label="Deadline đến ngày" type="date" value={filters.deadlineTo} onChange={(event) => onChange('deadlineTo', event.target.value)} />
      </label>
      {includeSort && (
        <div className="filter-control sort-control">
          <ArrowDownWideNarrow size={15} />
          <select className="form-select" aria-label="Sắp xếp" value={`${filters.sortBy}:${filters.sortOrder}`} onChange={(event) => {
            const [sortBy, sortOrder] = event.target.value.split(':');
            onChange('sortBy', sortBy);
            onChange('sortOrder', sortOrder);
          }}>
            <option value="createdAt:desc">Mới nhất</option><option value="createdAt:asc">Cũ nhất</option>
            <option value="title:asc">Tên A-Z</option><option value="deadline:asc">Deadline gần nhất</option>
            <option value="priority:desc">Ưu tiên cao</option>
          </select><ChevronDown size={14} />
        </div>
      )}
    </div>
  );
}

export default TaskFilters;
