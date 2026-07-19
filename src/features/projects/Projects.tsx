import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { StatusChip } from '../../components/ui/StatusChip';
import { Progress } from '../../components/ui/Progress';
import { Search, Plus, Briefcase, RefreshCw } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { useProjects, useCreateProject, useDeleteProject } from '../../hooks/queries/useProjects';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { Button } from '../../components/ui/Button';
import type { Project } from '../../types/project';
import toast from 'react-hot-toast';

export const Projects = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const { data, isLoading, error, refetch, isFetching } = useProjects({
    search: search || undefined,
    status: statusFilter || undefined,
  });

  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();

  const projects: Project[] = data?.data || [];

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      await createProject.mutateAsync({ name: newName, description: newDesc });
      toast.success('Project created');
      setShowCreate(false);
      setNewName('');
      setNewDesc('');
    } catch {
      toast.error('Failed to create project');
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Delete this project?')) return;
    try {
      await deleteProject.mutateAsync(id);
      toast.success('Project deleted');
    } catch {
      toast.error('Failed to delete project');
    }
  };

  if (isLoading) return (
    <div className="nx-projects animate-fade-in">
      <div className="nx-page-header"><h1 className="nx-page-title">Projects</h1></div>
      <LoadingSkeleton />
    </div>
  );

  if (error) return (
    <div className="nx-projects animate-fade-in">
      <div className="nx-page-header"><h1 className="nx-page-title">Projects</h1></div>
      <div className="nx-empty-state">
        <Briefcase size={48} className="text-tertiary opacity-50" />
        <h3 className="nx-empty-title">Unable to load projects</h3>
        <p className="nx-empty-desc">The backend may be offline. Check that the Nexora API is running.</p>
        <Button variant="secondary" onClick={() => refetch()} className="nx-mt-4">
          <RefreshCw size={16} /> Retry
        </Button>
      </div>
    </div>
  );

  return (
    <div className="nx-projects animate-fade-in">
      <div className="nx-page-header">
        <div>
          <h1 className="nx-page-title">Projects</h1>
          <p className="nx-page-subtitle">
            {data?.total ?? 0} project{(data?.total ?? 0) !== 1 ? 's' : ''} in Odoo
          </p>
        </div>
        <div className="nx-flex-center nx-gap-3">
          <Button
            variant="secondary"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw size={16} className={isFetching ? 'nx-spin' : ''} />
          </Button>
          <Button variant="primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Project
          </Button>
        </div>
      </div>

      {/* Create Dialog */}
      {showCreate && (
        <div className="nx-dialog-overlay" onClick={() => setShowCreate(false)}>
          <div className="nx-dialog animate-scale-up" onClick={e => e.stopPropagation()}>
            <div className="nx-dialog-header">
              <h2 className="nx-dialog-title">Create New Project</h2>
            </div>
            <div className="nx-dialog-content">
              <div className="nx-form-group">
                <label className="nx-form-label">Project Name *</label>
                <input
                  autoFocus
                  className="nx-input"
                  placeholder="My New Project"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                />
              </div>
              <div className="nx-form-group">
                <label className="nx-form-label">Description</label>
                <textarea
                  className="nx-input"
                  rows={3}
                  placeholder="Brief description..."
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                />
              </div>
            </div>
            <div className="nx-dialog-footer nx-flex-between">
              <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button
                variant="primary"
                onClick={handleCreate}
                disabled={!newName.trim() || createProject.isPending}
              >
                {createProject.isPending ? <RefreshCw size={16} className="nx-spin nx-mr-2" /> : null}
                Create Project
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="nx-flex-center nx-gap-3 nx-mb-6">
        <div className="nx-search-bar" style={{ flex: 1 }}>
          <Search size={18} className="nx-search-icon" />
          <input
            type="text"
            placeholder="Search projects..."
            className="nx-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="nx-select"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          style={{ width: 'auto' }}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="review">Review</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {projects.length === 0 ? (
        <div className="nx-empty-state nx-py-12">
          <Briefcase size={48} className="text-tertiary opacity-50 nx-mb-4" />
          <h3 className="nx-empty-title">No Projects Found</h3>
          <p className="nx-empty-desc">
            {search || statusFilter
              ? 'Try adjusting your search or filter.'
              : 'Create your first project to get started.'}
          </p>
          <Button variant="primary" onClick={() => setShowCreate(true)} className="nx-mt-4">
            <Plus size={16} /> Create Project
          </Button>
        </div>
      ) : (
        <div className="nx-projects-grid">
          {projects.map(p => (
            <Card
              key={p.id}
              className="nx-project-card"
              onClick={() => navigate(`${ROUTES.PRIVATE.PROJECTS}/${p.id}`)}
            >
              <div className="nx-project-card-header">
                <div>
                  <h3 className="nx-project-card-title">{p.name}</h3>
                  <p className="nx-project-card-subtitle">{p.client || 'No client'}</p>
                </div>
                <StatusChip status={p.status} />
              </div>

              {p.description && (
                <p className="nx-project-card-desc">{p.description}</p>
              )}

              <div className="nx-project-card-progress">
                <div className="nx-progress-header">
                  <span>Completion</span>
                  <span>—</span>
                </div>
                <Progress value={0} />
              </div>

              <div className="nx-project-card-footer">
                <span>
                  Updated: {p.updatedAt
                    ? new Date(p.updatedAt).toLocaleDateString()
                    : 'N/A'}
                </span>
                <button
                  className="nx-text-danger"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px' }}
                  onClick={e => handleDelete(e, p.id)}
                >
                  Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
