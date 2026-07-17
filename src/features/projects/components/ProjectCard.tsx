import React from 'react';
import { Play, Settings2 } from 'lucide-react';
import type { Project } from '../../../types/project';
import { StatusBadge } from '../../../components/feedback/StatusBadge';
import { sessionCommands } from '../../../commands/sessionCommands';
import { workspaceCommands } from '../../../commands/workspaceCommands';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';

interface ProjectCardProps {
  project: Project;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const navigate = useNavigate();

  const handleOpenWorkspace = async () => {
    // For now, auto-create a session and open it if there isn't one
    const session = await sessionCommands.createSession(project.id, `Session for ${project.name}`);
    await workspaceCommands.openWorkspace(session.id, project.id);
    navigate(ROUTES.PRIVATE.WORKSPACE);
  };

  return (
    <div className="bg-secondary border border-border-default rounded-lg p-5 hover:border-brand-primary transition-colors flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-text-primary font-medium text-lg">{project.name}</h3>
          <p className="text-text-secondary text-sm mt-1 line-clamp-2">{project.description}</p>
        </div>
        <StatusBadge status={project.status} />
      </div>

      <div className="text-sm text-text-secondary grid grid-cols-2 gap-2 mt-2">
        <div>Updated: {new Date(project.updatedAt).toLocaleDateString()}</div>
        <div className="text-right">ID: {project.id}</div>
      </div>

      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border-default">
        <button
          onClick={handleOpenWorkspace}
          className="flex-1 bg-brand-primary text-white py-2 rounded hover:bg-brand-secondary transition-colors flex items-center justify-center gap-2 text-sm font-medium"
        >
          <Play size={16} /> Open Workspace
        </button>
        <button 
          className="p-2 text-text-secondary hover:text-text-primary hover:bg-tertiary rounded transition-colors"
          title="Project Settings"
        >
          <Settings2 size={16} />
        </button>
      </div>
    </div>
  );
};
