import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { workspaceService } from '../services/workspaceService';
import { useAuth } from './AuthContext';

const WorkspaceContext = createContext(null);

export const WorkspaceProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [activeWorkspaceId, setActiveWorkspaceId] = useState(
    () => localStorage.getItem('cloudops_workspace_id') || null
  );

  const {
    data: workspaces = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['workspaces'],
    queryFn: workspaceService.listWorkspaces,
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setActiveWorkspaceId(null);
      return;
    }

    if (workspaces.length > 0) {
      const exists = workspaces.some((w) => w._id === activeWorkspaceId);
      if (!exists) {
        const nextId = workspaces[0]._id;
        setActiveWorkspaceId(nextId);
        localStorage.setItem('cloudops_workspace_id', nextId);
      }
    } else if (!isLoading) {
      setActiveWorkspaceId(null);
      localStorage.removeItem('cloudops_workspace_id');
    }
  }, [isAuthenticated, workspaces, activeWorkspaceId, isLoading]);

  const selectWorkspace = useCallback(
    (workspaceId) => {
      setActiveWorkspaceId(workspaceId);
      if (workspaceId) {
        localStorage.setItem('cloudops_workspace_id', workspaceId);
      } else {
        localStorage.removeItem('cloudops_workspace_id');
      }
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    [queryClient]
  );

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w._id === activeWorkspaceId) || null,
    [workspaces, activeWorkspaceId]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        activeWorkspaceId: activeWorkspace?._id || null,
        activeRole: activeWorkspace?.role || null,
        isLoading,
        selectWorkspace,
        refreshWorkspaces: refetch,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
};
