import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';
import { Breadcrumb } from '../components/navigation/Breadcrumb';
import { useTheme } from '../providers/ThemeProvider';
import { Button } from '../components/ui/Button';
import { Moon, Sun, User as UserIcon, LayoutDashboard, Briefcase, LayoutTemplate, Activity, Code2, Settings as SettingsIcon, Search, Menu, Cpu } from 'lucide-react';
import { Suspense, useState, useEffect } from 'react';
import { LoadingSpinner } from '../components/feedback/Loading';
import { useAuthStore } from '../stores/authStore';
import { ChangePasswordDialog } from '../components/ui/ChangePasswordDialog';
import { Dropdown, DropdownItem } from '../components/ui/Dropdown';
import { CommandPalette } from '../components/ui/CommandPalette';
import { useUiStore } from '../stores/uiStore';
import { ROUTES } from '../constants/routes';

export const AppLayout = () => {
  const { theme, setTheme } = useTheme();
  const { user, mustChangePassword, logout } = useAuthStore();
  const { commandPaletteOpen, setCommandPaletteOpen, toggleSidebar } = useUiStore();
  const [isPwdOpen, setIsPwdOpen] = useState(false);
  const navigate = useNavigate();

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
    { label: 'Templates', to: ROUTES.PRIVATE.TEMPLATES, icon: LayoutTemplate },
    { label: 'Sessions', to: ROUTES.PRIVATE.SESSIONS, icon: Activity },
    { label: 'Workspace', to: ROUTES.PRIVATE.WORKSPACE, icon: Code2 },
    { label: 'AI Operations', to: '/ai-operations', icon: Cpu },
    { label: 'Settings', to: ROUTES.PRIVATE.SETTINGS, icon: SettingsIcon },
  ];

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
          <span>Nexora</span>
        </div>
        <nav className="nx-sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nx-sidebar-link ${isActive ? 'nx-sidebar-link--active' : ''}`}
            >
              <item.icon size={18} />
              <span className="nx-sidebar-link-text">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </Sidebar>
      <main className="nx-main">
        <Header>
          <div className="nx-header-left">
            <button className="nx-menu-btn" onClick={toggleSidebar} aria-label="Toggle Sidebar">
              <Menu size={20} />
            </button>
            <Breadcrumb items={[{ label: 'Workspace' }]} />
          </div>
          <div className="nx-header-right">
            <button 
              className="nx-search-btn"
              onClick={() => setCommandPaletteOpen(true)}
            >
              <Search size={16} />
              <span>Search...</span>
              <kbd>Ctrl+K</kbd>
            </button>
            <Button variant="ghost" onClick={toggleTheme} aria-label="Toggle Theme">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            <Dropdown trigger={<Button variant="secondary"><UserIcon size={16} />{user?.display_name}</Button>}>
              <DropdownItem onClick={() => void 0}>Profile</DropdownItem>
              <DropdownItem onClick={() => setIsPwdOpen(true)}>Change Password</DropdownItem>
              <DropdownItem onClick={() => logout()}>Logout</DropdownItem>
            </Dropdown>
          </div>
        </Header>
        <div className="nx-content-area">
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
