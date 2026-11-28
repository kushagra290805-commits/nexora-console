import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PageLayout } from '../../components/layout/PageLayout';
import { LoadingSpinner } from '../../components/feedback/Loading';
import { useSession } from '../../hooks/queries/useSessions';
import { BuilderWorkspace } from './BuilderWorkspace';
import { ROUTES } from '../../constants/routes';
import { useWebSocketStore } from '../../stores/webSocketStore';
import { useWebSocketSubscription } from '../../hooks/useWebSocketSubscription';
import { AlertCircle } from 'lucide-react';

export const WorkspaceView = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { connect } = useWebSocketStore();
  
  const { data: session, isLoading, error } = useSession(sessionId || '');

  useWebSocketSubscription('SUBSCRIBE_SESSION', sessionId ? parseInt(sessionId, 10) : undefined);

  useEffect(() => {
    connect();
  }, [connect]);

  if (!sessionId) {
    navigate(ROUTES.PRIVATE.MISSION_CONTROL);
    return null;
  }

  if (isLoading) {
    return (
      <PageLayout>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
          <LoadingSpinner />
        </div>
      </PageLayout>
    );
  }

  if (error || !session) {
    const status = (error as any)?.response?.status;
    let title = "Session Not Found";
    let desc = "The requested builder session could not be loaded or you do not have access.";

    if (status === 401) {
      title = "Authentication Required";
      desc = "Your session has expired. Please log in again.";
    } else if (status === 403) {
      title = "Access Denied";
      desc = "You do not have permission to view or edit this builder session.";
    } else if (status === 404) {
      title = "Session Not Found";
      desc = "The requested builder session does not exist or has been deleted.";
    } else if (error) {
      title = "Session Load Failed";
      desc = (error as any)?.message || "An unexpected error occurred while loading the session.";
    }

    return (
      <PageLayout>
        <div className="nx-empty-state nx-py-12">
          <AlertCircle size={48} className="text-danger opacity-50 nx-mb-4" />
          <h3 className="nx-empty-title">{title}</h3>
          <p className="nx-empty-desc">{desc}</p>
          <button className="nx-btn nx-btn-secondary nx-mt-4" onClick={() => navigate(ROUTES.PRIVATE.SESSIONS)}>
            Back to Sessions
          </button>
        </div>
      </PageLayout>
    );
  }

  return <BuilderWorkspace key={session.id} session={session} />;
};
