import React from 'react';
import { Play, Settings2 } from 'lucide-react';
import type { Project } from '../../../types/project';
import { StatusChip } from '../../../components/ui/StatusChip';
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
    <div >
      <div >
        <div>
          <h3 >{project.name}</h3>
          <p >{project.description}</p>
        </div>
        <StatusChip status={project.status} />
      </div>

      <div >
        <div>Updated: {new Date(project.updatedAt).toLocaleDateString()}</div>
        <div >ID: {project.id}</div>
      </div>

      <div >
        <button
          onClick={handleOpenWorkspace}
          
        >
          <Play size={16} /> Open Workspace
        </button>
        <button 
          
          title="Project Settings"
        >
          <Settings2 size={16} />
        </button>
      </div>
    </div>
  );
};
