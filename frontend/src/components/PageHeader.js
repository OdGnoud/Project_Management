import { Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router';

function PageHeader({ title, subtitle, actionLabel = 'Tạo công việc', showAction = true }) {
  const location = useLocation();

  return (
    <div className="page-heading d-flex align-items-center justify-content-between">
      <div>
        <div className="eyebrow">TỔNG QUAN DỰ ÁN</div>
        <h1>{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {showAction && (
        <Link className="primary-button btn btn-primary" to="/tasks/new" state={{
          backgroundLocation: location,
          initialProject: new URLSearchParams(location.search).get('project') || '',
        }}><Plus size={18} />{actionLabel}</Link>
      )}
    </div>
  );
}

export default PageHeader;
