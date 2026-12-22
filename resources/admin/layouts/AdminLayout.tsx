import { useState } from 'react';
import {
    Activity,
    ChevronDown,
    ChevronLeft,
    Command,
    FileText,
    Image,
    LayoutDashboard,
    LogOut,
    Mail,
    Menu,
    MessageCircle,
    Package,
    Settings2,
    Shapes,
    Users,
    X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useToast } from '../components/ToastProvider';

const navigationSections = [
    {
        label: 'Workspace',
        items: [
            { label: 'Overview', path: '/admin', icon: LayoutDashboard, end: true },
            { label: 'Categories', path: '/admin/categories', icon: Shapes, end: false },
        ],
    },
    {
        label: 'Content',
        items: [
            { label: 'Posts', path: '/admin/resources/posts', icon: FileText, end: false },
            { label: 'Contacts', path: '/admin/contacts', icon: Mail, end: false },
            { label: 'Banners', path: '/admin/resources/banners', icon: Image, end: false },
            { label: 'Banner text', path: '/admin/resources/banner-texts', icon: FileText, end: false },
            { label: 'Pig vaccines', path: '/admin/resources/pig-vaccines', icon: Shapes, end: false },
            { label: 'Layer vaccines', path: '/admin/resources/layer-vaccines', icon: Shapes, end: false },
            { label: 'Products', path: '/admin/resources/products', icon: Package, end: false },
        ],
    },
    {
        label: 'Operations',
        items: [
            { label: 'Users', path: '/admin/users', icon: Users, end: false },
            { label: 'Views', path: '/admin/views', icon: Activity, end: false },
            { label: 'Chat', path: '/admin/chat', icon: MessageCircle, end: false },
            { label: 'Settings', path: '/admin/settings', icon: Settings2, end: false },
        ],
    },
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
    '/admin/contacts': {
        title: 'Contacts',
        subtitle: 'Review and respond to messages submitted from the public site.',
    },
    '/admin/users': {
        title: 'Users',
        subtitle: 'Browse accounts and filter the user list by role.',
    },
    '/admin/views': {
        title: 'Views',
        subtitle: 'Review post view counts and recent request details.',
    },
    '/admin/chat': {
        title: 'Chat',
        subtitle: 'Manage assigned user conversations or inspect an authorized player session.',
    },
    '/admin/resources/posts': {
        title: 'Posts',
        subtitle: 'Create and publish content for the public site.',
    },
    '/admin/resources/banners': {
        title: 'Banners',
        subtitle: 'Manage public banner images and visibility.',
    },
    '/admin/resources/banner-texts': {
        title: 'Banner text',
        subtitle: 'Manage text shown in the public banner area.',
    },
    '/admin/resources/pig-vaccines': {
        title: 'Pig vaccines',
        subtitle: 'Maintain the pig vaccine schedule.',
    },
    '/admin/resources/layer-vaccines': {
        title: 'Layer vaccines',
        subtitle: 'Maintain the layer vaccine schedule.',
    },
    '/admin/resources/products': {
        title: 'Products',
        subtitle: 'Manage product information and availability.',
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
                <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-7">
                    {navigationSections.map((section) => (
                        <div className="mb-5" key={section.label}>
                            {!collapsed && <p className="nav-section-label">{section.label}</p>}
                            <nav className="mt-3 space-y-1" aria-label={`${section.label} navigation`}>
                                {section.items.map(({ label, path, icon: Icon, end }) => (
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
                    ))}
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
