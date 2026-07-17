import React, { useState } from 'react';
import { PageLayout } from '../../components/layout/PageLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { ProjectCard } from './components/ProjectCard';
import { SearchBar } from '../../components/ui/SearchBar';
import { FilterPanel } from '../../components/ui/FilterPanel';
import { useProjects } from '../../hooks/queries/useProjects';

export const Projects: React.FC = () => {
  const { data, isLoading, error } = useProjects();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  if (isLoading) return <PageLayout><PageHeader title="Projects" /><LoadingSkeleton /></PageLayout>;
  if (error || !data) return <PageLayout><PageHeader title="Projects" /><div className="text-red-500">Error loading projects.</div></PageLayout>;

  let filtered = data.data;
  if (search) {
    filtered = filtered.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  }
  if (activeFilter) {
    filtered = filtered.filter(p => p.status === activeFilter);
  }

  return (
    <PageLayout>
      <PageHeader title="Projects" description="Manage your builder workspaces and configurations." />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <SearchBar value={search} onChange={setSearch} placeholder="Search projects..." className="max-w-md" />
          <FilterPanel 
            activeFilter={activeFilter} 
            onFilterChange={setActiveFilter}
            options={[
              { label: 'Active', value: 'active' },
              { label: 'Archived', value: 'archived' },
              { label: 'Draft', value: 'draft' }
            ]} 
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(project => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </PageLayout>
  );
};
