import React, { useState } from 'react';
import { PageLayout } from '../../components/layout/PageLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { SessionCard } from './components/SessionCard';
import { SearchBar } from '../../components/ui/SearchBar';
import { FilterPanel } from '../../components/ui/FilterPanel';
import { useSessions, useUpdateSession, useDeleteSession } from '../../hooks/queries/useSessions';

export const Sessions: React.FC = () => {
  const { data, isLoading, error } = useSessions();
  const updateSession = useUpdateSession();
  const archiveSession = useUpdateSession(); // Alias for styling
  const restoreSession = useUpdateSession(); // Alias for styling
  const deleteSession = useDeleteSession();
  
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  if (isLoading) return <PageLayout><PageHeader title="Sessions" /><LoadingSkeleton /></PageLayout>;
  if (error || !data) return <PageLayout><PageHeader title="Sessions" /><div className="text-red-500">Error loading sessions.</div></PageLayout>;

  let filtered = data.data;
  if (search) {
    filtered = filtered.filter(s => s.projectId.toLowerCase().includes(search.toLowerCase()));
  }
  if (activeFilter) {
    filtered = filtered.filter(s => s.status === activeFilter);
  }

  return (
    <PageLayout>
      <PageHeader title="Sessions" description="Active and historical Builder sessions." />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by Project ID..." className="max-w-md" />
          <FilterPanel 
            activeFilter={activeFilter} 
            onFilterChange={setActiveFilter}
            options={[
              { label: 'Active', value: 'active' },
              { label: 'Idle', value: 'idle' },
              { label: 'Terminated', value: 'terminated' }
            ]} 
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(session => (
            <SessionCard 
              key={session.id} 
              session={session} 
              onRename={(id) => {
                const newName = prompt('New session name:', session.name);
                if (newName) updateSession.mutate({ id, updates: { name: newName } });
              }}
              onArchive={(id) => archiveSession.mutate({ id, updates: { status: 'archived' } })}
              onRestore={(id) => restoreSession.mutate({ id, updates: { status: 'active' } })}
              onDelete={(id) => {
                if (confirm('Are you sure you want to delete this session?')) {
                  deleteSession.mutate(id);
                }
              }}
            />
          ))}
        </div>
      </div>
    </PageLayout>
  );
};
