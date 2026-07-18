import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState(null);

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      const user = await login(values.email, values.password, values.rememberMe);
      toast.success(`Welcome back, ${user.name}`);
      navigate(location.state?.from || "/", { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.message || "Unable to log in. Please try again.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-2xl font-semibold text-ink">Pipeline</p>
          <p className="mt-1 text-sm text-ink-faint">Sign in to manage your leads</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
          {serverError && (
            <div className="rounded-card bg-danger-500/10 px-3 py-2 text-sm text-danger-500">{serverError}</div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Email</label>
            <input
              type="email"
              className="input-field"
              placeholder="you@company.com"
              {...register("email", { required: "Email is required" })}
            />
            {errors.email && <p className="mt-1 text-xs text-danger-500">{errors.email.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="••••••••"
              {...register("password", { required: "Password is required" })}
            />
            {errors.password && <p className="mt-1 text-xs text-danger-500">{errors.password.message}</p>}
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 text-ink-soft">
              <input type="checkbox" className="rounded border-ink/20" {...register("rememberMe")} />
              Remember me
            </label>
            <Link to="/forgot-password" className="font-medium text-pine-600 hover:text-pine-700">
              Forgot password?
            </Link>
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
