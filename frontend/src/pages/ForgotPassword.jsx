import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { api } from "../api/axiosInstance";

export default function ForgotPassword() {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();
  const [sent, setSent] = useState(false);

  const onSubmit = async (values) => {
    await api.post("/auth/forgot-password", values);
    setSent(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-2xl font-semibold text-ink">Reset your password</p>
          <p className="mt-1 text-sm text-ink-faint">We'll email you a reset link</p>
        </div>

        <div className="card">
          {sent ? (
            <p className="text-sm text-ink-soft">
              If an account with that email exists, a reset link is on its way. Check your inbox.
            </p>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">Email</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="you@company.com"
                  {...register("email", { required: true })}
                />
              </div>
              <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                {isSubmitting ? "Sending…" : "Send reset link"}
              </button>
            </form>
          )}
          <p className="mt-4 text-center text-sm text-ink-faint">
            <Link to="/login" className="font-medium text-pine-600 hover:text-pine-700">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
