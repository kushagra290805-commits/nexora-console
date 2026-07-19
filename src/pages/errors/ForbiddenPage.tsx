import { EmptyState } from '../../components/feedback/Loading';
import { Button } from '../../components/ui/Button';

export const ForbiddenPage = () => (
  <div >
    <EmptyState 
      title="403 - Forbidden" 
      description="You do not have permission to access this resource." 
      action={<Button onClick={() => window.location.href = '/'}>Go Home</Button>}
    />
  </div>
);
