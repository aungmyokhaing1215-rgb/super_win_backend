import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastProvider } from './components/ToastProvider';
import AdminLayout from './layouts/AdminLayout';
import LoginPage from './pages/LoginPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const ResourceManagerPage = lazy(() => import('./pages/ResourceManagerPage'));
const ContactsPage = lazy(() => import('./pages/ContactsPage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const ViewsPage = lazy(() => import('./pages/ViewsPage'));
const ChatPage = lazy(() => import('./pages/ChatPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function PageLoading() {
    return (
        <div className="space-y-4" aria-label="Loading page">
            <div className="skeleton h-32 w-full" />
            <div className="skeleton h-72 w-full" />
        </div>
    );
}

function AdminRoutes() {
    return (
        <Routes>
            <Route path="/admin/login" element={<LoginPage />} />
            <Route
                path="/admin"
                element={
                    <ProtectedRoute>
                        <AdminLayout />
                    </ProtectedRoute>
                }
            >
                <Route index element={<Suspense fallback={<PageLoading />}><DashboardPage /></Suspense>} />
                <Route path="categories" element={<Suspense fallback={<PageLoading />}><CategoriesPage /></Suspense>} />
                <Route path="resources/:resourceKey" element={<Suspense fallback={<PageLoading />}><ResourceManagerPage /></Suspense>} />
                <Route path="contacts" element={<Suspense fallback={<PageLoading />}><ContactsPage /></Suspense>} />
                <Route path="users" element={<Suspense fallback={<PageLoading />}><UsersPage /></Suspense>} />
                <Route path="views" element={<Suspense fallback={<PageLoading />}><ViewsPage /></Suspense>} />
                <Route path="chat" element={<Suspense fallback={<PageLoading />}><ChatPage /></Suspense>} />
                <Route path="settings" element={<Suspense fallback={<PageLoading />}><SettingsPage /></Suspense>} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
            <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
    );
}

export default function App() {
    return (
        <ToastProvider>
            <AdminRoutes />
        </ToastProvider>
    );
}
