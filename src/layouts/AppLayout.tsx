import { Outlet, NavLink } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';
import { Breadcrumb } from '../components/navigation/Breadcrumb';
import { useTheme } from '../providers/ThemeProvider';
import { Button } from '../components/ui/Button';
import { Moon, Sun, User as UserIcon, LayoutDashboard, Briefcase, LayoutTemplate, Activity, Code2, Settings as SettingsIcon } from 'lucide-react';
import { Suspense, useState, useEffect } from 'react';
import { LoadingSpinner } from '../components/feedback/Loading';
import { useAuthStore } from '../stores/authStore';
import { ChangePasswordDialog } from '../components/ui/ChangePasswordDialog';
import { Dropdown, DropdownItem } from '../components/ui/Dropdown';
import { ROUTES } from '../constants/routes';

export const AppLayout = () => {
  const { theme, setTheme } = useTheme();
  const { user, mustChangePassword, logout } = useAuthStore();
  const [isPwdOpen, setIsPwdOpen] = useState(false);

  useEffect(() => {
    if (mustChangePassword) {
      setIsPwdOpen(true);
    }
  }, [mustChangePassword]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'light' : 'dark');
  };

  const navItems = [
    { label: 'Dashboard', to: ROUTES.PRIVATE.DASHBOARD, icon: LayoutDashboard },
    { label: 'Projects', to: ROUTES.PRIVATE.PROJECTS, icon: Briefcase },
    { label: 'Templates', to: ROUTES.PRIVATE.TEMPLATES, icon: LayoutTemplate },
    { label: 'Sessions', to: ROUTES.PRIVATE.SESSIONS, icon: Activity },
    { label: 'Workspace', to: ROUTES.PRIVATE.WORKSPACE, icon: Code2 },
    { label: 'Settings', to: ROUTES.PRIVATE.SETTINGS, icon: SettingsIcon },
  ];

  return (
    <div className="flex h-screen w-full">
      <Sidebar>
        <div className="p-4 font-bold text-lg border-b border-border-default text-text-primary">Nexora Console</div>
        <nav className="p-4 flex flex-col gap-2 flex-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => 
                `flex items-center gap-3 p-3 rounded-lg font-medium transition-colors ${
                  isActive 
                    ? 'bg-primary/10 text-primary border border-primary/20' 
                    : 'text-text-secondary hover:bg-tertiary hover:text-text-primary'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </Sidebar>
      <main className="flex-1 flex flex-col overflow-hidden">
        <Header>
          <Breadcrumb items={[{ label: 'Dashboard' }]} />
          <div className="flex items-center gap-4">
            <Button variant="secondary" onClick={toggleTheme} aria-label="Toggle Theme">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            <Dropdown trigger={<Button variant="secondary"><UserIcon size={18} className="mr-2"/>{user?.display_name}</Button>}>
              <DropdownItem onClick={() => void 0}>Profile</DropdownItem>
              <DropdownItem onClick={() => setIsPwdOpen(true)}>Change Password</DropdownItem>
              <DropdownItem onClick={() => logout()} className="text-red-500">Logout</DropdownItem>
            </Dropdown>
          </div>
        </Header>
        <div className="flex-1 overflow-y-auto p-6 bg-tertiary text-text-primary">
          <Suspense fallback={<div className="flex h-full items-center justify-center"><LoadingSpinner /></div>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      
      <ChangePasswordDialog 
        isOpen={isPwdOpen} 
        onClose={() => setIsPwdOpen(false)} 
        force={mustChangePassword} 
      />
    </div>
  );
};
