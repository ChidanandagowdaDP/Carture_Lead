import { useState } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { api } from "../api/axiosInstance";

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  const [serverError, setServerError] = useState(null);

  const password = watch("password");

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await api.post(`/auth/reset-password/${token}`, { password: values.password });
      toast.success("Password reset. Please log in.");
      navigate("/login");
    } catch (err) {
      setServerError(err.response?.data?.message || "This reset link is invalid or has expired.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-2xl font-semibold text-ink">Set a new password</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
          {serverError && (
            <div className="rounded-card bg-danger-500/10 px-3 py-2 text-sm text-danger-500">{serverError}</div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">New password</label>
            <input
              type="password"
              className="input-field"
              {...register("password", { required: true, minLength: 8 })}
            />
            {errors.password && <p className="mt-1 text-xs text-danger-500">At least 8 characters, include a number.</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Confirm password</label>
            <input
              type="password"
              className="input-field"
              {...register("confirmPassword", {
                required: "Please confirm your password",
                validate: (value) => value === password || "Passwords do not match",
              })}
            />
            {errors.confirmPassword && <p className="mt-1 text-xs text-danger-500">{errors.confirmPassword.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? "Saving…" : "Reset password"}
          </button>
          <p className="text-center text-sm text-ink-faint">
            <Link to="/login" className="font-medium text-pine-600 hover:text-pine-700">
              Back to login
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
