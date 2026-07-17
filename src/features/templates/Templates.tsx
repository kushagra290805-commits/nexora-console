import React, { useState } from 'react';
import { PageLayout } from '../../components/layout/PageLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { DataTable } from '../../components/ui/DataTable';
import { SearchBar } from '../../components/ui/SearchBar';
import { FilterPanel } from '../../components/ui/FilterPanel';
import { useTemplates } from '../../hooks/queries/useTemplates';

export const Templates: React.FC = () => {
  const { data, isLoading, error } = useTemplates();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  if (isLoading) return <PageLayout><PageHeader title="Templates" /><LoadingSkeleton /></PageLayout>;
  if (error || !data) return <PageLayout><PageHeader title="Templates" /><div className="text-red-500">Error loading templates.</div></PageLayout>;

  let filtered = data.data;
  if (search) {
    filtered = filtered.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));
  }
  if (activeFilter) {
    filtered = filtered.filter(t => t.category === activeFilter);
  }

  const categories = Array.from(new Set(data.data.map(t => t.category))).map(c => ({ label: c, value: c }));

  return (
    <PageLayout>
      <PageHeader title="Templates" description="Starting points for your Builder workspaces." />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <SearchBar value={search} onChange={setSearch} placeholder="Search templates..." className="max-w-md" />
          <FilterPanel 
            activeFilter={activeFilter} 
            onFilterChange={setActiveFilter}
            options={categories} 
          />
        </div>
        <DataTable
          data={filtered}
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'category', header: 'Category' },
            { key: 'version', header: 'Version' },
            { key: 'isOfficial', header: 'Official', render: (t) => t.isOfficial ? 'Yes' : 'No' },
          ]}
        />
      </div>
    </PageLayout>
  );
};
