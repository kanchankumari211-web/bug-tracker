/**
 * Project Context & Provider
 * Manages projects list, active selected project, member invitations, and persistence across page refresh.
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/apiClient';
import { useAuth } from './AuthContext';

const ProjectContext = createContext(null);

export const ProjectProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProjectState] = useState(null);
  // Start in loading=true when authenticated so refresh restores saved project before rendering empty states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Set active project and save selection to localStorage
  const setSelectedProject = useCallback((project) => {
    setSelectedProjectState(project);
    if (project?._id) {
      localStorage.setItem('bugtracker_selected_project_id', project._id);
    } else {
      localStorage.removeItem('bugtracker_selected_project_id');
    }
  }, []);

  /**
   * Fetch all projects where the user is an owner or member
   */
  const fetchProjects = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient('/projects');
      const projectList = data.projects || [];
      setProjects(projectList);

      // Restore previously selected project from localStorage or default to the first project
      const savedId = localStorage.getItem('bugtracker_selected_project_id');
      const foundSaved = projectList.find((p) => p._id === savedId);

      if (foundSaved) {
        setSelectedProjectState(foundSaved);
      } else if (projectList.length > 0) {
        setSelectedProjectState(projectList[0]);
        localStorage.setItem('bugtracker_selected_project_id', projectList[0]._id);
      } else {
        setSelectedProjectState(null);
        localStorage.removeItem('bugtracker_selected_project_id');
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let ignore = false;

    const loadProjects = async () => {
      try {
        const data = await apiClient('/projects');
        if (ignore) return;
        const projectList = data.projects || [];
        setProjects(projectList);
        setError(null);

        const savedId = localStorage.getItem('bugtracker_selected_project_id');
        const foundSaved = projectList.find((p) => p._id === savedId);

        if (foundSaved) {
          setSelectedProjectState(foundSaved);
        } else if (projectList.length > 0) {
          setSelectedProjectState(projectList[0]);
          localStorage.setItem('bugtracker_selected_project_id', projectList[0]._id);
        } else {
          setSelectedProjectState(null);
          localStorage.removeItem('bugtracker_selected_project_id');
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Failed to fetch projects');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadProjects();
    return () => {
      ignore = true;
    };
  }, [isAuthenticated]);

  /**
   * Create a new project
   */
  const createProject = async ({ title, description }) => {
    setError(null);
    try {
      const data = await apiClient('/projects', {
        body: { title, description },
      });
      if (data.project) {
        setProjects((prev) => [data.project, ...prev]);
        setSelectedProject(data.project);
      }
      return data.project;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  /**
   * Update existing project (Owner only)
   */
  const updateProject = async (id, { title, description }) => {
    setError(null);
    try {
      const data = await apiClient(`/projects/${id}`, {
        method: 'PUT',
        body: { title, description },
      });
      if (data.project) {
        setProjects((prev) =>
          prev.map((p) => (p._id === id ? data.project : p))
        );
        if (selectedProject?._id === id) {
          setSelectedProject(data.project);
        }
      }
      return data.project;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  /**
   * Delete project (Owner only)
   */
  const deleteProject = async (id) => {
    setError(null);
    try {
      await apiClient(`/projects/${id}`, { method: 'DELETE' });
      const remaining = projects.filter((p) => p._id !== id);
      setProjects(remaining);
      if (selectedProject?._id === id) {
        setSelectedProject(remaining.length > 0 ? remaining[0] : null);
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  /**
   * Add a team member by email
   */
  const addMember = async (projectId, email) => {
    setError(null);
    try {
      const data = await apiClient(`/projects/${projectId}/members`, {
        body: { email },
      });
      if (data.project) {
        setProjects((prev) =>
          prev.map((p) => (p._id === projectId ? data.project : p))
        );
        if (selectedProject?._id === projectId) {
          setSelectedProject(data.project);
        }
      }
      return data.project;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  /**
   * Remove a team member by User ID
   */
  const removeMember = async (projectId, memberId) => {
    setError(null);
    try {
      const data = await apiClient(`/projects/${projectId}/members/${memberId}`, {
        method: 'DELETE',
      });
      if (data.project) {
        setProjects((prev) =>
          prev.map((p) => (p._id === projectId ? data.project : p))
        );
        if (selectedProject?._id === projectId) {
          setSelectedProject(data.project);
        }
      }
      return data.project;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const value = {
    projects,
    selectedProject,
    setSelectedProject,
    loading,
    error,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
    addMember,
    removeMember,
  };

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
};

export const useProjects = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjects must be used within a ProjectProvider');
  }
  return context;
};
