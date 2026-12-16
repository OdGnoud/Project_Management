import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  ListGroup,
  Nav,
  Row,
} from "react-bootstrap";
import { apiRequest, useAuth } from "../auth";

function TaskCollaborationPanel({ taskId, refreshTrigger = 0, compact = false }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [commentContent, setCommentContent] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingContent, setEditingContent] = useState("");
  const [activeTab, setActiveTab] = useState("comments");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    if (!taskId) {
      setComments([]);
      setActivities([]);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const encodedId = encodeURIComponent(taskId);
      const [commentsRes, activitiesRes] = await Promise.all([
        apiRequest(`/comments/task/${encodedId}`),
        apiRequest(`/activities/task/${encodedId}`),
      ]);
      setComments(commentsRes.data || []);
      setActivities(activitiesRes.data || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    setEditingCommentId(null);
    setEditingContent("");
    setMessage("");
    loadData();
  }, [loadData, refreshTrigger]);

  const handleAddComment = async (event) => {
    event.preventDefault();
    if (!taskId || !commentContent.trim()) {
      setError("Vui lòng nhập nội dung bình luận");
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      await apiRequest("/comments", {
        method: "POST",
        body: JSON.stringify({
          taskId,
          author: user?.id,
          content: commentContent.trim(),
        }),
      });
      setCommentContent("");
      setMessage("Đã thêm bình luận");
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (commentId) => {
    if (!editingContent.trim()) {
      setError("Nội dung bình luận không được để trống");
      return;
    }

    setError("");
    try {
      await apiRequest(`/comments/${commentId}`, {
        method: "PUT",
        body: JSON.stringify({
          content: editingContent.trim(),
          userId: user?.id,
        }),
      });
      setEditingCommentId(null);
      setEditingContent("");
      setMessage("Đã cập nhật bình luận");
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Xóa bình luận này?")) return;
    setError("");
    try {
      await apiRequest(`/comments/${commentId}`, {
        method: "DELETE",
        body: JSON.stringify({
          userId: user?.id,
          role: user?.role,
        }),
      });
      setMessage("Đã xóa bình luận");
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  if (!taskId) {
    return (
      <Card className="border-0 shadow-sm">
        <Card.Body className="text-muted text-center py-5">
          Chọn một Task để xem bình luận và lịch sử hoạt động.
        </Card.Body>
      </Card>
    );
  }

  const commentsSection = (
    <>
      <Form onSubmit={handleAddComment} className="mb-3">
        <Form.Control
          as="textarea"
          rows={compact ? 2 : 3}
          className="mb-2"
          placeholder="Viết bình luận cho công việc này..."
          value={commentContent}
          onChange={(event) => setCommentContent(event.target.value)}
        />
        <Button type="submit" size={compact ? "sm" : undefined} disabled={submitting}>
          {submitting ? "Đang gửi..." : "Gửi bình luận"}
        </Button>
      </Form>

      {loading && !comments.length ? (
        <p className="text-muted small mb-0">Đang tải bình luận...</p>
      ) : !comments.length ? (
        <p className="text-muted small mb-0">Chưa có bình luận nào.</p>
      ) : (
        <ListGroup variant="flush">
          {comments.map((comment) => {
            const isDeleted = Boolean(comment.isDeleted);
            const isAuthor =
              comment.author?._id === user?.id || comment.author === user?.id;
            const canDelete =
              isAuthor || user?.role === "admin" || user?.role === "manager";
            const isEditing = !isDeleted && editingCommentId === comment._id;

            return (
              <ListGroup.Item key={comment._id} className="px-0">
                <div className="small text-muted mb-1">
                  <strong>{comment.author?.name || "User"}</strong>
                  {" • "}
                  {new Date(comment.createdAt).toLocaleString("vi-VN")}
                  {!isDeleted && comment.isEdited && (
                    <Badge bg="light" text="dark" className="ms-2">
                      đã sửa
                    </Badge>
                  )}
                </div>

                {isDeleted ? (
                  <div className="text-muted fst-italic">
                    Bình luận này đã bị xóa
                  </div>
                ) : isEditing ? (
                  <div className="mt-2">
                    <Form.Control
                      as="textarea"
                      rows={2}
                      className="mb-2"
                      value={editingContent}
                      onChange={(event) => setEditingContent(event.target.value)}
                    />
                    <div className="d-flex gap-2">
                      <Button size="sm" onClick={() => handleSaveEdit(comment._id)}>
                        Lưu
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditingContent("");
                        }}
                      >
                        Hủy
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>{comment.content}</div>
                )}

                {!isDeleted && !isEditing && (isAuthor || canDelete) && (
                  <div className="d-flex gap-2 mt-2">
                    {isAuthor && (
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={() => {
                          setEditingCommentId(comment._id);
                          setEditingContent(comment.content);
                        }}
                      >
                        Sửa
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => handleDeleteComment(comment._id)}
                      >
                        Xóa
                      </Button>
                    )}
                  </div>
                )}
              </ListGroup.Item>
            );
          })}
        </ListGroup>
      )}
    </>
  );

  const activitiesSection = loading && !activities.length ? (
    <p className="text-muted small mb-0">Đang tải hoạt động...</p>
  ) : !activities.length ? (
    <p className="text-muted small mb-0">Chưa có hoạt động nào.</p>
  ) : (
    <ListGroup variant="flush">
      {activities.map((activity) => (
        <ListGroup.Item key={activity._id} className="px-0">
          <div className="small text-muted mb-1">
            <strong>{activity.user?.name || "System"}</strong>
            {" • "}
            {new Date(activity.createdAt).toLocaleString("vi-VN")}
          </div>
          <div>{activity.description}</div>
        </ListGroup.Item>
      ))}
    </ListGroup>
  );

  return (
    <div className={compact ? "mt-4 pt-3 border-top" : ""}>
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {message && (
        <Alert variant="success" dismissible onClose={() => setMessage("")}>
          {message}
        </Alert>
      )}

      {compact ? (
        <>
          <Nav variant="tabs" activeKey={activeTab} onSelect={(key) => setActiveTab(key || "comments")} className="mb-3">
            <Nav.Item>
              <Nav.Link eventKey="comments">
                Bình luận ({comments.length})
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="activities">
                Lịch sử hoạt động ({activities.length})
              </Nav.Link>
            </Nav.Item>
          </Nav>
          {activeTab === "comments" ? commentsSection : activitiesSection}
        </>
      ) : (
        <Row className="g-4">
          <Col lg={6}>
            <Card className="h-100 shadow-sm border-0">
              <Card.Body>
                <Card.Title className="h5 mb-3">
                  Bình luận ({comments.length})
                </Card.Title>
                {commentsSection}
              </Card.Body>
            </Card>
          </Col>
          <Col lg={6}>
            <Card className="h-100 shadow-sm border-0">
              <Card.Body>
                <Card.Title className="h5 mb-3">
                  Activity Timeline ({activities.length})
                </Card.Title>
                {activitiesSection}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
}

export default TaskCollaborationPanel;
