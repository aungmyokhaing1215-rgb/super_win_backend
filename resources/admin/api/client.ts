import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'superwin_admin_token';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    headers: {
        Accept: 'application/json',
    },
    withCredentials: true,
    withXSRFToken: true,
});

api.interceptors.request.use((config) => {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
        if (
            axios.isAxiosError(error) &&
            error.response?.status === 401 &&
            window.localStorage.getItem(TOKEN_STORAGE_KEY)
        ) {
            window.localStorage.removeItem(TOKEN_STORAGE_KEY);
            window.dispatchEvent(new Event('admin:unauthorized'));
        }

        return Promise.reject(error);
    },
);

export function getApiErrorMessage(error: unknown): string {
    if (axios.isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
        const validationMessage = Object.values(error.response?.data?.errors ?? {})[0]?.[0];

        return validationMessage ?? error.response?.data?.message ?? 'The request could not be completed.';
    }

    return error instanceof Error ? error.message : 'The request could not be completed.';
}

export default api;
