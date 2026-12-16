export const STATUSES = [
  { value: 'todo', label: 'Cần làm' },
  { value: 'in_progress', label: 'Đang làm' },
  { value: 'review', label: 'Đang xem xét' },
  { value: 'done', label: 'Hoàn thành' },
];

export const PRIORITIES = [
  { value: 'low', label: 'Thấp' },
  { value: 'medium', label: 'Trung bình' },
  { value: 'high', label: 'Cao' },
  { value: 'urgent', label: 'Khẩn cấp' },
];

export const getErrorMessage = (error) =>
  error.response?.data?.message || 'Không thể kết nối máy chủ. Vui lòng thử lại.';

export const getName = (person) =>
  typeof person === 'object' && person ? person.name : '';

export const formatDate = (date) => {
  if (!date) return 'Chưa đặt hạn';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};
