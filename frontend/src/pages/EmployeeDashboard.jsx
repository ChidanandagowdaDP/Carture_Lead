import { useQuery } from "@tanstack/react-query";
import { api } from "../api/axiosInstance";

const StatCard = ({ label, value }) => (
  <div className="card">
    <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</p>
    <p className="mt-2 font-display text-2xl font-semibold text-ink">{value}</p>
  </div>
);

export default function EmployeeDashboard() {
  // Backend already scopes /leads to assignedTo = current user for employees.
  const assignedQuery = useQuery({
    queryKey: ["my-leads", "count", "all"],
    queryFn: async () => (await api.get("/leads", { params: { limit: 1 } })).data.data.pagination.total,
  });
  const pendingQuery = useQuery({
    queryKey: ["my-leads", "count", "Assigned"],
    queryFn: async () =>
      (await api.get("/leads", { params: { limit: 1, status: "Assigned" } })).data.data.pagination.total,
  });
  const completedQuery = useQuery({
    queryKey: ["my-leads", "count", "Completed"],
    queryFn: async () =>
      (await api.get("/leads", { params: { limit: 1, status: "Completed" } })).data.data.pagination.total,
  });

  return (
    <div>
      <h1 className="mb-6 font-display text-xl font-semibold">My Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard label="Assigned to Me" value={assignedQuery.data ?? "…"} />
        <StatCard label="In Progress" value={pendingQuery.data ?? "…"} />
        <StatCard label="Completed" value={completedQuery.data ?? "…"} />
      </div>
    </div>
  );
}
