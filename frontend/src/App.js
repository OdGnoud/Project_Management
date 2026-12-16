import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router";
import AppLayout from "./components/AppLayout";
import TaskDetailModal from "./components/TaskDetailModal";
import TaskFormModal from "./components/TaskFormModal";
import TaskBoardPage from "./pages/TaskBoardPage";
import TaskListPage from "./pages/TaskListPage";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <TaskRoutes />
    </BrowserRouter>
  );
}

function TaskRoutes() {
  const location = useLocation();
  const backgroundLocation = location.state?.backgroundLocation;

  return (
    <>
      <Routes location={backgroundLocation || location}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/tasks/board" replace />} />
          <Route path="/tasks/board" element={<TaskBoardPage />} />
          <Route path="/tasks" element={<TaskListPage />} />
          <Route path="/tasks/new" element={<TaskFormModal />} />
          <Route path="/tasks/:id" element={<TaskDetailModal />} />
          <Route path="/tasks/:id/edit" element={<TaskFormModal />} />
        </Route>
        <Route path="*" element={<Navigate to="/tasks/board" replace />} />
      </Routes>
      {backgroundLocation && (
        <Routes>
          <Route path="/tasks/new" element={<TaskFormModal />} />
          <Route path="/tasks/:id" element={<TaskDetailModal />} />
          <Route path="/tasks/:id/edit" element={<TaskFormModal />} />
        </Routes>
      )}
    </>
  );
}

export default App;
