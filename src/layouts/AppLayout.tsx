import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';
import { Breadcrumb } from '../components/navigation/Breadcrumb';
import { useTheme } from '../providers/ThemeProvider';
import { Button } from '../components/ui/Button';
import { Moon, Sun, User as UserIcon, LayoutDashboard, Briefcase, LayoutTemplate, Activity, Settings as SettingsIcon, Search, Menu, Cpu } from 'lucide-react';
import { Suspense, useState, useEffect } from 'react';
import { LoadingSpinner } from '../components/feedback/Loading';
import { useAuthStore } from '../stores/authStore';
import { ChangePasswordDialog } from '../components/ui/ChangePasswordDialog';
import { Dropdown, DropdownItem } from '../components/ui/Dropdown';
import { CommandPalette } from '../components/ui/CommandPalette';
import { useUiStore } from '../stores/uiStore';
import { ROUTES } from '../constants/routes';
import { useEventInvalidation } from '../hooks/queries/useEventInvalidation';

export const AppLayout = () => {
  const { theme, setTheme } = useTheme();
  const { user, mustChangePassword, logout } = useAuthStore();
  const { commandPaletteOpen, setCommandPaletteOpen, toggleSidebar } = useUiStore();
  const [isPwdOpen, setIsPwdOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Bridge WebSocket events to React Query invalidations globally
  useEventInvalidation();

  useEffect(() => {
    if (mustChangePassword) setIsPwdOpen(true);
  }, [mustChangePassword]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setCommandPaletteOpen]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'light' : 'dark');
  };

  const navItems = [
    { label: 'Dashboard', to: ROUTES.PRIVATE.DASHBOARD, icon: LayoutDashboard },
    { label: 'Projects', to: ROUTES.PRIVATE.PROJECTS, icon: Briefcase },
    ...(['admin','super_admin'].includes(user?.role || '') ? [{label:'Consultations',to:'/consultations',icon:Briefcase}] : []),
    { label: 'Templates', to: ROUTES.PRIVATE.TEMPLATES, icon: LayoutTemplate },
    { label: 'Sessions', to: ROUTES.PRIVATE.SESSIONS, icon: Activity },
    { label: 'AI Operations', to: '/ai-operations', icon: Cpu },
    { label: 'Settings', to: ROUTES.PRIVATE.SETTINGS, icon: SettingsIcon },
  ];

  const isBuilderWorkspace = location.pathname.startsWith('/workspace/');

  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path.startsWith('/projects/')) {
      return [
        { label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD },
        { label: 'Projects', href: ROUTES.PRIVATE.PROJECTS },
        { label: 'Project Details' },
      ];
    }
    if (path.startsWith('/projects')) {
      return [{ label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD }, { label: 'Projects' }];
    }
    if (path.startsWith('/sessions')) {
      return [{ label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD }, { label: 'Builder Sessions' }];
    }
    if (path.startsWith('/templates')) {
      return [{ label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD }, { label: 'Templates' }];
    }
    if (path.startsWith('/ai-operations')) {
      return [{ label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD }, { label: 'AI Operations' }];
    }
    if (path.startsWith('/settings')) {
      return [{ label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD }, { label: 'Settings' }];
    }
    if (path.startsWith('/workspace/')) {
      return [
        { label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD },
        { label: 'Sessions', href: ROUTES.PRIVATE.SESSIONS },
        { label: 'Studio Workspace' },
      ];
    }
    if (path.startsWith('/workspace')) {
      return [{ label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD }, { label: 'Mission Control' }];
    }
    return [{ label: 'Nexora Console', href: ROUTES.PRIVATE.DASHBOARD }, { label: 'Overview' }];
  };

  const handleCommandAction = (action: string) => {
    switch(action) {
      case 'goto_dashboard': navigate(ROUTES.PRIVATE.DASHBOARD); break;
      case 'goto_projects': navigate(ROUTES.PRIVATE.PROJECTS); break;
      case 'goto_settings': navigate(ROUTES.PRIVATE.SETTINGS); break;
    }
  };

  return (
    <div className="nx-app-layout">
      <Sidebar>
        <div className="nx-sidebar-brand">
          <div className="nx-brand-logo">N</div>
          <div className="nx-brand-text">
            <span className="nx-brand-name">Nexora</span>
            <span className="nx-brand-tag">Studio</span>
          </div>
        </div>
        <nav className="nx-sidebar-nav" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              className={({ isActive }) => `nx-sidebar-link ${isActive ? 'nx-sidebar-link--active' : ''}`}
            >
              <item.icon size={17} className="nx-sidebar-link-icon" />
              <span className="nx-sidebar-link-text">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </Sidebar>
      <main className="nx-main">
        <Header>
          <div className="nx-header-left">
            <button className="nx-menu-btn" onClick={toggleSidebar} title="Toggle Sidebar" aria-label="Toggle Sidebar">
              <Menu size={18} />
            </button>
            <Breadcrumb items={getBreadcrumbs()} />
          </div>
          <div className="nx-header-right">
            <button 
              className="nx-search-btn"
              onClick={() => setCommandPaletteOpen(true)}
              title="Open Command Palette (Ctrl+K)"
            >
              <Search size={15} />
              <span>Quick jump...</span>
              <kbd>Ctrl+K</kbd>
            </button>
            <Button variant="ghost" size="sm" onClick={toggleTheme} title="Toggle Theme" aria-label="Toggle Theme">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
            <Dropdown trigger={<Button variant="secondary" size="sm"><UserIcon size={14} />{user?.display_name || 'Developer'}</Button>}>
              <DropdownItem onClick={() => navigate(ROUTES.PRIVATE.SETTINGS)}>Settings</DropdownItem>
              <DropdownItem onClick={() => setIsPwdOpen(true)}>Change Password</DropdownItem>
              <DropdownItem onClick={() => logout()}>Sign Out</DropdownItem>
            </Dropdown>
          </div>
        </Header>
        <div className={`nx-content-area ${isBuilderWorkspace ? 'nx-content-area--flush' : ''}`}>
          <Suspense fallback={<div className="nx-loading-wrapper"><LoadingSpinner /></div>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      
      <ChangePasswordDialog isOpen={isPwdOpen} onClose={() => setIsPwdOpen(false)} force={mustChangePassword} />
      <CommandPalette isOpen={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} onAction={handleCommandAction} />
    </div>
  );
};

