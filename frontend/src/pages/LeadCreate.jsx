import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api } from "../api/axiosInstance";
import { useAuth } from "../context/AuthContext";

export default function LeadCreate() {
  const { isMaster } = useAuth();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const navigate = useNavigate();

  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => (await api.get("/employees")).data.data.employees,
    enabled: isMaster,
  });

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post("/leads", values);
      toast.success("Lead created");
      navigate(`/leads/${data.data.lead._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create lead");
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 font-display text-xl font-semibold">New Lead</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Customer name *</label>
            <input className="input-field" {...register("customerName", { required: true })} />
            {errors.customerName && <p className="mt-1 text-xs text-danger-500">Required</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Mobile *</label>
            <input className="input-field" {...register("mobile", { required: true })} />
            {errors.mobile && <p className="mt-1 text-xs text-danger-500">Required</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Email</label>
            <input type="email" className="input-field" {...register("email")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Company</label>
            <input className="input-field" {...register("company")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">City</label>
            <input className="input-field" {...register("city")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Lead source</label>
            <input className="input-field" placeholder="Website, Referral, Ads…" {...register("leadSource")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Priority</label>
            <select className="input-field" defaultValue="Medium" {...register("priority")}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Product interested</label>
            <input className="input-field" {...register("productInterested")} />
          </div>

          {isMaster && (
            <div className="col-span-2">
              <label className="mb-1 block text-sm font-medium text-ink">Assign to</label>
              <select className="input-field" defaultValue="" {...register("assignedTo")}>
                <option value="">Unassigned</option>
                {employees?.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name} ({emp.email})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {!isMaster && (
          <p className="rounded-card bg-pine-50 px-3 py-2 text-sm text-pine-700">
            This lead will be assigned to you automatically.
          </p>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-ink">Remarks</label>
          <textarea className="input-field" rows={3} {...register("remarks")} />
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? "Saving…" : "Create lead"}
          </button>
        </div>
      </form>
    </div>
  );
}
