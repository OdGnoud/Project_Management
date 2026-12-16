import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { createTask, getTask, updateTask } from '../api/tasks';
import { getErrorMessage } from '../constants/tasks';
import ModalDialog from './ModalDialog';
import TaskForm from './TaskForm';

function TaskFormModal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backgroundLocation = location.state?.backgroundLocation;
  const [task, setTask] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setTask(null);
    setError('');
    getTask(id).then(setTask).catch((requestError) => setError(getErrorMessage(requestError)));
  }, [id]);

  const close = () => navigate(id
    ? `/tasks/${id}`
    : backgroundLocation
      ? `${backgroundLocation.pathname}${backgroundLocation.search}${backgroundLocation.hash}`
      : '/tasks', {
    state: id && backgroundLocation ? { backgroundLocation } : undefined,
  });

  const save = async (values) => {
    const savedTask = id ? await updateTask(id, values) : await createTask(values);
    const taskId = id || savedTask._id;
    navigate(`/tasks/${taskId}`, {
      replace: true,
      state: backgroundLocation ? { backgroundLocation } : undefined,
    });
  };

  if (error) return <ModalDialog title="Không thể tải công việc" onClose={close}><div className="modal-content"><div className="error-banner" role="alert">{error}</div></div></ModalDialog>;
  if (id && !task) return <ModalDialog title="Đang tải công việc" onClose={close}><div className="loading-state"><LoaderCircle className="spin" size={24} />Đang tải công việc...</div></ModalDialog>;
  const initialProject = location.state?.initialProject
    || new URLSearchParams(backgroundLocation?.search || location.search).get('project')
    || '';
  return <TaskForm task={task} initialStatus={location.state?.initialStatus} initialProject={initialProject} onCancel={close} onSubmit={save} />;
}

export default TaskFormModal;
