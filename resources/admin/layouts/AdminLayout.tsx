import { useState } from 'react';
import {
    Activity,
    ChevronDown,
    ChevronLeft,
    Command,
    LayoutDashboard,
    LogOut,
    Menu,
    Settings2,
    Shapes,
    X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useToast } from '../components/ToastProvider';

const navigation = [
    { label: 'Overview', path: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Categories', path: '/admin/categories', icon: Shapes, end: false },
    { label: 'Settings', path: '/admin/settings', icon: Settings2, end: false },
];

const pageDetails: Record<string, { title: string; subtitle: string }> = {
    '/admin': {
        title: 'Overview',
        subtitle: 'A clear view of what is happening across your workspace.',
    },
    '/admin/categories': {
        title: 'Categories',
        subtitle: 'Organize and manage your content categories.',
    },
    '/admin/settings': {
        title: 'Settings',
        subtitle: 'Manage your profile and workspace preferences.',
    },
};

export default function AdminLayout() {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const { user, logout } = useAuth();
    const { notify } = useToast();
    const location = useLocation();
    const navigate = useNavigate();
    const page = pageDetails[location.pathname] ?? pageDetails['/admin'];

    const handleLogout = async () => {
        try {
            await logout();
        } catch {
            notify('Could not reach the server. Your local session was cleared.', 'error');
        } finally {
            navigate('/admin/login', { replace: true });
        }
    };

    return (
        <div className="min-h-screen bg-canvas text-white">
            {mobileOpen && (
                <button
                    className="drawer-scrim"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileOpen(false)}
                />
            )}
            <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
                <div className="flex h-[76px] items-center justify-between border-b border-white/[0.07] px-5">
                    <div className="flex items-center gap-3 overflow-hidden">
                        <div className="brand-mark"><Activity size={18} /></div>
                        {!collapsed && (
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold tracking-wide text-white">SuperWin</p>
                                <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Admin console</p>
                            </div>
                        )}
                    </div>
                    <button
                        className="icon-button hidden lg:inline-flex"
                        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        onClick={() => setCollapsed((value) => !value)}
                    >
                        {collapsed ? <ChevronLeft className="rotate-180" size={17} /> : <ChevronLeft size={17} />}
                    </button>
                    <button
                        className="icon-button lg:hidden"
                        aria-label="Close navigation menu"
                        onClick={() => setMobileOpen(false)}
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="px-3 pt-7">
                    {!collapsed && <p className="nav-section-label">Workspace</p>}
                    <nav className="mt-3 space-y-1" aria-label="Main navigation">
                        {navigation.map(({ label, path, icon: Icon, end }) => (
                            <NavLink
                                key={path}
                                to={path}
                                end={end}
                                title={collapsed ? label : undefined}
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''} ${collapsed ? 'justify-center px-0' : ''}`}
                            >
                                <Icon size={18} strokeWidth={1.8} />
                                {!collapsed && <span>{label}</span>}
                                {!collapsed && label === 'Overview' && <span className="nav-indicator" />}
                            </NavLink>
                        ))}
                    </nav>
                </div>
                <div className="mt-auto p-3">
                    <div className={`sidebar-help ${collapsed ? 'items-center justify-center px-2' : ''}`}>
                        <div className="help-icon"><Command size={16} /></div>
                        {!collapsed && (
                            <div className="min-w-0">
                                <p className="text-xs font-medium text-slate-200">Admin workspace</p>
                                <p className="mt-1 text-[11px] text-muted">Secure session active</p>
                            </div>
                        )}
                    </div>
                    {!collapsed && <p className="px-3 pb-2 pt-5 text-[10px] text-slate-600">© 2026 SuperWin</p>}
                </div>
            </aside>

            <div className={`main-frame ${collapsed ? 'main-frame-collapsed' : ''}`}>
                <header className="topbar">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            className="icon-button lg:hidden"
                            aria-label="Open navigation menu"
                            onClick={() => {
                                setCollapsed(false);
                                setMobileOpen(true);
                            }}
                        >
                            <Menu size={19} />
                        </button>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[11px] text-muted">
                                <span className="hidden sm:inline">Workspace</span>
                                <span className="hidden text-slate-600 sm:inline">/</span>
                                <span className="truncate text-slate-300">{page.title}</span>
                            </div>
                            <h1 className="mt-1 truncate text-sm font-semibold text-white sm:text-base">{page.title}</h1>
                        </div>
                    </div>
                    <div className="relative">
                        <button
                            className="profile-pill"
                            aria-expanded={profileOpen}
                            onClick={() => setProfileOpen((open) => !open)}
                        >
                            <span className="avatar">{(user?.name || user?.user_name || 'A').slice(0, 1).toUpperCase()}</span>
                            <span className="hidden min-w-0 text-left sm:block">
                                <span className="block max-w-36 truncate text-xs font-medium text-slate-100">{user?.name || user?.user_name}</span>
                                <span className="mt-0.5 block text-[10px] text-muted">Super admin</span>
                            </span>
                            <ChevronDown size={14} className="text-muted" />
                        </button>
                        {profileOpen && (
                            <div className="profile-menu">
                                <button
                                    onClick={() => {
                                        setProfileOpen(false);
                                        navigate('/admin/settings');
                                    }}
                                >
                                    <Settings2 size={15} /> Settings
                                </button>
                                <button className="text-rose-200" onClick={() => void handleLogout()}>
                                    <LogOut size={15} /> Sign out
                                </button>
                            </div>
                        )}
                    </div>
                </header>
                <main className="page-content">
                    <div className="mb-6">
                        <p className="text-sm text-muted">{page.subtitle}</p>
                    </div>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
