import React, { useState } from 'react';
import { Play, Settings2 } from 'lucide-react';
import type { Project } from '../../../types/project';
import { StatusChip } from '../../../components/ui/StatusChip';
import { CreateSessionModal } from './CreateSessionModal';

interface ProjectCardProps {
  project: Project;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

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
          onClick={() => setIsModalOpen(true)}
        >
          <Play size={16} /> Open Workspace
        </button>
        <button 
          title="Project Settings"
        >
          <Settings2 size={16} />
        </button>
      </div>

      <CreateSessionModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        projectId={project.id}
        projectName={project.name}
      />
    </div>
  );
};
