import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

export const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, user } = useAuthStore();
  
  if (!isAuthenticated || (user && user.role === 'client')) {
    return <Navigate to="/login" replace />;
  }
  
  return <Outlet />;
};

export const PublicRoute: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const [signOutError, setSignOutError] = React.useState<string | null>(null);
  const signOutPending = React.useRef(false);

  const handleSwitchAccount = async () => {
    if (signOutPending.current) return;
    signOutPending.current = true;
    setIsSigningOut(true);
    setSignOutError(null);
    try {
      await logout();
    } catch {
      setSignOutError('Unable to sign out. Please try again.');
    } finally {
      signOutPending.current = false;
      setIsSigningOut(false);
    }
  };

  if (isAuthenticated && user?.role === 'client') {
    return (
      <main className="nx-login-page">
        <section className="nx-login-card" aria-labelledby="console-access-denied-title">
          <h1 id="console-access-denied-title" className="nx-login-title">Access denied</h1>
          <p className="nx-login-subtitle">Client accounts cannot access the admin console.</p>
          {signOutError && (
            <p className="nx-alert nx-alert--error nx-login-error" role="alert">{signOutError}</p>
          )}
          <button
            type="button"
            className="nx-btn nx-btn-primary nx-login-submit"
            onClick={handleSwitchAccount}
            disabled={isSigningOut}
            aria-busy={isSigningOut}
          >
            {isSigningOut ? 'Signing out...' : 'Sign out and switch account'}
          </button>
        </section>
      </main>
    );
  }
  
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  
  return <Outlet />;
};
