import { EmptyState } from '../../components/feedback/Loading';
import { Button } from '../../components/ui/Button';

export const OfflinePage = () => (
  <div >
    <EmptyState 
      title="You are offline" 
      description="Please check your network connection and try again." 
      action={<Button onClick={() => window.location.reload()}>Retry Connection</Button>}
    />
  </div>
);
