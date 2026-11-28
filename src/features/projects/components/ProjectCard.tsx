import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Settings2 } from 'lucide-react';
import type { Project } from '../../../types/project';
import { StatusChip } from '../../../components/ui/StatusChip';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CreateSessionModal } from './CreateSessionModal';

interface ProjectCardProps {
  project: Project;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <Card className="nx-project-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
      <div>
        <div className="nx-project-card-header">
          <div style={{ flex: 1, minWidth: 0, marginRight: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-tertiary)', backgroundColor: 'var(--bg-tertiary)', padding: '1px 6px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                #{project.id}
              </span>
              {project.client && project.client !== 'N/A' && (
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  • {project.client}
                </span>
              )}
            </div>
            <h3 className="nx-project-card-title" style={{ overflowWrap: 'anywhere', lineHeight: 1.35 }}>
              <Link to={`/projects/${project.id}`} style={{ color: 'inherit', textDecoration: 'none' }} className="nx-link hover-underline">
                {project.name}
              </Link>
            </h3>
            <p className="nx-project-card-subtitle" style={{ marginTop: '6px', fontSize: '12px', lineHeight: 1.5 }}>
              {project.description || `Managed workspace project (#${project.id}) ready for session provisioning and visual editing.`}
            </p>
          </div>
          <StatusChip status={project.status} />
        </div>
      </div>

      <div>
        <div className="nx-project-card-footer" style={{ marginBottom: '12px' }}>
          <span>Updated {project.updatedAt ? new Date(project.updatedAt).toLocaleDateString() : 'N/A'}</span>
          <span>Created {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'N/A'}</span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            <Play size={14} className="nx-mr-1" /> Open Workspace
          </Button>
          <Button
            variant="secondary"
            size="sm"
            title="View Project Details"
            onClick={() => navigate(`/projects/${project.id}`)}
            style={{ gap: '4px' }}
          >
            <Settings2 size={14} /> Details
          </Button>
        </div>
      </div>

      <CreateSessionModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        projectId={project.id}
        projectName={project.name}
      />
    </Card>
  );
};
