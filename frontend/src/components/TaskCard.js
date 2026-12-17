import { ArrowUpDown, CalendarDays, Users } from 'lucide-react';
import { formatDate, getName, PRIORITIES } from '../constants/tasks';
import { Link, useLocation } from 'react-router';

function TaskCard({ task, onDragStart, draggable = true }) {
  const location = useLocation();

  return (
    <article className="task-card card shadow-sm" draggable={draggable} onDragStart={(event) => onDragStart(event, task._id)}>
      <div className="task-card-top">
        <span className={`priority-badge badge ${task.priority}`}>{PRIORITIES.find((item) => item.value === task.priority)?.label || task.priority}</span>
        <Link className="icon-button card-menu" to={`/tasks/${task._id}`} state={{ backgroundLocation: location }} aria-label={`Xem ${task.title}`}><ArrowUpDown size={15} /></Link>
      </div>
      <Link className="task-card-link" to={`/tasks/${task._id}`} state={{ backgroundLocation: location }}><h4>{task.title}</h4></Link>
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="task-card-footer">
        <span className={`deadline ${task.deadline && new Date(task.deadline) < new Date() && task.status !== 'done' ? 'overdue' : ''}`}>
          <CalendarDays size={14} />{formatDate(task.deadline)}
        </span>
        <span className="assignee-avatar" title={getName(task.assignee) || 'Chưa giao'}>
          {getName(task.assignee) ? getName(task.assignee).slice(0, 1).toUpperCase() : <Users size={13} />}
        </span>
      </div>
    </article>
  );
}

export default TaskCard;
