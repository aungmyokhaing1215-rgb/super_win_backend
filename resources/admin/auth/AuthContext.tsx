import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import api, { TOKEN_STORAGE_KEY } from '../api/client';
import { PLAYER_CHAT_TOKEN_KEY } from '../api/playerChatClient';
import type { AdminUser, AuthResponse } from '../types';

interface AuthContextValue {
    user: AdminUser | null;
    isLoading: boolean;
    login: (userName: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    updateUser: (user: AdminUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_STORAGE_KEY));
    const [user, setUser] = useState<AdminUser | null>(null);
    const [isLoading, setIsLoading] = useState(Boolean(token));

    useEffect(() => {
        const onUnauthorized = () => {
            window.localStorage.removeItem(TOKEN_STORAGE_KEY);
            window.sessionStorage.removeItem(PLAYER_CHAT_TOKEN_KEY);
            setToken(null);
            setUser(null);
            setIsLoading(false);
        };

        window.addEventListener('admin:unauthorized', onUnauthorized);

        return () => window.removeEventListener('admin:unauthorized', onUnauthorized);
    }, []);

    useEffect(() => {
        let cancelled = false;

        if (!token) {
            setUser(null);
            setIsLoading(false);

            return () => {
                cancelled = true;
            };
        }

        setIsLoading(true);
        api.get<{ user: AdminUser }>('/admin/check')
            .then(({ data }) => {
                if (!cancelled) {
                    setUser(data.user);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
                    setToken(null);
                    setUser(null);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [token]);

    const login = useCallback(async (userName: string, password: string) => {
        const { data } = await api.post<AuthResponse>('/admin/login', {
            user_name: userName,
            password,
        });

        window.localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        setUser(data.user);
        setToken(data.token);
    }, []);

    const logout = useCallback(async () => {
        try {
            if (window.localStorage.getItem(TOKEN_STORAGE_KEY)) {
                await api.post('/admin/logout');
            }
        } finally {
            window.localStorage.removeItem(TOKEN_STORAGE_KEY);
            window.sessionStorage.removeItem(PLAYER_CHAT_TOKEN_KEY);
            setToken(null);
            setUser(null);
        }
    }, []);

    const value = useMemo(
        () => ({ user, isLoading, login, logout, updateUser: setUser }),
        [user, isLoading, login, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used within AuthProvider.');
    }

    return context;
}
