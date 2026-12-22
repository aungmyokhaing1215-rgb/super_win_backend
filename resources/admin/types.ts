export interface AdminUser {
    id: number;
    name: string;
    user_name: string;
    email: string | null;
    phone?: string | null;
    type: string;
    profile?: string | null;
    permissions?: string[];
}

export interface AuthResponse {
    token: string;
    user: AdminUser;
}

export interface ApiEnvelope<T> {
    data?: T;
    user?: T;
    message?: string;
}

export interface DashboardMetric {
    id: string;
    label: string;
    value: string;
    change: string;
    positive: boolean;
}

export interface DashboardPoint {
    label: string;
    current: number;
    previous: number;
    volume: number;
}

export interface DashboardPayload {
    metrics: DashboardMetric[];
    activity: DashboardPoint[];
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        has_more_pages: boolean;
    };
}
