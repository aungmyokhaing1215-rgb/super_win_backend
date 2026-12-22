import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api, { getApiErrorMessage } from '../api/client';

const viewableType = 'App\\Models\\Post';

interface ViewStats {
    total_views: number;
    unique_ips: number;
    recent_views_24h: number;
}

interface ViewRecord {
    id: number;
    ip_address: string | null;
    user_agent: string | null;
    created_at: string;
}

interface ViewsResponse {
    data: ViewRecord[];
    stats: ViewStats;
}

const emptyStats: ViewStats = {
    total_views: 0,
    unique_ips: 0,
    recent_views_24h: 0,
};

export default function ViewsPage() {
    const [postId, setPostId] = useState('');
    const validPostId = /^\d+$/.test(postId) && Number(postId) > 0;
    const queryParams = {
        viewable_type: viewableType,
        viewable_id: Number(postId),
    };

    const viewsQuery = useQuery({
        queryKey: ['admin-view-records', viewableType, postId],
        enabled: validPostId,
        queryFn: async () => {
            const response = await api.get<ViewsResponse>('/admin/views', {
                params: { ...queryParams, limit: 100 },
            });
            return response.data;
        },
    });

    const statsQuery = useQuery({
        queryKey: ['admin-view-stats', viewableType, postId],
        enabled: validPostId,
        queryFn: async () => {
            const response = await api.get<{ data: ViewStats }>('/admin/views/stats', {
                params: queryParams,
            });
            return response.data.data;
        },
    });

    const stats = statsQuery.data ?? viewsQuery.data?.stats ?? emptyStats;

    return (
        <div className="space-y-5">
            <section className="panel p-5 sm:p-6">
                <h2 className="text-base font-semibold text-white">View analytics</h2>
                <p className="mt-1 text-sm text-muted">
                    Inspect view counts and the latest recorded requests for a post.
                </p>
                <label className="form-label mt-5 max-w-sm">
                    <span>Post ID</span>
                    <input
                        className="form-input"
                        type="number"
                        min="1"
                        inputMode="numeric"
                        value={postId}
                        onChange={(event) => setPostId(event.target.value)}
                        placeholder="Enter a post ID"
                    />
                </label>
                <p className="mt-3 text-xs text-muted">
                    This endpoint currently records <code className="text-sky-200">App\Models\Post</code> views only.
                    IP addresses and user agents are personal data; view them only for an authorized purpose.
                </p>
            </section>

            {viewsQuery.isError || statsQuery.isError ? (
                <div className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">
                    Could not load view analytics: {getApiErrorMessage(viewsQuery.error ?? statsQuery.error)}
                </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-3">
                {[
                    { label: 'Total views', value: stats.total_views },
                    { label: 'Unique IPs', value: stats.unique_ips },
                    { label: 'Last 24 hours', value: stats.recent_views_24h },
                ].map((metric) => (
                    <div className="panel p-5" key={metric.label}>
                        <p className="text-xs text-muted">{metric.label}</p>
                        <p className="mt-3 text-2xl font-semibold tabular-nums text-white">
                            {validPostId && (viewsQuery.isLoading || statsQuery.isLoading) ? '…' : metric.value.toLocaleString()}
                        </p>
                    </div>
                ))}
            </div>

            <section className="panel overflow-hidden">
                <div className="border-b border-white/10 p-5 sm:p-6">
                    <h3 className="text-sm font-semibold text-white">Recent requests</h3>
                    <p className="mt-1 text-xs text-muted">Showing up to 100 records returned by the API.</p>
                </div>
                {!validPostId ? (
                    <p className="p-6 text-sm text-muted">Enter a post ID to load its view history.</p>
                ) : viewsQuery.isLoading ? (
                    <div className="space-y-3 p-6">
                        <div className="skeleton h-5 w-full" />
                        <div className="skeleton h-5 w-4/5" />
                        <div className="skeleton h-5 w-3/4" />
                    </div>
                ) : viewsQuery.data?.data.length ? (
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead><tr><th>IP address</th><th>User agent</th><th>Viewed at</th></tr></thead>
                            <tbody>
                                {viewsQuery.data.data.map((view) => (
                                    <tr key={view.id}>
                                        <td className="font-mono">{view.ip_address || '—'}</td>
                                        <td><span className="line-clamp-2">{view.user_agent || '—'}</span></td>
                                        <td>{new Date(view.created_at).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="p-6 text-sm text-muted">No view records found for this post.</p>
                )}
            </section>
        </div>
    );
}
