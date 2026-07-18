import { useQuery } from "@tanstack/react-query";
import { api } from "../api/axiosInstance";

const StatCard = ({ label, value }) => (
  <div className="card">
    <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</p>
    <p className="mt-2 font-display text-2xl font-semibold text-ink">{value}</p>
  </div>
);

export default function MasterDashboard() {
  // Lightweight counts derived from paginated lead queries filtered by status.
  // A dedicated /api/v1/dashboard/master analytics endpoint is the natural
  // Phase 2 addition once Socket.IO real-time counters are wired in.
  const totalQuery = useQuery({
    queryKey: ["leads", "count", "all"],
    queryFn: async () => (await api.get("/leads", { params: { limit: 1 } })).data.data.pagination.total,
  });
  const newQuery = useQuery({
    queryKey: ["leads", "count", "New"],
    queryFn: async () => (await api.get("/leads", { params: { limit: 1, status: "New" } })).data.data.pagination.total,
  });
  const completedQuery = useQuery({
    queryKey: ["leads", "count", "Completed"],
    queryFn: async () =>
      (await api.get("/leads", { params: { limit: 1, status: "Completed" } })).data.data.pagination.total,
  });
  const lostQuery = useQuery({
    queryKey: ["leads", "count", "Lost"],
    queryFn: async () => (await api.get("/leads", { params: { limit: 1, status: "Lost" } })).data.data.pagination.total,
  });

  return (
    <div>
      <h1 className="mb-6 font-display text-xl font-semibold">Master Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Total Leads" value={totalQuery.data ?? "…"} />
        <StatCard label="New Leads" value={newQuery.data ?? "…"} />
        <StatCard label="Completed" value={completedQuery.data ?? "…"} />
        <StatCard label="Lost" value={lostQuery.data ?? "…"} />
      </div>
      <p className="mt-6 text-sm text-ink-faint">
        Full analytics (revenue, conversion rate, employee performance charts, real-time counters) land in Phase 2
        alongside the Socket.IO layer.
      </p>
    </div>
  );
}
