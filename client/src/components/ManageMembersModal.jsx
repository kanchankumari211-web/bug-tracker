/**
 * Manage Members Modal
 * Allows project owner to invite registered users by email and remove team members.
 */
import React, { useState } from 'react';
import { useProjects } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { 
  X, 
  Users, 
  UserPlus, 
  Trash2, 
  Shield, 
  Mail, 
  AlertCircle, 
  CheckCircle2, 
  Loader2 
} from 'lucide-react';

export default function ManageMembersModal({ isOpen, project, onClose }) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { addMember, removeMember } = useProjects();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  if (!isOpen || !project) return null;

  const handleClose = () => {
    setFeedback({ type: '', message: '' });
    setInviteEmail('');
    setConfirmRemoveId(null);
    onClose();
  };

  const isOwner = project.owner?._id === currentUser?._id;

  const handleAddMember = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!inviteEmail.trim()) {
      const msg = 'Please enter a user email address';
      setFeedback({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const targetEmail = inviteEmail.trim();
      await addMember(project._id, targetEmail);
      const successMsg = `Member with email "${targetEmail}" added successfully!`;
      setFeedback({
        type: 'success',
        message: successMsg,
      });
      showToast(successMsg, 'success');
      setInviteEmail('');
    } catch (err) {
      const msg = err.message || 'Failed to add member';
      setFeedback({
        type: 'error',
        message: msg,
      });
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    setRemovingId(memberId);
    try {
      await removeMember(project._id, memberId);
      const successMsg = `${memberName} was removed from the project team.`;
      setFeedback({
        type: 'success',
        message: successMsg,
      });
      showToast(successMsg, 'success');
      setConfirmRemoveId(null);
    } catch (err) {
      const msg = err.message || 'Failed to remove member';
      setFeedback({
        type: 'error',
        message: msg,
      });
      showToast(msg, 'error');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-members-title"
    >
      <div className="bg-white rounded-xl shadow-xl border border-jira-border w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-jira-border bg-gray-50/50">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg shrink-0">
              <Users size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="manage-members-title" className="text-base font-bold text-jira-navy truncate">
                Project Team Members
              </h3>
              <p className="text-xs text-jira-subtle truncate">{project.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close team members modal"
            className="text-jira-subtle hover:text-jira-navy p-1.5 rounded-lg hover:bg-gray-100 transition shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          {/* Feedback message */}
          {feedback.message && (
            <div
              className={`flex items-start space-x-2.5 p-3 rounded-lg text-xs ${
                feedback.type === 'error'
                  ? 'bg-rose-50 border border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Invite Input (Owner only) */}
          {isOwner ? (
            <form onSubmit={handleAddMember} className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-jira-subtle">
                Invite Team Member by Email
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 min-w-0">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-jira-subtle">
                    <Mail size={15} />
                  </span>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    className="w-full pl-9 pr-3.5 py-2 text-xs bg-gray-50 border border-jira-border rounded-lg focus:outline-none focus:ring-2 focus:ring-jira-blue focus:bg-white transition"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-3.5 py-2 bg-jira-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center space-x-1.5 disabled:opacity-60 shrink-0"
                >
                  {isSubmitting ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <>
                      <UserPlus size={14} />
                      <span>Invite</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-jira-subtle">
                User must be already registered with this email address.
              </p>
            </form>
          ) : (
            <div className="p-3 bg-gray-50 rounded-lg border border-jira-border text-xs text-jira-subtle">
              Only the project owner ({project.owner?.name}) can invite or remove team members.
            </div>
          )}

          {/* Members List */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-jira-subtle mb-2.5">
              Current Members ({project.teamMembers?.length || 0})
            </h4>

            <div className="divide-y divide-jira-border/60 border border-jira-border rounded-lg overflow-hidden">
              {project.teamMembers?.map((member) => {
                const isProjectOwner = member._id === project.owner?._id;
                return (
                  <div
                    key={member._id}
                    className="flex items-center justify-between gap-2 p-3 bg-white hover:bg-gray-50 transition min-w-0"
                  >
                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-jira-blue font-bold flex items-center justify-center text-xs border border-blue-200 shrink-0">
                        {member.name ? member.name.slice(0, 2).toUpperCase() : 'U'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-2 min-w-0">
                          <p className="text-xs font-semibold text-jira-navy truncate">{member.name}</p>
                          {isProjectOwner && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                              <Shield size={10} className="mr-0.5" />
                              Owner
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-jira-subtle truncate">{member.email}</p>
                      </div>
                    </div>

                    {/* Remove Action (Owner only, cannot remove self) */}
                    {isOwner && !isProjectOwner && (
                      <div className="shrink-0">
                        {confirmRemoveId === member._id ? (
                          <div className="flex items-center gap-1 text-[11px]">
                            <button
                              type="button"
                              disabled={removingId === member._id}
                              onClick={() => handleRemoveMember(member._id, member.name)}
                              className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold transition disabled:opacity-60"
                            >
                              {removingId === member._id ? '...' : 'Remove'}
                            </button>
                            <button
                              type="button"
                              disabled={removingId === member._id}
                              onClick={() => setConfirmRemoveId(null)}
                              className="px-2 py-1 rounded bg-gray-200 hover:bg-gray-300 text-jira-navy font-semibold transition"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(member._id)}
                            className="text-jira-subtle hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition"
                            title="Remove member"
                            aria-label={`Remove ${member.name} from project`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end p-4 border-t border-jira-border bg-gray-50/50">
          <button
            onClick={handleClose}
            className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-jira-navy text-xs font-semibold rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
