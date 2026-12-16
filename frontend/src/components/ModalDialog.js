import { useEffect } from 'react';
import { X } from 'lucide-react';

function ModalDialog({ title, subtitle, onClose, children, className = '' }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return (
    <div className="task-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className={`task-modal ${className}`} role="dialog" aria-modal="true" aria-labelledby="task-dialog-title">
        <header className="modal-header task-modal-header">
          <div>
            <div className="modal-kicker">QUẢN LÝ CÔNG VIỆC</div>
            <h2 id="task-dialog-title">{title}</h2>
            {subtitle && <p className="modal-subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Đóng hộp thoại"><X size={18} /></button>
        </header>
        {children}
      </section>
    </div>
  );
}

export default ModalDialog;
