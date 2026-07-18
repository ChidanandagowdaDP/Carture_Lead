import { useState } from "react";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/axiosInstance";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";

const STATUSES = [
  "New",
  "Assigned",
  "Contacted",
  "Interested",
  "Demo Scheduled",
  "Demo Completed",
  "Payment Pending",
  "Completed",
  "Rejected",
  "Lost",
  "Duplicate",
  "Wrong Number",
  "Call Later",
  "No Response",
];

export default function Leads() {
  const { isMaster } = useAuth();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ search: "", status: "", page: 1 });

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["leads", filters],
    queryFn: async () =>
      (
        await api.get("/leads", {
          params: { search: filters.search || undefined, status: filters.status || undefined, page: filters.page, limit: 15 },
        })
      ).data.data,
    placeholderData: keepPreviousData,
  });

  const updateFilter = (patch) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold">Leads</h1>
        <Link to="/leads/new" className="btn-primary">
          + New Lead
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search name, mobile, email, company…"
          className="input-field max-w-xs"
          value={filters.search}
          onChange={(e) => updateFilter({ search: e.target.value })}
        />
        <select
          className="input-field max-w-xs"
          value={filters.status}
          onChange={(e) => updateFilter({ status: e.target.value })}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink/8 text-left text-xs uppercase tracking-wide text-ink-faint">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Mobile</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Priority</th>
              {isMaster && <th className="px-4 py-3">Assigned To</th>}
              <th className="px-4 py-3">Follow-up</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-ink-faint">
                  Loading leads…
                </td>
              </tr>
            )}
            {!isLoading && data?.leads?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-ink-faint">
                  No leads match these filters.
                </td>
              </tr>
            )}
            {data?.leads?.map((lead) => (
              <tr key={lead._id} className="border-b border-ink/5 last:border-0 hover:bg-surface">
                <td className="px-4 py-3">
                  <Link to={`/leads/${lead._id}`} className="font-medium text-ink hover:text-pine-600">
                    {lead.customerName}
                  </Link>
                  {lead.company && <p className="text-xs text-ink-faint">{lead.company}</p>}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink-soft">{lead.mobile}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={lead.status} />
                </td>
                <td className="px-4 py-3 text-ink-soft">{lead.priority}</td>
                {isMaster && <td className="px-4 py-3 text-ink-soft">{lead.assignedTo?.name || "Unassigned"}</td>}
                <td className="px-4 py-3 text-ink-soft">
                  {lead.followUpDate ? new Date(lead.followUpDate).toLocaleDateString() : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data?.pagination && (
        <div className="mt-4 flex items-center justify-between text-sm text-ink-faint">
          <p>
            Page {data.pagination.page} of {Math.max(data.pagination.totalPages, 1)} · {data.pagination.total} leads
          </p>
          <div className="flex gap-2">
            <button
              className="btn-secondary"
              disabled={filters.page <= 1}
              onClick={() => updateFilter({ page: filters.page - 1 })}
            >
              Previous
            </button>
            <button
              className="btn-secondary"
              disabled={filters.page >= data.pagination.totalPages || isFetching}
              onClick={() => updateFilter({ page: filters.page + 1 })}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
