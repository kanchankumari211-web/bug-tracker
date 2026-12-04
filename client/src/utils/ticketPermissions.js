/**
 * Client-side Ticket Permission Helpers
 * Mirrors backend role-based permission rules for UI visibility.
 * Note: The backend always enforces the authoritative check on every request.
 */

const getId = (ref) => {
  if (!ref) return '';
  if (typeof ref === 'object' && ref._id) return ref._id;
  return String(ref);
};

export const isUserProjectOwner = (project, user) => {
  if (!project || !user) return false;
  return getId(project.owner) === getId(user._id);
};

export const isUserProjectMember = (project, user) => {
  if (!project || !user) return false;
  if (isUserProjectOwner(project, user)) return true;
  const userId = getId(user._id);
  return Array.isArray(project.teamMembers)
    ? project.teamMembers.some((m) => getId(m) === userId)
    : false;
};

/**
 * Both the project owner and active team members can edit any ticket in the project
 */
export const canUserEditTicket = (project, _ticket, user) => {
  return isUserProjectMember(project, user);
};

/**
 * Project owner can delete any ticket; team members can delete only tickets they created
 */
export const canUserDeleteTicket = (project, ticket, user) => {
  if (!ticket || !isUserProjectMember(project, user)) return false;
  if (isUserProjectOwner(project, user)) return true;
  return getId(ticket.createdBy) === getId(user._id);
};
