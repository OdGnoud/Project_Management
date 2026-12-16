import { ChevronRight, Check, Users } from "lucide-react";
import { Link, Outlet, useSearchParams } from "react-router";
import { useEffect, useState } from "react";
import { getTaskOptions } from "../api/tasks";
import { getErrorMessage } from "../constants/tasks";

function AppLayout() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectError, setProjectError] = useState("");
  const selectedProjectId = searchParams.get("project") || "";

  useEffect(() => {
    getTaskOptions()
      .then(({ projects: projectList }) => setProjects(projectList))
      .catch((requestError) => setProjectError(getErrorMessage(requestError)))
      .finally(() => setProjectsLoading(false));
  }, []);

  useEffect(() => {
    if (projectsLoading || !projects.length) return;
    if (!projects.some((project) => project._id === selectedProjectId)) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("project", projects[0]._id);
      setSearchParams(nextParams, { replace: true });
    }
  }, [projects, projectsLoading, searchParams, selectedProjectId, setSearchParams]);

  const selectProject = (projectId) => {
    const nextParams = new URLSearchParams(searchParams);
    if (projectId) nextParams.set("project", projectId);
    else nextParams.delete("project");
    setSearchParams(nextParams);
  };
  const selectedProject = projects.find(
    (project) => project._id === selectedProjectId,
  );

  return (
    <div className="app-shell d-flex min-vh-100">
      <aside className="sidebar d-flex flex-column bg-white border-end">
        <Link
          className="brand"
          to="/tasks/board"
          aria-label="TaskFlow trang chủ"
        >
          <span className="brand-mark">
            <Check size={19} strokeWidth={3} />
          </span>
          <span>taskflow</span>
        </Link>
        <div className="sidebar-label">DỰ ÁN</div>
        <label className="project-picker">
          <span>Chọn dự án</span>
          <select className="form-select"
            aria-label="Chọn dự án"
            disabled={projectsLoading || !projects.length}
            value={selectedProjectId}
            onChange={(event) => selectProject(event.target.value)}
          >
            {!projects.length && <option value="">Chưa có dự án</option>}
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>
        </label>
        {projectError && <p className="sidebar-empty" role="alert">{projectError}</p>}

        <div className="sidebar-bottom">
          <div className="sidebar-help-icon">
            <Users size={17} />
          </div>
          <div>
            <strong>Quản lý công việc</strong>
            <span>Đơn giản, rõ ràng, hiệu quả.</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar d-flex align-items-center justify-content-between bg-white border-bottom">
          <div className="breadcrumb">
            <span>{selectedProject?.name || "Dự án"}</span>
            <ChevronRight size={15} />
            <strong>Công việc</strong>
          </div>
          <div className="topbar-right">
            <span className="online-indicator" />
            <span className="topbar-caption">Không gian làm việc</span>
            <span className="user-avatar">TF</span>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;
