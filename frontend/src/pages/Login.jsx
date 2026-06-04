import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { Boxes, Loader2, ShieldCheck, TrendingUp, Layers } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { apiError } from "../lib/utils.js";

const HIGHLIGHTS = [
  { icon: Layers, title: "Multi-warehouse", text: "Track stock per location in real time" },
  { icon: ShieldCheck, title: "Role-based access", text: "Admin, Manager & Staff permissions" },
  { icon: TrendingUp, title: "Live analytics", text: "Movement trends & low-stock alerts" },
];

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to={from} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(apiError(err, "Invalid username or password"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Left — brand panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-brand-gradient lg:flex">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-10 h-96 w-96 rounded-full bg-accent-500/30 blur-3xl" />
        <div className="relative z-10 flex w-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <Boxes className="h-6 w-6" />
            </div>
            <span className="text-xl font-extrabold tracking-tight">IVM Suite</span>
          </div>

          <div>
            <h1 className="max-w-md text-4xl font-extrabold leading-tight">
              Inventory, perfected for modern commerce.
            </h1>
            <p className="mt-4 max-w-md text-white/80">
              A real-time inventory management platform built to scale with your
              business — and ready to power your storefront.
            </p>

            <div className="mt-10 space-y-4">
              {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold">{title}</p>
                    <p className="text-sm text-white/70">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-white/60">© {new Date().getFullYear()} IVM Suite · Enterprise Edition</p>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-8 lg:hidden">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-glow">
              <Boxes className="h-6 w-6" />
            </div>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight">Sign in to your workspace</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Enter your credentials to access the dashboard.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            )}
            <div>
              <label className="label">Username</label>
              <input
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-primary w-full py-3 text-base" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white/60 p-4 text-xs text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
            <p className="mb-1 font-semibold text-slate-600 dark:text-slate-300">Demo accounts</p>
            <div className="grid grid-cols-3 gap-2">
              <span><b>admin</b><br />admin123</span>
              <span><b>manager</b><br />manager123</span>
              <span><b>staff</b><br />staff123</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}