import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('axios', () => ({
  create: () => ({
    get: () => Promise.resolve({ data: { projects: [] } }),
  }),
}));

test('redirects the root URL to the task board', async () => {
  window.history.pushState({}, '', '/');
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'Task Board' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Danh sách/ })).toHaveAttribute('href', '/tasks');
});
