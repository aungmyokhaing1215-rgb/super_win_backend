import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';

export function ProtectedRoute({
    children,
    permission,
}: {
    children: ReactNode;
    permission?: string;
}) {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return (
            <div className="grid min-h-screen place-items-center bg-canvas">
                <div className="w-full max-w-sm space-y-3 px-6" aria-label="Checking your session">
                    <div className="skeleton h-7 w-2/3" />
                    <div className="skeleton h-4 w-full" />
                    <div className="skeleton h-4 w-4/5" />
                </div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/admin/login" state={{ from: location }} replace />;
    }

    if (user.type !== 'super_admin') {
        return <Navigate to="/admin/login" replace />;
    }

    if (permission && !user.permissions?.includes(permission)) {
        return <Navigate to="/admin" replace />;
    }

    return children;
}
