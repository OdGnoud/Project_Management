import { Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router';

function PageHeader({ title, subtitle, actionLabel = 'Tạo công việc' }) {
  const location = useLocation();

  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">TỔNG QUAN DỰ ÁN</div>
        <h1>{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      <Link className="primary-button" to="/tasks/new" state={{
        backgroundLocation: location,
        initialProject: new URLSearchParams(location.search).get('project') || '',
      }}><Plus size={18} />{actionLabel}</Link>
    </div>
  );
}

export default PageHeader;
