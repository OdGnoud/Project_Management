import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { getTasks } from './api/tasks';

jest.mock('./api/tasks', () => ({
  getTaskOptions: () => Promise.resolve({
    projects: [
      { _id: 'project-1', name: 'Dự án mẫu', members: [] },
      { _id: 'project-2', name: 'Dự án khác', members: [] },
    ],
    users: [{ _id: 'user-1', name: 'Người dùng mẫu' }],
  }),
  getTasks: jest.fn(),
}));

beforeEach(() => {
  getTasks.mockImplementation(({ page }) => Promise.resolve({
    data: page === 1
      ? Array.from({ length: 50 }, (_, index) => ({
        _id: `task-${index}`,
        title: `Công việc ${index}`,
        status: 'todo',
        priority: 'medium',
      }))
      : [{ _id: 'task-50', title: 'Công việc 50', status: 'todo', priority: 'medium' }],
    pagination: { total: 51, totalPages: 2 },
  }));
});

test('loads every page of tasks on the board', async () => {
  render(<App />);

  await screen.findByRole('heading', { name: 'Bảng Kanban' });
  await waitFor(() => expect(getTasks).toHaveBeenCalledWith(
    expect.objectContaining({ page: 2, limit: 50 }),
  ));
});

test('creates a task with the status of the selected board column', async () => {
  render(<App />);

  fireEvent.click(await screen.findByRole('link', { name: 'Tạo task Đang làm' }));

  expect(await screen.findByRole('heading', { name: 'Tạo công việc' })).toBeInTheDocument();
  expect(screen.getByLabelText('Trạng thái')).toHaveValue('in_progress');
});

test('selects a project in the sidebar and keeps it between views', async () => {
  render(<App />);

  fireEvent.change(await screen.findByLabelText('Chọn dự án'), {
    target: { value: 'project-2' },
  });

  await waitFor(() => expect(getTasks).toHaveBeenCalledWith(
    expect.objectContaining({ project: 'project-2' }),
  ));

  fireEvent.click(screen.getByRole('link', { name: /Danh sách/ }));

  await screen.findByRole('heading', { name: 'Danh sách công việc' });
  await waitFor(() => expect(getTasks).toHaveBeenCalledWith(
    expect.objectContaining({ project: 'project-2' }),
  ));
  expect(screen.getByLabelText('Chọn dự án')).toHaveValue('project-2');
});