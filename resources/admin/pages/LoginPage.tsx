import { useState, type FormEvent } from 'react';
import { Activity, ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getApiErrorMessage } from '../api/client';

export default function LoginPage() {
    const { user, isLoading, login } = useAuth();
    const [userName, setUserName] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const returnTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/admin';

    if (isLoading) {
        return <div className="grid min-h-screen place-items-center bg-canvas"><div className="skeleton h-8 w-40" /></div>;
    }

    if (user) {
        return <Navigate to={returnTo} replace />;
    }

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            await login(userName.trim(), password);
            navigate(returnTo, { replace: true });
        } catch (loginError) {
            setError(getApiErrorMessage(loginError));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="login-page">
            <div className="login-glow login-glow-cyan" />
            <div className="login-glow login-glow-violet" />
            <section className="login-card">
                <div className="flex items-center gap-3">
                    <div className="brand-mark brand-mark-large"><Activity size={20} /></div>
                    <div>
                        <p className="text-sm font-semibold tracking-wide text-white">SuperWin</p>
                        <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted">Admin console</p>
                    </div>
                </div>
                <div className="mt-10">
                    <p className="eyebrow">WELCOME BACK</p>
                    <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white">Sign in to your workspace</h1>
                    <p className="mt-2 text-sm leading-6 text-muted">Use your administrator credentials to continue.</p>
                </div>
                <form className="mt-8 space-y-5" onSubmit={submit}>
                    <label className="form-label">
                        <span>Username</span>
                        <span className="form-input-wrap">
                            <UserRound size={17} />
                            <input
                                className="form-input form-input-icon"
                                autoComplete="username"
                                required
                                value={userName}
                                onChange={(event) => setUserName(event.target.value)}
                                placeholder="Enter your username"
                            />
                        </span>
                    </label>
                    <label className="form-label">
                        <span>Password</span>
                        <span className="form-input-wrap">
                            <LockKeyhole size={17} />
                            <input
                                className="form-input form-input-icon"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="Enter your password"
                            />
                            <button
                                className="password-toggle"
                                type="button"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword((show) => !show)}
                            >
                                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                            </button>
                        </span>
                    </label>
                    {error && <p className="form-error" role="alert">{error}</p>}
                    <button className="button-primary w-full justify-center py-3" type="submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Signing in…' : 'Sign in'}
                        {!isSubmitting && <ArrowRight size={16} />}
                    </button>
                </form>
                <div className="mt-8 border-t border-white/[0.08] pt-5 text-center text-[11px] text-slate-600">
                    Protected admin access · Super administrators only
                </div>
            </section>
        </main>
    );
}
