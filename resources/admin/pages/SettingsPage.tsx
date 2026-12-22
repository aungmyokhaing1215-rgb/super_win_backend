import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, KeyRound, Palette, UserRound } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useToast } from '../components/ToastProvider';
import type { AdminUser } from '../types';

export default function SettingsPage() {
    const { user, updateUser } = useAuth();
    const { notify } = useToast();
    const queryClient = useQueryClient();
    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [phone, setPhone] = useState(user?.phone ?? '');
    const [accent, setAccent] = useState(() => window.localStorage.getItem('admin_accent') ?? 'cyan');
    const { data: profile, isLoading } = useQuery({
        queryKey: ['admin-profile'],
        queryFn: async () => (await api.get<{ user: AdminUser }>('/admin/profile')).data.user,
    });

    useEffect(() => {
        if (profile) {
            setName(profile.name);
            setEmail(profile.email ?? '');
            setPhone(profile.phone ?? '');
        }
    }, [profile]);

    useEffect(() => {
        document.documentElement.dataset.accent = accent;
        window.localStorage.setItem('admin_accent', accent);
    }, [accent]);

    const saveMutation = useMutation({
        mutationFn: () => api.put<{ user: AdminUser }>('/admin/profile', { name, email, phone }),
        onSuccess: ({ data }) => {
            updateUser({ ...user!, ...data.user });
            void queryClient.invalidateQueries({ queryKey: ['admin-profile'] });
            notify('Profile settings saved.');
        },
        onError: (error) => notify(getApiErrorMessage(error), 'error'),
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        saveMutation.mutate();
    };

    return (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
            <section className="panel p-5 sm:p-7">
                <div className="flex items-center gap-3">
                    <span className="section-icon"><UserRound size={17} /></span>
                    <div>
                        <h2 className="text-sm font-semibold text-white">Profile information</h2>
                        <p className="mt-1 text-xs text-muted">Update the details associated with your admin account.</p>
                    </div>
                </div>
                {isLoading ? (
                    <div className="mt-7 space-y-4">
                        <div className="skeleton h-11 w-full" />
                        <div className="skeleton h-11 w-full" />
                    </div>
                ) : (
                    <form className="mt-7 space-y-5" onSubmit={submit}>
                        <label className="form-label">
                            <span>Full name</span>
                            <input className="form-input" required value={name} onChange={(event) => setName(event.target.value)} />
                        </label>
                        <label className="form-label">
                            <span>Email address</span>
                            <input className="form-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
                        </label>
                        <label className="form-label">
                            <span>Phone number</span>
                            <input className="form-input" value={phone} onChange={(event) => setPhone(event.target.value)} />
                        </label>
                        <div className="flex justify-end pt-1">
                            <button className="button-primary" disabled={saveMutation.isPending}>
                                <Check size={16} />
                                {saveMutation.isPending ? 'Saving…' : 'Save profile'}
                            </button>
                        </div>
                    </form>
                )}
            </section>

            <div className="space-y-5">
                <section className="panel p-5 sm:p-6">
                    <div className="flex items-center gap-3">
                        <span className="section-icon"><Palette size={17} /></span>
                        <div>
                            <h2 className="text-sm font-semibold text-white">Appearance</h2>
                            <p className="mt-1 text-xs text-muted">Choose your dashboard accent.</p>
                        </div>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                        {[
                            { id: 'cyan', label: 'Arctic cyan', color: '#22d3ee' },
                            { id: 'violet', label: 'Electric violet', color: '#a78bfa' },
                        ].map((choice) => (
                            <button
                                className={`accent-choice ${accent === choice.id ? 'accent-choice-active' : ''}`}
                                key={choice.id}
                                onClick={() => setAccent(choice.id)}
                                aria-pressed={accent === choice.id}
                            >
                                <i style={{ background: choice.color }} />
                                {choice.label}
                                {accent === choice.id && <Check size={14} className="ml-auto" />}
                            </button>
                        ))}
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4">
                        <div>
                            <p className="text-xs font-medium text-slate-200">Theme mode</p>
                            <p className="mt-1 text-[11px] text-muted">Midnight dark</p>
                        </div>
                        <span className="status-pill">Active</span>
                    </div>
                </section>

                <section className="panel p-5 sm:p-6">
                    <div className="flex items-center gap-3">
                        <span className="section-icon"><KeyRound size={17} /></span>
                        <div>
                            <h2 className="text-sm font-semibold text-white">API connection</h2>
                            <p className="mt-1 text-xs text-muted">Current admin API configuration.</p>
                        </div>
                    </div>
                    <div className="mt-5">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Base URL</p>
                        <code className="mt-2 block break-all rounded-lg border border-white/[0.07] bg-black/20 px-3 py-2.5 text-xs text-cyan-200">
                            {import.meta.env.VITE_API_BASE_URL || `${window.location.origin}/api`}
                        </code>
                        <p className="mt-3 text-[11px] leading-5 text-slate-500">
                            Set <code className="text-slate-400">VITE_API_BASE_URL</code> to override the default API origin.
                        </p>
                    </div>
                </section>
            </div>
        </div>
    );
}
