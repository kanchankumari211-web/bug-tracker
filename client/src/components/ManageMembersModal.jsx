/**
 * Manage Members Modal
 * Allows project owner to invite registered users by email and remove team members.
 */
import React, { useState } from 'react';
import { useProjects } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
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
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { addMember, removeMember } = useProjects();
  const { user: currentUser } = useAuth();

  if (!isOpen || !project) return null;

  const handleClose = () => {
    setFeedback({ type: '', message: '' });
    setInviteEmail('');
    onClose();
  };

  const isOwner = project.owner?._id === currentUser?._id;

  const handleAddMember = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!inviteEmail.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a user email address' });
      return;
    }

    setIsSubmitting(true);
    try {
      await addMember(project._id, inviteEmail.trim());
      setFeedback({
        type: 'success',
        message: `Member with email "${inviteEmail}" added successfully!`,
      });
      setInviteEmail('');
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to add member',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    if (!window.confirm(`Are you sure you want to remove ${memberName} from this project?`)) {
      return;
    }

    try {
      await removeMember(project._id, memberId);
      setFeedback({
        type: 'success',
        message: `${memberName} was removed from the project team.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to remove member',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-xl border border-jira-border w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-jira-border bg-gray-50/50">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
              <Users size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-jira-navy">Project Team Members</h3>
              <p className="text-xs text-jira-subtle">{project.title}</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-jira-subtle hover:text-jira-navy p-1.5 rounded-lg hover:bg-gray-100 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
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
                      <button
                        onClick={() => handleRemoveMember(member._id, member.name)}
                        className="text-jira-subtle hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition"
                        title="Remove member"
                      >
                        <Trash2 size={14} />
                      </button>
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
