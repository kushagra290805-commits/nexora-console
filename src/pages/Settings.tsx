import React from 'react';
import { PageLayout } from '../components/layout/PageLayout';
import { PageHeader } from '../components/layout/PageHeader';
import { Settings as SettingsIcon } from 'lucide-react';
import { EmptyState } from '../components/feedback/EmptyState';

export const Settings: React.FC = () => {
  return (
    <PageLayout>
      <PageHeader title="Settings" description="Workspace configuration and preferences." />
      <EmptyState
        icon={SettingsIcon}
        title="Settings Module"
        description="Workspace settings and personal preferences will be available here."
      />
    </PageLayout>
  );
};
