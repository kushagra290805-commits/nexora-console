import React, { useState } from 'react';
import { PageLayout } from '../../components/layout/PageLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { SearchBar } from '../../components/ui/SearchBar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useTemplates } from '../../hooks/queries/useTemplates';
import { LayoutGrid, List, Eye, ArrowRight, Heart, Sparkles, Activity, Search } from 'lucide-react';
import type { Template } from '../../types/template';

export const Templates: React.FC = () => {
  const { data, isLoading, error } = useTemplates();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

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
          {filtered.map((template: Template) => {
            const tags = parseCategories(template.category);
            return (
              <div key={template.id} className="nx-template-card">
                <div className="nx-template-thumbnail">
                  <div className="nx-template-badges">
                    {template.isOfficial && <Badge variant="default">Official</Badge>}
                    <Badge variant="outline">{tags[0]}</Badge>
                  </div>
                  <div className="nx-template-ai-badge">
                    <Sparkles size={12} /> AI Optimized
                  </div>
                  
                  <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, var(--bg-tertiary) 0%, var(--surface-hover) 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <LayoutGrid size={48} color="var(--text-tertiary)" opacity={0.5} />
                  </div>

                  <div className="nx-template-overlay">
                    <Button variant="primary" style={{ gap: '8px' }}>
                      Preview <Eye size={16} />
                    </Button>
                  </div>
                </div>
                
                <div className="nx-template-content">
                  <div className="nx-template-header">
                    <h3 className="nx-template-title">{template.name}</h3>
                    <Button variant="secondary" size="sm" className="nx-p-1"><Heart size={16} className="nx-text-tertiary" /></Button>
                  </div>
                  <p className="nx-template-desc">
                    A professional, high-performance starting point for {tags.join(' and ').toLowerCase()} projects. Fully integrated with Nexora UI and standard ESLint rules.
                  </p>
                  <div className="nx-template-tags">
                    {tags.map(tag => (
                      <span key={tag} className="nx-template-tag">{tag}</span>
                    ))}
                  </div>
                  
                  <div className="nx-template-footer">
                    <div className="nx-template-meta">
                      <span className="nx-template-meta-item"><Activity size={14} className="nx-text-success"/> Healthy</span>
                      <span className="nx-template-meta-item">v{template.version}</span>
                    </div>
                    <Button variant="primary" size="sm">
                      Create <ArrowRight size={14} style={{marginLeft: '4px'}}/>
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
      </div>
    </PageLayout>
  );
};
