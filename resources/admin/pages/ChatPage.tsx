import { useCallback, useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, MessageCircle, Send, UserRound } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import playerChatApi, { PLAYER_CHAT_TOKEN_KEY, playerAuthHeaders } from '../api/playerChatClient';
import { useToast } from '../components/ToastProvider';

interface ChatUser {
    id: number;
    name: string | null;
    user_name: string;
    phone: string | null;
    email: string | null;
    profile: string | null;
    unread_count: number;
    last_message: {
        message: string;
        created_at: string;
        sender_type: string;
    } | null;
}

interface ChatUsersResponse {
    data: ChatUser[];
    pagination: {
        current_page: number;
        last_page: number;
        total: number;
    };
}

interface ChatMessage {
    id: number;
    sender_id: number;
    sender_type: 'agent' | 'player' | string;
    message: string;
    created_at: string;
    read_at: string | null;
    sender?: {
        id: number;
        name: string;
        user_name: string;
    };
}

interface ChatMessagesResponse {
    data: ChatMessage[];
    meta?: {
        current_page: number;
        last_page: number;
    };
}

interface PublicUser {
    id: number;
    name: string;
    phone: string;
    user_name: string;
    email: string | null;
    type: string;
}

interface PublicLoginResponse {
    token: string;
    user: PublicUser;
}

interface PublicProfileResponse {
    user: PublicUser;
}

const pageSize = 20;

function MessageThread({
    messages,
    currentSide,
    isLoading,
    emptyMessage,
}: {
    messages: ChatMessage[];
    currentSide: 'agent' | 'player';
    isLoading: boolean;
    emptyMessage: string;
}) {
    if (isLoading) {
        return (
            <div className="space-y-3 p-5">
                <div className="skeleton h-12 w-3/4" />
                <div className="skeleton ml-auto h-12 w-2/3" />
                <div className="skeleton h-12 w-1/2" />
            </div>
        );
    }

    if (!messages.length) {
        return <p className="p-6 text-center text-sm text-muted">{emptyMessage}</p>;
    }

    return (
        <div className="space-y-3 p-4" aria-live="polite">
            {[...messages].reverse().map((message) => {
                const isMine = message.sender_type === currentSide;
                return (
                    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`} key={message.id}>
                        <article className={`max-w-[85%] rounded-2xl px-4 py-3 ${isMine
                            ? 'rounded-br-md bg-cyan-500/15 text-cyan-50'
                            : 'rounded-bl-md border border-white/10 bg-white/[0.035] text-slate-200'}`}
                        >
                            {!isMine && message.sender?.name && (
                                <p className="mb-1 text-[10px] font-medium text-sky-200">{message.sender.name}</p>
                            )}
                            <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.message}</p>
                            <time className="mt-2 block text-right text-[10px] text-muted">
                                {new Date(message.created_at).toLocaleString()}
                            </time>
                        </article>
                    </div>
                );
            })}
        </div>
    );
}

export default function ChatPage() {
    const [activeTab, setActiveTab] = useState<'admin' | 'player'>('admin');
    const [adminPage, setAdminPage] = useState(1);
    const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null);
    const [adminDraft, setAdminDraft] = useState('');
    const [playerToken, setPlayerToken] = useState(() => window.sessionStorage.getItem(PLAYER_CHAT_TOKEN_KEY));
    const [playerUser, setPlayerUser] = useState<PublicUser | null>(null);
    const [playerProfileLoading, setPlayerProfileLoading] = useState(Boolean(playerToken));
    const [playerError, setPlayerError] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [playerDraft, setPlayerDraft] = useState('');
    const [loginError, setLoginError] = useState('');
    const [loginPending, setLoginPending] = useState(false);
    const [playerLogoutPending, setPlayerLogoutPending] = useState(false);
    const queryClient = useQueryClient();
    const { notify } = useToast();

    const clearPlayerSession = useCallback(() => {
        window.sessionStorage.removeItem(PLAYER_CHAT_TOKEN_KEY);
        setPlayerToken(null);
        setPlayerUser(null);
        setPlayerError('');
        setPlayerDraft('');
        void queryClient.removeQueries({ queryKey: ['player-chat-messages'] });
    }, [queryClient]);

    useEffect(() => {
        if (!playerToken) {
            setPlayerUser(null);
            setPlayerProfileLoading(false);
            return;
        }

        let cancelled = false;
        setPlayerProfileLoading(true);
        setPlayerError('');
        playerChatApi.get<PublicProfileResponse>('/public/profile', {
            headers: playerAuthHeaders(playerToken),
        }).then(({ data }) => {
            if (data.user.type !== 'user') {
                throw new Error('This token is not for a public user.');
            }
            if (!cancelled) {
                setPlayerUser(data.user);
            }
        }).catch((error: unknown) => {
            if (cancelled) {
                return;
            }
            if (axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) {
                clearPlayerSession();
            } else {
                setPlayerError(getApiErrorMessage(error));
            }
        }).finally(() => {
            if (!cancelled) {
                setPlayerProfileLoading(false);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [clearPlayerSession, playerToken]);

    const usersQuery = useQuery({
        queryKey: ['admin-chat-users', adminPage],
        queryFn: async () => {
            const response = await api.get<ChatUsersResponse>('/admin/chat/users', {
                params: { page: adminPage, per_page: pageSize },
            });
            return response.data;
        },
    });

    useEffect(() => {
        if (!selectedUser && usersQuery.data?.data.length) {
            setSelectedUser(usersQuery.data.data[0]);
        }
    }, [selectedUser, usersQuery.data]);

    const adminMessagesQuery = useQuery({
        queryKey: ['admin-chat-messages', selectedUser?.id],
        enabled: Boolean(selectedUser),
        queryFn: async () => {
            if (!selectedUser) {
                throw new Error('Select a user to open the conversation.');
            }
            const response = await api.get<ChatMessagesResponse>(
                `/admin/chat/users/${selectedUser.id}/messages`,
                { params: { per_page: 50 } },
            );
            return response.data.data ?? [];
        },
    });

    const sendAdminMessage = useMutation({
        mutationFn: ({ userId, message }: { userId: number; message: string }) =>
            api.post(`/admin/chat/users/${userId}/messages`, { message }),
        onSuccess: () => {
            setAdminDraft('');
            void queryClient.invalidateQueries({ queryKey: ['admin-chat-messages', selectedUser?.id] });
            void queryClient.invalidateQueries({ queryKey: ['admin-chat-users'] });
        },
        onError: (error) => notify(getApiErrorMessage(error), 'error'),
    });

    const playerMessagesQuery = useQuery({
        queryKey: ['player-chat-messages', playerToken, playerUser?.id],
        enabled: Boolean(playerToken && playerUser),
        queryFn: async () => {
            if (!playerToken) {
                throw new Error('Sign in as a public user to load chat.');
            }
            try {
                const response = await playerChatApi.get<ChatMessagesResponse>('/public/chat/messages', {
                    headers: playerAuthHeaders(playerToken),
                    params: { per_page: 50 },
                });
                return response.data.data ?? [];
            } catch (error) {
                if (axios.isAxiosError(error) && error.response?.status === 401) {
                    clearPlayerSession();
                }
                throw error;
            }
        },
    });

    const sendPlayerMessage = useMutation({
        mutationFn: async (message: string) => {
            if (!playerToken) {
                throw new Error('Sign in as a public user to send a message.');
            }
            return playerChatApi.post('/public/chat/messages', { message }, {
                headers: playerAuthHeaders(playerToken),
            });
        },
        onSuccess: () => {
            setPlayerDraft('');
            void queryClient.invalidateQueries({ queryKey: ['player-chat-messages', playerToken] });
        },
        onError: (error) => notify(getApiErrorMessage(error), 'error'),
    });

    const signInAsPlayer = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setLoginError('');
        setLoginPending(true);
        try {
            const response = await playerChatApi.post<PublicLoginResponse>('/public/login', {
                phone: phone.trim(),
                password,
            });
            if (response.data.user.type !== 'user') {
                throw new Error('The login did not return a public user account.');
            }
            window.sessionStorage.setItem(PLAYER_CHAT_TOKEN_KEY, response.data.token);
            setPlayerToken(response.data.token);
            setPlayerUser(response.data.user);
            setPassword('');
            setPlayerError('');
            notify(`Player chat connected for ${response.data.user.name}.`);
        } catch (error) {
            setLoginError(getApiErrorMessage(error));
        } finally {
            setLoginPending(false);
        }
    };

    const signOutPlayer = async () => {
        if (!playerToken) {
            clearPlayerSession();
            return;
        }

        setPlayerLogoutPending(true);
        try {
            await playerChatApi.post('/public/logout', null, {
                headers: playerAuthHeaders(playerToken),
            });
        } catch (error) {
            if (!axios.isAxiosError(error) || error.response?.status !== 401) {
                notify(getApiErrorMessage(error), 'error');
            }
        } finally {
            clearPlayerSession();
            setPlayerLogoutPending(false);
        }
    };

    const submitAdminMessage = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const message = adminDraft.trim();
        if (selectedUser && message) {
            sendAdminMessage.mutate({ userId: selectedUser.id, message });
        }
    };

    const submitPlayerMessage = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const message = playerDraft.trim();
        if (message) {
            sendPlayerMessage.mutate(message);
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
                <button
                    className={`button-secondary ${activeTab === 'admin' ? 'border-sky-400/30 bg-sky-400/10 text-sky-100' : ''}`}
                    onClick={() => setActiveTab('admin')}
                >
                    <MessageCircle size={15} /> Admin inbox
                </button>
                <button
                    className={`button-secondary ${activeTab === 'player' ? 'border-sky-400/30 bg-sky-400/10 text-sky-100' : ''}`}
                    onClick={() => setActiveTab('player')}
                >
                    <UserRound size={15} /> Player-side session
                </button>
            </div>

            {activeTab === 'admin' ? (
                <section className="panel overflow-hidden">
                    <div className="border-b border-white/10 p-5 sm:p-6">
                        <h2 className="text-base font-semibold text-white">Assigned user conversations</h2>
                        <p className="mt-1 text-sm text-muted">Admin messages use the protected `/api/admin/chat/*` endpoints.</p>
                    </div>
                    {usersQuery.isError ? (
                        <div className="m-5 rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">
                            Could not load conversations: {getApiErrorMessage(usersQuery.error)}
                        </div>
                    ) : (
                        <div className="grid min-h-[520px] lg:grid-cols-[280px_minmax(0,1fr)]">
                            <aside className="border-b border-white/10 lg:border-b-0 lg:border-r">
                                <div className="max-h-[560px] overflow-y-auto">
                                    {usersQuery.isLoading ? (
                                        <div className="space-y-3 p-4">
                                            <div className="skeleton h-14 w-full" />
                                            <div className="skeleton h-14 w-full" />
                                            <div className="skeleton h-14 w-full" />
                                        </div>
                                    ) : usersQuery.data?.data.length ? (
                                        usersQuery.data.data.map((user) => (
                                            <button
                                                className={`w-full border-b border-white/[0.05] p-4 text-left transition hover:bg-white/[0.03] ${selectedUser?.id === user.id ? 'bg-sky-400/[0.07]' : ''}`}
                                                key={user.id}
                                                onClick={() => setSelectedUser(user)}
                                            >
                                                <span className="flex items-center justify-between gap-3">
                                                    <span className="truncate text-sm font-medium text-slate-100">{user.name || user.user_name}</span>
                                                    {user.unread_count > 0 && <span className="status-pill">{user.unread_count}</span>}
                                                </span>
                                                <span className="mt-1 block truncate text-[11px] text-muted">
                                                    {user.last_message?.message || user.phone || user.user_name}
                                                </span>
                                            </button>
                                        ))
                                    ) : (
                                        <p className="p-5 text-sm text-muted">No users are assigned to this admin.</p>
                                    )}
                                </div>
                                {usersQuery.data && usersQuery.data.pagination.last_page > 1 && (
                                    <div className="flex items-center justify-between border-t border-white/10 p-3">
                                        <button className="button-secondary" disabled={adminPage <= 1} onClick={() => setAdminPage((value) => Math.max(1, value - 1))}>Previous</button>
                                        <span className="text-[11px] text-muted">{usersQuery.data.pagination.current_page} / {usersQuery.data.pagination.last_page}</span>
                                        <button className="button-secondary" disabled={adminPage >= usersQuery.data.pagination.last_page} onClick={() => setAdminPage((value) => value + 1)}>Next</button>
                                    </div>
                                )}
                            </aside>
                            <div className="flex min-h-[520px] min-w-0 flex-col">
                                <div className="border-b border-white/10 px-5 py-4">
                                    <p className="text-sm font-semibold text-white">{selectedUser?.name || selectedUser?.user_name || 'Select a conversation'}</p>
                                    {selectedUser?.phone && <p className="mt-1 text-xs text-muted">{selectedUser.phone}</p>}
                                </div>
                                <div className="min-h-0 flex-1 overflow-y-auto">
                                    {adminMessagesQuery.isError ? (
                                        <p className="p-5 text-sm text-rose-200">Could not load messages: {getApiErrorMessage(adminMessagesQuery.error)}</p>
                                    ) : (
                                        <MessageThread
                                            messages={adminMessagesQuery.data ?? []}
                                            currentSide="agent"
                                            isLoading={adminMessagesQuery.isLoading}
                                            emptyMessage={selectedUser ? 'No messages in this conversation yet.' : 'Select an assigned user to view messages.'}
                                        />
                                    )}
                                </div>
                                <form className="flex gap-2 border-t border-white/10 p-4" onSubmit={submitAdminMessage}>
                                    <input
                                        className="form-input"
                                        aria-label="Message to selected user"
                                        placeholder={selectedUser ? 'Write a message…' : 'Select a user first'}
                                        maxLength={2000}
                                        value={adminDraft}
                                        disabled={!selectedUser}
                                        onChange={(event) => setAdminDraft(event.target.value)}
                                    />
                                    <button
                                        className="button-primary"
                                        type="submit"
                                        disabled={!selectedUser || !adminDraft.trim() || sendAdminMessage.isPending}
                                        aria-label="Send admin message"
                                    >
                                        <Send size={16} />
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}
                </section>
            ) : (
                <section className="panel overflow-hidden">
                    <div className="border-b border-white/10 p-5 sm:p-6">
                        <h2 className="text-base font-semibold text-white">Player-side chat</h2>
                        <p className="mt-1 text-sm text-muted">
                            This uses the public user's own authentication and `/api/public/chat/messages`, never the admin token.
                        </p>
                    </div>
                    <div className="grid gap-6 p-5 lg:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.2fr)] sm:p-6">
                        <div>
                            {playerUser ? (
                                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4">
                                    <p className="text-sm font-medium text-emerald-100">Player session connected</p>
                                    <p className="mt-2 text-sm text-slate-200">{playerUser.name}</p>
                                    <p className="mt-1 text-xs text-muted">{playerUser.phone} · {playerUser.user_name}</p>
                                    <p className="mt-3 text-[11px] leading-5 text-muted">
                                        The separate player token is held in this browser tab's session storage and is not shared with admin API requests.
                                    </p>
                                    <button className="button-secondary mt-4" onClick={() => void signOutPlayer()} disabled={playerLogoutPending}>
                                        <LogOut size={15} /> {playerLogoutPending ? 'Signing out…' : 'Sign out player'}
                                    </button>
                                </div>
                            ) : playerProfileLoading ? (
                                <div className="space-y-3">
                                    <div className="skeleton h-6 w-1/2" />
                                    <div className="skeleton h-12 w-full" />
                                    <div className="skeleton h-12 w-full" />
                                </div>
                            ) : (
                                <form className="space-y-4" onSubmit={(event) => void signInAsPlayer(event)}>
                                    <p className="text-sm leading-6 text-muted">
                                        Sign in using a public user's phone number and password. Only use an account you are authorized to access.
                                    </p>
                                    <label className="form-label">
                                        <span>Player phone</span>
                                        <input
                                            className="form-input"
                                            type="tel"
                                            autoComplete="off"
                                            required
                                            value={phone}
                                            onChange={(event) => setPhone(event.target.value)}
                                        />
                                    </label>
                                    <label className="form-label">
                                        <span>Player password</span>
                                        <input
                                            className="form-input"
                                            type="password"
                                            autoComplete="new-password"
                                            required
                                            value={password}
                                            onChange={(event) => setPassword(event.target.value)}
                                        />
                                    </label>
                                    {loginError && <p className="form-error" role="alert">{loginError}</p>}
                                    {playerError && <p className="form-error" role="alert">{playerError}</p>}
                                    <button className="button-primary" type="submit" disabled={loginPending}>
                                        {loginPending ? 'Signing in…' : 'Connect player chat'}
                                    </button>
                                </form>
                            )}
                            <p className="mt-5 text-[11px] leading-5 text-muted">
                                Player sign-out revokes this token through `/api/public/logout` and clears it from this tab.
                            </p>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-white/10 bg-black/10">
                            <div className="border-b border-white/10 px-4 py-3">
                                <p className="text-sm font-medium text-slate-100">Conversation with support</p>
                                {playerUser && <p className="mt-1 text-[11px] text-muted">Signed in as {playerUser.name}</p>}
                            </div>
                            <div className="max-h-[420px] min-h-40 overflow-y-auto">
                                {playerMessagesQuery.isError ? (
                                    <p className="p-5 text-sm text-rose-200">Could not load player messages: {getApiErrorMessage(playerMessagesQuery.error)}</p>
                                ) : (
                                    <MessageThread
                                        messages={playerMessagesQuery.data ?? []}
                                        currentSide="player"
                                        isLoading={playerMessagesQuery.isLoading && Boolean(playerUser)}
                                        emptyMessage={playerUser ? 'No messages in this conversation yet.' : 'Sign in as a public user to view this conversation.'}
                                    />
                                )}
                            </div>
                            <form className="flex gap-2 border-t border-white/10 p-3" onSubmit={submitPlayerMessage}>
                                <input
                                    className="form-input"
                                    aria-label="Player chat message"
                                    placeholder={playerUser ? 'Write a message…' : 'Connect a player session first'}
                                    maxLength={2000}
                                    value={playerDraft}
                                    disabled={!playerUser}
                                    onChange={(event) => setPlayerDraft(event.target.value)}
                                />
                                <button
                                    className="button-primary"
                                    type="submit"
                                    disabled={!playerUser || !playerDraft.trim() || sendPlayerMessage.isPending}
                                    aria-label="Send player message"
                                >
                                    <Send size={16} />
                                </button>
                            </form>
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}
