/**
 * Ticket Detail & Threaded Comments Modal
 * Displays full ticket metadata & description alongside a chronological,
 * threaded comment discussion where project members can post, reply, and delete.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import PriorityBadge from './PriorityBadge';
import StatusBadge from './StatusBadge';
import EditTicketModal from './EditTicketModal';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import { formatRelativeTime } from '../utils/formatRelativeTime';
import { canUserEditTicket, canUserDeleteTicket } from '../utils/ticketPermissions';
import {
  X,
  Calendar,
  User,
  MessageSquare,
  CornerDownRight,
  Trash2,
  Edit3,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

/**
 * Helper: Build a two-tier threaded view from flat chronological comments
 * Top-level comments (!parentId) contain all descendant replies flattened cleanly
 * inside their thread so narrow mobile screens never over-indent.
 */
function buildThreads(flatComments) {
  const byId = new Map();
  flatComments.forEach((c) => byId.set(c._id, c));

  // Find the top-level ancestor for any reply
  const getRootId = (comment) => {
    let curr = comment;
    const visited = new Set();
    while (curr?.parentId && byId.has(curr.parentId) && !visited.has(curr._id)) {
      visited.add(curr._id);
      curr = byId.get(curr.parentId);
    }
    return curr?._id;
  };

  const topLevel = flatComments.filter((c) => !c.parentId);
  const repliesByRoot = new Map();

  flatComments
    .filter((c) => c.parentId)
    .forEach((reply) => {
      const rootId = getRootId(reply);
      if (!repliesByRoot.has(rootId)) {
        repliesByRoot.set(rootId, []);
      }
      const directParent = byId.get(reply.parentId);
      repliesByRoot.get(rootId).push({
        ...reply,
        replyToName:
          directParent && directParent._id !== rootId
            ? directParent.userId?.name
            : null,
      });
    });

  return topLevel.map((comment) => ({
    ...comment,
    replies: repliesByRoot.get(comment._id) || [],
  }));
}

export default function TicketDetailModal({
  isOpen,
  ticket,
  project,
  onClose,
  onTicketUpdated,
  onTicketDeleted,
}) {
  const { user: currentUser } = useAuth();
  const ticketId = ticket?._id;

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(Boolean(ticketId));
  const [fetchError, setFetchError] = useState('');

  // Edit & Delete ticket modal states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeletingTicket, setIsDeletingTicket] = useState(false);

  // Main comment form
  const [newText, setNewText] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  // Reply state
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [isPostingReply, setIsPostingReply] = useState(false);

  // Delete confirmation & pending state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Toast feedback
  const [toast, setToast] = useState({ type: '', message: '' });
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((type, message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => setToast({ type: '', message: '' }), 4000);
  }, []);

  // Fetch comments for this ticket on mount
  useEffect(() => {
    if (!isOpen || !ticketId) return;
    let ignore = false;

    const loadComments = async () => {
      try {
        const data = await apiClient(`/comments/ticket/${ticketId}`);
        if (!ignore) {
          setComments(data.comments || []);
          setFetchError('');
        }
      } catch (err) {
        if (!ignore) {
          setFetchError(err.message || 'Failed to load comments');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadComments();
    return () => {
      ignore = true;
    };
  }, [isOpen, ticketId]);

  const handleRetryFetch = async () => {
    if (!ticketId) return;
    setLoading(true);
    setFetchError('');
    try {
      const data = await apiClient(`/comments/ticket/${ticketId}`);
      setComments(data.comments || []);
    } catch (err) {
      setFetchError(err.message || 'Failed to load comments');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !ticket) return null;

  const isProjectOwner = project?.owner?._id === currentUser?._id;
  const canEdit = canUserEditTicket(project, ticket, currentUser);
  const canDelete = canUserDeleteTicket(project, ticket, currentUser);
  const threads = buildThreads(comments);

  const handleTicketSaved = (updatedTicket) => {
    showToast('success', 'Ticket updated successfully');
    if (onTicketUpdated) onTicketUpdated(updatedTicket);
  };

  const handleConfirmDeleteTicket = async () => {
    setIsDeletingTicket(true);
    try {
      await apiClient(`/tickets/${ticket._id}`, { method: 'DELETE' });
      setIsDeleteConfirmOpen(false);
      if (onTicketDeleted) onTicketDeleted(ticket._id);
      onClose();
    } catch (err) {
      showToast('error', err.message || 'You do not have permission to delete this ticket.');
      setIsDeleteConfirmOpen(false);
    } finally {
      setIsDeletingTicket(false);
    }
  };

  const canDeleteComment = (comment) => {
    const authorId = comment.userId?._id || comment.userId;
    return authorId === currentUser?._id || isProjectOwner;
  };

  // Post a new top-level comment
  const handlePostComment = async (e) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;

    setIsPosting(true);
    try {
      const data = await apiClient('/comments', {
        method: 'POST',
        body: { ticketId: ticket._id, text: trimmed },
      });

      if (data.comment) {
        setComments((prev) => [...prev, data.comment]);
        setNewText('');
        showToast('success', 'Comment posted');
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to post comment');
    } finally {
      setIsPosting(false);
    }
  };

  // Post a threaded reply
  const handlePostReply = async (e, parentCommentId) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;

    setIsPostingReply(true);
    try {
      const data = await apiClient('/comments', {
        method: 'POST',
        body: {
          ticketId: ticket._id,
          text: trimmed,
          parentId: parentCommentId,
        },
      });

      if (data.comment) {
        setComments((prev) => [...prev, data.comment]);
        setReplyText('');
        setReplyingToId(null);
        showToast('success', 'Reply posted');
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to post reply');
    } finally {
      setIsPostingReply(false);
    }
  };

  // Delete a comment (and any nested replies returned in deletedIds)
  const handleDeleteComment = async (commentId) => {
    setDeletingId(commentId);
    try {
      const data = await apiClient(`/comments/${commentId}`, {
        method: 'DELETE',
      });
      const removedSet = new Set(data.deletedIds || [commentId]);
      setComments((prev) => prev.filter((c) => !removedSet.has(c._id)));
      setConfirmDeleteId(null);
      showToast('success', 'Comment deleted');
    } catch (err) {
      showToast('error', err.message || 'Failed to delete comment');
    } finally {
      setDeletingId(null);
    }
  };

  // Render a single comment card (reused for top-level comments and replies)
  const renderCommentItem = (comment, isReply = false) => {
    const authorName = comment.userId?.name || 'Team Member';
    const initials = authorName.slice(0, 2).toUpperCase();
    const showDelete = canDeleteComment(comment);

    return (
      <div
        key={comment._id}
        className={`rounded-xl border p-3 sm:p-3.5 min-w-0 ${
          isReply ? 'bg-gray-50/80 border-jira-border/80' : 'bg-white border-jira-border shadow-xs'
        }`}
      >
        {/* Comment Header: Avatar, Author, Relative Time & Actions */}
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-full bg-blue-100 text-jira-blue font-bold flex items-center justify-center text-[10px] border border-blue-200 shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-xs font-bold text-jira-navy truncate max-w-[160px] sm:max-w-[220px]">
                  {authorName}
                </span>
                <span
                  className="text-[11px] text-jira-subtle"
                  title={new Date(comment.createdAt).toLocaleString()}
                >
                  {formatRelativeTime(comment.createdAt)}
                </span>
              </div>
              {comment.replyToName && (
                <p className="text-[11px] text-jira-blue font-medium">
                  Replying to {comment.replyToName}
                </p>
              )}
            </div>
          </div>

          {/* Delete button (Author or Project Owner only) */}
          {showDelete && (
            <div className="flex items-center gap-1 shrink-0">
              {confirmDeleteId === comment._id ? (
                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    disabled={deletingId === comment._id}
                    onClick={() => handleDeleteComment(comment._id)}
                    className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold transition disabled:opacity-60"
                  >
                    {deletingId === comment._id ? '...' : 'Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-0.5 rounded bg-gray-200 hover:bg-gray-300 text-jira-navy font-semibold transition"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(comment._id)}
                  className="p-1 text-jira-subtle hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  title="Delete comment"
                  aria-label="Delete comment"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Comment Text */}
        <p className="mt-2 text-xs text-jira-navy leading-relaxed whitespace-pre-wrap break-words">
          {comment.text}
        </p>

        {/* Reply Trigger */}
        <div className="mt-2 flex items-center">
          <button
            type="button"
            onClick={() => {
              if (replyingToId === comment._id) {
                setReplyingToId(null);
                setReplyText('');
              } else {
                setReplyingToId(comment._id);
                setReplyText('');
              }
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-jira-subtle hover:text-jira-blue transition"
          >
            <CornerDownRight size={12} />
            <span>{replyingToId === comment._id ? 'Cancel reply' : 'Reply'}</span>
          </button>
        </div>

        {/* Inline Reply Input Box */}
        {replyingToId === comment._id && (
          <form
            onSubmit={(e) => handlePostReply(e, comment._id)}
            className="mt-2.5 pt-2.5 border-t border-jira-border/60 space-y-2"
          >
            <textarea
              rows={2}
              maxLength={1000}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Write a reply to ${authorName}...`}
              className="w-full px-3 py-2 text-xs bg-white border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue transition"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReplyingToId(null);
                  setReplyText('');
                }}
                className="px-2.5 py-1 text-[11px] font-semibold text-jira-subtle hover:text-jira-navy rounded-lg hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!replyText.trim() || isPostingReply}
                className="inline-flex items-center gap-1 px-3 py-1 bg-jira-blue hover:bg-blue-700 text-white text-[11px] font-semibold rounded-lg transition disabled:opacity-50"
              >
                {isPostingReply ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    <span>Replying...</span>
                  </>
                ) : (
                  <>
                    <Send size={11} />
                    <span>Post Reply</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/45 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-detail-title"
    >
      {/* Floating Toast inside Modal */}
      {toast.message && (
        <div
          role="status"
          className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:max-w-sm z-60 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold border ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-jira-navy text-white border-jira-navy/80'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle size={16} className="text-rose-200 shrink-0" />
          ) : (
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          )}
          <span className="break-words min-w-0">{toast.message}</span>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-2xl border border-jira-border w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden min-w-0">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-jira-border bg-gray-50/70 shrink-0">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={ticket.status} size="sm" />
              <PriorityBadge priority={ticket.priority} size="sm" />
              {project?.title && (
                <span className="text-[11px] font-medium text-jira-subtle truncate max-w-[180px]">
                  {project.title}
                </span>
              )}
            </div>
            <h2
              id="ticket-detail-title"
              className="text-base sm:text-lg font-bold text-jira-navy leading-snug break-words"
            >
              {ticket.title}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {canEdit && (
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                className="p-1.5 text-jira-subtle hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                title="Edit ticket"
                aria-label="Edit ticket"
              >
                <Edit3 size={16} />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(true)}
                className="p-1.5 text-jira-subtle hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                title="Delete ticket"
                aria-label="Delete ticket"
              >
                <Trash2 size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-jira-subtle hover:text-jira-navy p-1.5 rounded-lg hover:bg-gray-200/70 transition"
              aria-label="Close ticket details"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Content: Ticket Details + Comments */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 min-w-0">
          {/* Ticket Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-gray-50 border border-jira-border/80 text-xs">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-jira-subtle mb-1">
                Assignee
              </span>
              {ticket.assignee ? (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-jira-blue font-bold flex items-center justify-center text-[10px] border border-blue-200 shrink-0">
                    {ticket.assignee.name?.slice(0, 2).toUpperCase() || 'U'}
                  </div>
                  <span className="font-semibold text-jira-navy truncate">
                    {ticket.assignee.name}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-jira-subtle">
                  <User size={13} />
                  <span>Unassigned</span>
                </div>
              )}
            </div>

            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-jira-subtle mb-1">
                Reporter
              </span>
              <span className="font-semibold text-jira-navy truncate block">
                {ticket.createdBy?.name || 'Team member'}
              </span>
            </div>

            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-jira-subtle mb-1">
                Created
              </span>
              <span className="flex items-center gap-1 font-medium text-jira-navy">
                <Calendar size={12} className="text-jira-subtle shrink-0" />
                <span>
                  {new Date(ticket.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-jira-subtle">
              Description
            </h3>
            <div className="text-xs sm:text-sm text-jira-navy leading-relaxed whitespace-pre-wrap break-words bg-white p-3.5 rounded-xl border border-jira-border/70">
              {ticket.description || (
                <span className="text-jira-subtle italic">No description provided.</span>
              )}
            </div>
          </div>

          {/* Threaded Comments Section */}
          <div className="space-y-4 pt-2 border-t border-jira-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare size={16} className="text-jira-blue" />
                <h3 className="text-xs sm:text-sm font-bold text-jira-navy">
                  Comments ({comments.length})
                </h3>
              </div>
            </div>

            {/* New Comment Input Box */}
            <form onSubmit={handlePostComment} className="space-y-2">
              <textarea
                rows={3}
                maxLength={1000}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Add a comment to collaborate with your team..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-gray-50 border border-jira-border rounded-xl focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-jira-subtle">
                  {newText.length}/1000 characters
                </span>
                <button
                  type="submit"
                  disabled={!newText.trim() || isPosting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
                >
                  {isPosting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Posting...</span>
                    </>
                  ) : (
                    <>
                      <Send size={13} />
                      <span>Post Comment</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Comments Error */}
            {fetchError && (
              <div className="flex items-center justify-between p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle size={15} className="shrink-0" />
                  <span className="truncate">{fetchError}</span>
                </div>
                <button
                  type="button"
                  onClick={handleRetryFetch}
                  className="font-semibold underline shrink-0 ml-2"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Comments Thread List */}
            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="animate-pulse p-3.5 rounded-xl border border-jira-border bg-gray-50 space-y-2"
                  >
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                    <div className="h-3 bg-gray-200 rounded w-3/4" />
                  </div>
                ))}
              </div>
            ) : threads.length === 0 ? (
              <div className="text-center py-6 px-4 rounded-xl bg-gray-50 border border-dashed border-jira-border">
                <MessageSquare size={24} className="mx-auto text-jira-subtle opacity-40 mb-1.5" />
                <p className="text-xs font-semibold text-jira-navy">No comments yet</p>
                <p className="text-[11px] text-jira-subtle mt-0.5">
                  Start the conversation by posting the first comment above.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {threads.map((thread) => (
                  <div key={thread._id} className="space-y-2">
                    {renderCommentItem(thread, false)}

                    {/* Indented Threaded Replies */}
                    {thread.replies.length > 0 && (
                      <div className="ml-4 sm:ml-7 pl-3 border-l-2 border-jira-border/80 space-y-2">
                        {thread.replies.map((reply) => renderCommentItem(reply, true))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-jira-border bg-gray-50/70 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-jira-navy text-xs font-semibold rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>

      {/* Nested Edit Ticket Modal */}
      <EditTicketModal
        key={`detail-edit-${ticket._id}-${ticket.updatedAt || ''}`}
        isOpen={isEditOpen}
        ticket={ticket}
        project={project}
        onClose={() => setIsEditOpen(false)}
        onTicketUpdated={handleTicketSaved}
      />

      {/* Nested Delete Confirmation Popup */}
      <ConfirmDeleteModal
        isOpen={isDeleteConfirmOpen}
        ticket={ticket}
        isDeleting={isDeletingTicket}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleConfirmDeleteTicket}
      />
    </div>
  );
}
