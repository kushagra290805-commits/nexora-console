import React, { useState } from 'react';
import { PageLayout } from '../../components/layout/PageLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { SearchBar } from '../../components/ui/SearchBar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useTemplates } from '../../hooks/queries/useTemplates';
import { useCreateProject } from '../../hooks/queries/useProjects';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LayoutGrid, List, Eye, ArrowRight, Heart, Sparkles, Activity, Search, X } from 'lucide-react';
import type { Template } from '../../types/template';

export const Templates: React.FC = () => {
  const { data, isLoading, error } = useTemplates();
  const createProject = useCreateProject();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [createTemplate, setCreateTemplate] = useState<Template | null>(null);
  const [projectName, setProjectName] = useState('');
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('nexora_template_favorites');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  const toggleFavorite = (id: string, name: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast(`Removed ${name} from saved`);
      } else {
        next.add(id);
        toast.success(`Saved ${name} to favorites`);
      }
      try {
        localStorage.setItem('nexora_template_favorites', JSON.stringify(Array.from(next)));
      } catch {}
      return next;
    });
  };

  const handleCreateProject = async () => {
    if (!projectName.trim() || !createTemplate) return;
    try {
      const newProj = await createProject.mutateAsync({
        name: projectName.trim(),
        description: `Created from template: ${createTemplate.name} (${createTemplate.framework || 'General'})`,
      });
      toast.success('Project created from template');
      setCreateTemplate(null);
      setProjectName('');
      if (newProj?.id) {
        navigate(`/projects/${newProj.id}`);
      } else {
        navigate('/projects');
      }
    } catch {
      toast.error('Failed to create project');
    }
  };

  if (isLoading) return <PageLayout><PageHeader title="Templates" /><LoadingSkeleton /></PageLayout>;
  if (error || !data) return <PageLayout><PageHeader title="Templates" /><div className="nx-empty-state">Error loading templates.</div></PageLayout>;

  const parseCategories = (catString: string) => {
    // Basic heuristics to fix concatenated strings like "AllFrontendMarketing"
    let s = catString;
    if (s.startsWith('All')) s = s.substring(3);
    const split = s.split(/(?=[A-Z])/).filter(Boolean);
    return split.length > 0 ? split : ['General'];
  };

  let filtered = data.data;
  
  // Extract unique categories
  const allCategories = new Set<string>();
  data.data.forEach((t: Template) => {
    parseCategories(t.category).forEach(c => allCategories.add(c));
  });
  
  // Also add some known good defaults if they are missing
  ['Frontend', 'Marketing', 'Landing Page', 'Dashboard', 'E-commerce', 'Agency'].forEach(c => allCategories.add(c));

  const filterChips = ['All', ...Array.from(allCategories)].sort();

  if (search) {
    filtered = filtered.filter((t: Template) => t.name.toLowerCase().includes(search.toLowerCase()));
  }
  if (activeFilter && activeFilter !== 'All') {
    filtered = filtered.filter((t: Template) => parseCategories(t.category).includes(activeFilter));
  }

  const total = data.data.length;
  const officialCount = data.data.filter((t: Template) => t.isOfficial).length;
  const customCount = total - officialCount;
  const aiReadyCount = total;

  return (
    <PageLayout>
      <div className="nx-templates-page animate-fade-in">
        <PageHeader 
          title="Template Gallery" 
          description="Production-ready starting points for your Nexora workspaces. Engineered for Next.js, optimized for AI orchestration." 
        />
        
        <div className="nx-templates-hero">
          <div className="nx-templates-hero-card">
            <span className="nx-templates-hero-label">Total Templates</span>
            <span className="nx-templates-hero-value">{total}</span>
          </div>
          <div className="nx-templates-hero-card">
            <span className="nx-templates-hero-label">Official Starters</span>
            <span className="nx-templates-hero-value" style={{color: 'var(--accent)'}}>{officialCount}</span>
          </div>
          <div className="nx-templates-hero-card">
            <span className="nx-templates-hero-label">Custom & Agency</span>
            <span className="nx-templates-hero-value">{customCount}</span>
          </div>
          <div className="nx-templates-hero-card">
            <span className="nx-templates-hero-label">AI Ready</span>
            <span className="nx-templates-hero-value" style={{color: 'var(--success)'}}>{aiReadyCount}</span>
          </div>
        </div>

        <div className="nx-templates-toolbar">
          <div className="nx-templates-filters">
            <SearchBar value={search} onChange={setSearch} placeholder="Search templates..." />
            
            <div className="nx-flex-center nx-gap-2" style={{ flexWrap: 'wrap' }}>
              {filterChips.map(chip => (
                <button
                  key={chip}
                  className={`nx-filter-chip ${activeFilter === chip ? 'nx-filter-chip--active' : ''}`}
                  onClick={() => setActiveFilter(chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
          <div className="nx-templates-filters">
            <Button variant="secondary" onClick={() => setViewMode('grid')} className={viewMode === 'grid' ? 'bg-surface-hover' : ''}>
              <LayoutGrid size={16} />
            </Button>
            <Button variant="secondary" onClick={() => setViewMode('list')} className={viewMode === 'list' ? 'bg-surface-hover' : ''}>
              <List size={16} />
            </Button>
          </div>
        </div>

        <div className={viewMode === 'grid' ? 'nx-templates-grid' : 'nx-templates-list'}>
          {filtered.map((template: Template, idx: number) => {
            const tags = parseCategories(template.category);
            const frameworkLabel = template.framework || (template.type === 'backend' ? 'Python / FastAPI' : 'React / Next.js');
            const accentPalettes = [
              'linear-gradient(135deg, rgba(59, 130, 246, 0.16) 0%, rgba(15, 23, 42, 0.9) 100%)',
              'linear-gradient(135deg, rgba(16, 185, 129, 0.16) 0%, rgba(15, 23, 42, 0.9) 100%)',
              'linear-gradient(135deg, rgba(139, 92, 246, 0.16) 0%, rgba(15, 23, 42, 0.9) 100%)',
              'linear-gradient(135deg, rgba(245, 158, 11, 0.16) 0%, rgba(15, 23, 42, 0.9) 100%)',
            ];
            const cardBg = accentPalettes[idx % accentPalettes.length];
            return (
              <div key={template.id} className="nx-template-card">
                <div className="nx-template-thumbnail" style={{ height: '148px' }}>
                  <div className="nx-template-badges">
                    {template.isOfficial && <Badge variant="default">Official</Badge>}
                    <Badge variant="outline">{frameworkLabel}</Badge>
                  </div>
                  <div className="nx-template-ai-badge">
                    <Sparkles size={11} /> {(template.type || tags[0] || 'Starter').toUpperCase()}
                  </div>
                  
                  <div style={{ width: '100%', height: '100%', background: cardBg, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                      <LayoutGrid size={15} color="var(--accent)" />
                      <span>{template.code || `tpl-${template.id}`}</span>
                    </div>
                  </div>

                  <div className="nx-template-overlay">
                    <Button variant="primary" size="sm" style={{ gap: '6px' }} onClick={() => setPreviewTemplate(template)}>
                      Inspect Spec <Eye size={14} />
                    </Button>
                  </div>
                </div>
                
                <div className="nx-template-content">
                  <div className="nx-template-header">
                    <h3 className="nx-template-title">{template.name}</h3>
                    <Button 
                      variant="secondary" 
                      size="sm" 
                      className="nx-p-1" 
                      onClick={() => toggleFavorite(template.id, template.name)}
                      title={favorites.has(template.id) ? "Saved" : "Save to Favorites"}
                    >
                      <Heart 
                        size={16} 
                        className={favorites.has(template.id) ? "nx-text-danger" : "nx-text-tertiary"} 
                        fill={favorites.has(template.id) ? "currentColor" : "none"}
                      />
                    </Button>
                  </div>
                  <p className="nx-template-desc">
                    {template.description && template.description.trim().length > 10
                      ? template.description
                      : `Production-ready ${frameworkLabel} architecture for ${tags.join(' & ').toLowerCase()} workloads with preconfigured Nexora design tokens.`}
                  </p>
                  <div className="nx-template-tags">
                    {tags.map(tag => (
                      <span key={tag} className="nx-template-tag">{tag}</span>
                    ))}
                  </div>
                  
                  <div className="nx-template-footer">
                    <div className="nx-template-meta">
                      <span className="nx-template-meta-item"><Activity size={14} className="nx-text-success"/> Ready</span>
                      <span className="nx-template-meta-item">v{template.version || '1.0.0'}</span>
                    </div>
                    <Button 
                      variant="primary" 
                      size="sm"
                      onClick={() => {
                        setCreateTemplate(template);
                        setProjectName(`${template.name} Project`);
                      }}
                    >
                      Use Template <ArrowRight size={14} style={{marginLeft: '4px'}}/>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {filtered.length === 0 && (
          <div className="nx-empty-state nx-py-10">
            <div className="nx-empty-icon nx-mb-4"><Search size={48} className="text-tertiary" /></div>
            <h3 className="nx-empty-title">No templates found</h3>
            <p className="nx-empty-desc">Try adjusting your filters or search query.</p>
            <Button variant="secondary" onClick={() => { setSearch(''); setActiveFilter('All'); }} className="nx-mt-4">
              Clear Filters
            </Button>
          </div>
        )}

        {/* Preview Modal */}
        {previewTemplate && (
          <div className="nx-dialog-overlay" onClick={() => setPreviewTemplate(null)}>
            <div className="nx-dialog animate-scale-up" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
              <div className="nx-dialog-header nx-flex-between">
                <h2 className="nx-dialog-title">{previewTemplate.name}</h2>
                <button className="nx-btn nx-btn-ghost" onClick={() => setPreviewTemplate(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="nx-dialog-content">
                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                  <Badge variant="default">{(previewTemplate.type || 'Starter').toUpperCase()}</Badge>
                  <Badge variant="outline">{previewTemplate.framework || 'Standard'}</Badge>
                  <Badge variant="outline">v{previewTemplate.version}</Badge>
                </div>
                <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  {previewTemplate.description}
                </p>
                <div style={{ backgroundColor: 'var(--bg-primary)', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  <div><strong>Framework:</strong> {previewTemplate.framework || 'None specified'}</div>
                  <div><strong>Category:</strong> {previewTemplate.category}</div>
                  <div><strong>Starter Code ID:</strong> {previewTemplate.code || previewTemplate.id}</div>
                </div>
              </div>
              <div className="nx-dialog-footer nx-flex-between">
                <Button variant="ghost" onClick={() => setPreviewTemplate(null)}>Close</Button>
                <Button 
                  variant="primary" 
                  onClick={() => {
                    const t = previewTemplate;
                    setPreviewTemplate(null);
                    setCreateTemplate(t);
                    setProjectName(`${t.name} Project`);
                  }}
                >
                  Use This Template <ArrowRight size={14} style={{ marginLeft: '4px' }} />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Create Project Modal */}
        {createTemplate && (
          <div className="nx-dialog-overlay" onClick={() => setCreateTemplate(null)}>
            <div className="nx-dialog animate-scale-up" onClick={e => e.stopPropagation()}>
              <div className="nx-dialog-header nx-flex-between">
                <h2 className="nx-dialog-title">Create Project from Template</h2>
                <button className="nx-btn nx-btn-ghost" onClick={() => setCreateTemplate(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="nx-dialog-content">
                <div className="nx-form-group">
                  <label className="nx-form-label">Selected Template</label>
                  <input
                    className="nx-input"
                    value={`${createTemplate.name} (${createTemplate.framework || 'Standard'})`}
                    disabled
                  />
                </div>
                <div className="nx-form-group">
                  <label className="nx-form-label">Project Name *</label>
                  <input
                    autoFocus
                    className="nx-input"
                    value={projectName}
                    onChange={e => setProjectName(e.target.value)}
                    placeholder="e.g. My Website"
                  />
                </div>
              </div>
              <div className="nx-dialog-footer nx-flex-between">
                <Button variant="ghost" onClick={() => setCreateTemplate(null)}>Cancel</Button>
                <Button
                  variant="primary"
                  onClick={handleCreateProject}
                  disabled={!projectName.trim() || createProject.isPending}
                >
                  {createProject.isPending ? 'Creating...' : 'Create Project'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
};
