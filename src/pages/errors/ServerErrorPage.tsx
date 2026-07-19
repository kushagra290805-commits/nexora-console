import { EmptyState } from '../../components/feedback/Loading';
import { Button } from '../../components/ui/Button';

export const ServerErrorPage = () => (
  <div >
    <EmptyState 
      title="500 - Server Error" 
      description="An unexpected error occurred on the server." 
      action={<Button onClick={() => window.location.reload()}>Retry</Button>}
    />
  </div>
);
