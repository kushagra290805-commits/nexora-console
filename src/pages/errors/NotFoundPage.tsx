import { EmptyState } from '../../components/feedback/Loading';
import { Button } from '../../components/ui/Button';

export const NotFoundPage = () => (
  <div >
    <EmptyState 
      title="404 - Not Found" 
      description="The page you are looking for does not exist." 
      action={<Button onClick={() => window.location.href = '/'}>Go Home</Button>}
    />
  </div>
);
