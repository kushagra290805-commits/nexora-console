import { EmptyState } from '../../components/feedback/Loading';
import { Button } from '../../components/ui/Button';

export const UnauthorizedPage = () => (
  <div >
    <EmptyState 
      title="Unauthorized" 
      description="You do not have the required permissions to view this page." 
      action={<Button onClick={() => window.location.href = '/'}>Go Home</Button>}
    />
  </div>
);
