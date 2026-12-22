import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    Activity,
    ArrowDownRight,
    ArrowUpRight,
    BarChart3,
    CircleHelp,
    CreditCard,
    UsersRound,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import api from '../api/client';
import type { DashboardMetric, DashboardPayload, DashboardPoint } from '../types';

const mockMetrics: DashboardMetric[] = [
    { id: 'revenue', label: 'Total revenue', value: '$48,294', change: '+12.8%', positive: true },
    { id: 'users', label: 'Active users', value: '12,840', change: '+8.2%', positive: true },
    { id: 'sessions', label: 'Total sessions', value: '28,491', change: '+4.6%', positive: true },
    { id: 'conversion', label: 'Conversion rate', value: '3.64%', change: '-1.2%', positive: false },
];

const mockActivity: DashboardPoint[] = [
    { label: 'May 01', current: 31, previous: 24, volume: 39 },
    { label: 'May 04', current: 42, previous: 30, volume: 54 },
    { label: 'May 07', current: 36, previous: 34, volume: 46 },
    { label: 'May 10', current: 57, previous: 39, volume: 66 },
    { label: 'May 13', current: 48, previous: 36, volume: 57 },
    { label: 'May 16', current: 68, previous: 43, volume: 79 },
    { label: 'May 19', current: 61, previous: 49, volume: 71 },
    { label: 'May 22', current: 78, previous: 51, volume: 88 },
    { label: 'May 25', current: 69, previous: 47, volume: 76 },
    { label: 'May 28', current: 87, previous: 58, volume: 96 },
    { label: 'May 30', current: 82, previous: 63, volume: 89 },
];

const mockPayload: DashboardPayload = { metrics: mockMetrics, activity: mockActivity };

const metricIcons = {
    revenue: CreditCard,
    users: UsersRound,
    sessions: Activity,
    conversion: BarChart3,
} as const;

function MetricCard({ metric, index }: { metric: DashboardMetric; index: number }) {
    const Icon = metricIcons[metric.id as keyof typeof metricIcons] ?? BarChart3;

    return (
        <article className="panel metric-card">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted">{metric.label}</p>
                <span className={`metric-icon metric-icon-${index}`}><Icon size={17} /></span>
            </div>
            <div className="mt-5 flex items-end justify-between gap-3">
                <p className="tabular-nums text-[clamp(1.55rem,2.4vw,2rem)] font-semibold tracking-tight text-white">
                    {metric.value}
                </p>
                <span className={`trend-pill ${metric.positive ? 'trend-up' : 'trend-down'}`}>
                    {metric.positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                    {metric.change}
                </span>
            </div>
            <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">vs. previous period</span>
                <span className="text-[11px] text-slate-600">View details ↗</span>
            </div>
        </article>
    );
}

function ChartTooltip({ active, payload, label }: {
    active?: boolean;
    payload?: Array<{ name?: string; value?: number; color?: string }>;
    label?: string;
}) {
    if (!active || !payload?.length) {
        return null;
    }

    return (
        <div className="chart-tooltip">
            <p className="mb-2 text-[11px] text-muted">{label}</p>
            {payload.map((point) => (
                <div className="flex items-center justify-between gap-5 py-0.5" key={point.name}>
                    <span className="flex items-center gap-2 text-xs text-slate-300">
                        <i className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: point.color }} />
                        {point.name === 'current' ? 'This period' : 'Previous period'}
                    </span>
                    <strong className="tabular-nums text-xs text-white">{point.value}k</strong>
                </div>
            ))}
        </div>
    );
}

export default function DashboardPage() {
    const [range, setRange] = useState('30 days');
    const [showPrevious, setShowPrevious] = useState(true);
    const { data, isLoading, isError } = useQuery({
        queryKey: ['admin-dashboard', range],
        queryFn: async (): Promise<{ payload: DashboardPayload; isDemo: boolean }> => {
            try {
                const response = await api.get<DashboardPayload | { data: DashboardPayload }>(
                    '/admin/dashboard',
                    { params: { range } },
                );
                const payload = 'data' in response.data ? response.data.data : response.data;

                if (!payload?.metrics?.length || !payload.activity?.length) {
                    throw new Error('Dashboard response did not match the expected schema.');
                }

                return { payload, isDemo: false };
            } catch (error) {
                if (typeof error === 'object' && error !== null && 'response' in error) {
                    const status = (error as { response?: { status?: number } }).response?.status;
                    if (status === 401) {
                        throw error;
                    }
                }

                return { payload: mockPayload, isDemo: true };
            }
        },
    });
    const metrics = data?.payload.metrics ?? mockMetrics;
    const activity = data?.payload.activity ?? mockActivity;

    return (
        <div className="space-y-5">
            <section className="mb-1 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="eyebrow">PERFORMANCE SNAPSHOT</p>
                    <h2 className="mt-2 text-xl font-semibold tracking-tight text-white">Good morning, welcome back</h2>
                    <p className="mt-1 text-sm text-muted">Here’s how your workspace is performing.</p>
                </div>
                <label className="range-select">
                    <span className="sr-only">Select report date range</span>
                    <select value={range} onChange={(event) => setRange(event.target.value)}>
                        <option value="7 days">Last 7 days</option>
                        <option value="30 days">Last 30 days</option>
                        <option value="90 days">Last 90 days</option>
                    </select>
                </label>
            </section>

            {data?.isDemo && (
                <div className="demo-notice">
                    <CircleHelp size={15} />
                    <span>Preview data is shown because <code>/api/admin/dashboard</code> is not available yet.</span>
                </div>
            )}
            {isError && (
                <div className="demo-notice" role="alert">
                    <CircleHelp size={15} />
                    <span>Live dashboard data could not be loaded.</span>
                </div>
            )}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4" aria-label="Key metrics">
                {isLoading
                    ? Array.from({ length: 4 }, (_, index) => <div className="panel h-36 animate-pulse" key={index} />)
                    : metrics.map((metric, index) => <MetricCard key={metric.id} metric={metric} index={index} />)}
            </section>

            <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)]">
                <article className="panel chart-panel">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm font-semibold text-white">Workspace activity</h2>
                                <button className="text-slate-600 transition hover:text-slate-300" aria-label="Activity chart information">
                                    <CircleHelp size={14} />
                                </button>
                            </div>
                            <p className="mt-1.5 text-xs text-muted">Traffic overview for the selected period</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="legend-item"><i className="legend-dot bg-cyan-400" />This period</span>
                            <button
                                className={`legend-item ${showPrevious ? '' : 'opacity-40'}`}
                                aria-pressed={showPrevious}
                                onClick={() => setShowPrevious((value) => !value)}
                            >
                                <i className="legend-dot bg-violet-400" />Previous
                            </button>
                        </div>
                    </div>
                    <div className="mt-6 h-[280px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={activity} margin={{ top: 8, right: 3, left: -18, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="activityCurrent" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.22} />
                                        <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="activityPrevious" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.13} />
                                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke="rgba(148,163,184,0.09)" vertical={false} />
                                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#718096', fontSize: 10 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#718096', fontSize: 10 }} tickFormatter={(value: number) => `${value}k`} />
                                <Tooltip content={<ChartTooltip />} />
                                {showPrevious && (
                                    <Area
                                        type="monotone"
                                        dataKey="previous"
                                        name="previous"
                                        stroke="#8b5cf6"
                                        strokeWidth={2}
                                        strokeDasharray="5 5"
                                        fill="url(#activityPrevious)"
                                        activeDot={{ r: 4, strokeWidth: 0 }}
                                    />
                                )}
                                <Area
                                    type="monotone"
                                    dataKey="current"
                                    name="current"
                                    stroke="#22d3ee"
                                    strokeWidth={2.5}
                                    fill="url(#activityCurrent)"
                                    activeDot={{ r: 5, stroke: '#0b1128', strokeWidth: 3 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </article>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-1">
                    <article className="panel chart-panel">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-semibold text-white">Daily engagement</p>
                                <p className="mt-1.5 text-xs text-muted">Activity across the month</p>
                            </div>
                            <span className="metric-icon metric-icon-1"><BarChart3 size={17} /></span>
                        </div>
                        <div className="mt-4 flex items-baseline gap-2">
                            <p className="tabular-nums text-2xl font-semibold text-white">8,492</p>
                            <span className="text-xs font-medium text-emerald-300">+6.4%</span>
                        </div>
                        <div className="mt-3 h-[118px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={activity.slice(-8)} barCategoryGap="28%">
                                    <defs>
                                        <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.95} />
                                            <stop offset="100%" stopColor="#6366f1" stopOpacity={0.28} />
                                        </linearGradient>
                                    </defs>
                                    <Tooltip cursor={{ fill: 'rgba(255,255,255,0.035)' }} content={<ChartTooltip />} />
                                    <Bar dataKey="volume" name="current" fill="url(#barGradient)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </article>
                    <article className="panel chart-panel">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-semibold text-white">Returning visitors</p>
                                <p className="mt-1.5 text-xs text-muted">Audience retention trend</p>
                            </div>
                            <span className="trend-pill trend-up"><ArrowUpRight size={13} /> 9.3%</span>
                        </div>
                        <div className="mt-3 flex items-end justify-between">
                            <p className="tabular-nums text-2xl font-semibold text-white">64.8<span className="ml-1 text-sm font-medium text-muted">%</span></p>
                            <p className="pb-1 text-[11px] text-slate-500">vs. last month</p>
                        </div>
                        <div className="mt-2 h-[96px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={activity.slice(-8)} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="retentionGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#a855f7" stopOpacity={0.22} />
                                            <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <Area dataKey="previous" type="monotone" stroke="#a855f7" strokeWidth={2} fill="url(#retentionGradient)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </article>
                </div>
            </section>
        </div>
    );
}
