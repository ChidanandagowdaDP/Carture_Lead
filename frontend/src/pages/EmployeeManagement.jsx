import { useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api } from "../api/axiosInstance";

export default function EmployeeManagement() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => (await api.get("/employees")).data.data.employees,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["employees"] });

  const onSubmit = async (values) => {
    try {
      await api.post("/auth/register", { ...values, role: "employee" });
      toast.success("Employee added successfully.");
      reset();
      setShowForm(false);
      invalidate();
    } catch (err) {
      const msg = err.response?.data?.details?.map((e) => e.msg).join(", ") || err.response?.data?.message || "Could not add employee";
      toast.error(msg);
    }
  };

  const toggleActive = async (employee) => {
    try {
      await api.patch(`/employees/${employee._id}/${employee.isActive ? "disable" : "activate"}`);
      toast.success(employee.isActive ? "Employee disabled" : "Employee activated");
      invalidate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    }
  };

  const resetPassword = async (employee) => {
    try {
      await api.post(`/employees/${employee._id}/reset-password`);
      toast.success("Temporary password emailed to employee");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reset password");
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold">Employees</h1>
        <button className="btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Cancel" : "+ Add Employee"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="card mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Name</label>
            <input className="input-field" {...register("name", { required: "Name is required" })} />
            {errors.name && <p className="mt-1 text-xs text-danger-500">{errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Email</label>
            <input type="email" className="input-field" {...register("email", { required: "Email is required" })} />
            {errors.email && <p className="mt-1 text-xs text-danger-500">{errors.email.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Temporary password</label>
            <input type="password" className="input-field" placeholder="Min 8 chars, include a number" {...register("password", { required: "Password is required", minLength: { value: 8, message: "At least 8 characters" } })} />
            {errors.password && <p className="mt-1 text-xs text-danger-500">{errors.password.message}</p>}
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? "Adding…" : "Add employee"}
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink/8 text-left text-xs uppercase tracking-wide text-ink-faint">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last login</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-ink-faint">
                  Loading employees…
                </td>
              </tr>
            )}
            {data?.map((emp) => (
              <tr key={emp._id} className="border-b border-ink/5 last:border-0">
                <td className="px-4 py-3 font-medium text-ink">{emp.name}</td>
                <td className="px-4 py-3 text-ink-soft">{emp.email}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      emp.isActive ? "bg-pine-50 text-pine-700" : "bg-danger-500/10 text-danger-500"
                    }`}
                  >
                    {emp.isActive ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-3 text-ink-soft">
                  {emp.lastLogin ? new Date(emp.lastLogin).toLocaleString() : "Never"}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button className="btn-secondary" onClick={() => resetPassword(emp)}>
                      Reset password
                    </button>
                    <button className="btn-secondary" onClick={() => toggleActive(emp)}>
                      {emp.isActive ? "Disable" : "Activate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
