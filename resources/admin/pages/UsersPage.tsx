import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';

interface UserRecord {
    id: number;
    name: string | null;
    email: string | null;
    user_name: string;
    type: string | null;
    roles: string[];
}

export default function UsersPage() {
    const [search, setSearch] = useState('');
    const [role, setRole] = useState('');

    const usersQuery = useQuery({
        queryKey: ['admin-users', role],
        queryFn: async () => {
            const response = await api.get<{ data: UserRecord[] }>('/admin/users', {
                params: { role: role.trim() || undefined },
            });
            return response.data.data;
        },
    });

    const users = useMemo(() => {
        const needle = search.trim().toLowerCase();
        if (!needle) {
            return usersQuery.data ?? [];
        }

        return (usersQuery.data ?? []).filter((user) =>
            [user.name, user.email, user.user_name, user.type, ...user.roles]
                .some((value) => value?.toLowerCase().includes(needle)),
        );
    }, [search, usersQuery.data]);

    return (
        <section className="panel overflow-hidden">
            <div className="border-b border-white/10 p-5 sm:p-6">
                <h2 className="text-base font-semibold text-white">Users</h2>
                <p className="mt-1 text-sm text-muted">Browse user records and filter by an existing role. This API is read-only.</p>
            </div>
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="search-field">
                        <Search size={16} />
                        <input
                            aria-label="Search users"
                            placeholder="Search users..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </label>
                    <input
                        className="form-input !min-h-[37px] !w-auto !py-0 text-xs"
                        aria-label="Filter users by role"
                        placeholder="Role title (optional)"
                        value={role}
                        onChange={(event) => setRole(event.target.value)}
                    />
                </div>
                <span className="text-xs text-muted">
                    {usersQuery.data ? `${usersQuery.data.length} users` : 'Loading users…'}
                </span>
            </div>
            {usersQuery.isError ? (
                <div className="m-5 rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">
                    Could not load users: {getApiErrorMessage(usersQuery.error)}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead>
                            <tr><th>Name</th><th>Username</th><th>Email</th><th>Type</th><th>Roles</th></tr>
                        </thead>
                        <tbody>
                            {usersQuery.isLoading ? (
                                Array.from({ length: 5 }, (_, index) => (
                                    <tr key={index}>
                                        {Array.from({ length: 5 }, (_, column) => (
                                            <td key={column}><div className="skeleton h-4 w-3/4" /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : users.length ? (
                                users.map((user) => (
                                    <tr key={user.id}>
                                        <td className="font-medium text-slate-200">{user.name || '—'}</td>
                                        <td>{user.user_name}</td>
                                        <td>{user.email || '—'}</td>
                                        <td><span className="status-pill">{user.type || 'Unknown'}</span></td>
                                        <td>{user.roles.length ? user.roles.join(', ') : '—'}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td className="py-12 text-center text-sm text-muted" colSpan={5}>No users found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
