import React, { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Zap } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ username, password });
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } }; message?: string })
        ?.response?.data?.detail
        ?? (err as Error)?.message
        ?? 'Login failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nx-login-page">
      <div className="nx-login-card animate-fade-in">
        {/* Brand */}
        <div className="nx-login-brand">
          <div className="nx-login-logo">
            <Zap size={28} />
          </div>
          <h1 className="nx-login-title">Nexora Studio</h1>
          <p className="nx-login-subtitle">Enterprise AI Build Platform</p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="nx-alert nx-alert--error nx-login-error">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="nx-login-form">
          <div className="nx-form-group">
            <label className="nx-form-label" htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              className="nx-input"
              placeholder="Enter your Odoo username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              autoComplete="username"
              required
            />
          </div>

          <div className="nx-form-group">
            <label className="nx-form-label" htmlFor="login-password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                className="nx-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                style={{ paddingRight: '40px' }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                style={{
                  position: 'absolute', right: '10px', top: '50%',
                  transform: 'translateY(-50%)', background: 'none',
                  border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)',
                  padding: 0,
                }}
                tabIndex={-1}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="nx-btn nx-btn-primary nx-login-submit"
            disabled={loading || !username || !password}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="nx-spin" style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} />
                Authenticating...
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <LogIn size={16} />
                Sign in to Nexora
              </span>
            )}
          </button>
        </form>

        <p className="nx-login-footer">
          Authenticated via Odoo ERP · JWT secured
        </p>
      </div>
    </div>
  );
}
