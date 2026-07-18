import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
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

const Field = ({ label, value }) => (
  <div>
    <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</p>
    <p className="mt-0.5 text-sm text-ink">{value || "—"}</p>
  </div>
);

export default function LeadDetail() {
  const { id } = useParams();
  const { isMaster } = useAuth();
  const queryClient = useQueryClient();
  const [noteText, setNoteText] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["lead", id],
    queryFn: async () => (await api.get(`/leads/${id}`)).data.data.lead,
  });

  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => (await api.get("/employees")).data.data.employees,
    enabled: isMaster,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["lead", id] });

  const handleStatusChange = async (status) => {
    try {
      await api.patch(`/leads/${id}`, { status });
      toast.success("Status updated");
      invalidate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update status");
    }
  };

  const handleReassign = async (e) => {
    const employeeId = e.target.value;
    if (!employeeId) return;
    try {
      await api.patch(`/leads/${id}/assign`, { employeeId });
      toast.success("Lead reassigned");
      invalidate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reassign lead");
    }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    try {
      await api.post(`/leads/${id}/notes`, { text: noteText });
      setNoteText("");
      invalidate();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add note");
    }
  };

  if (isLoading) return <p className="text-ink-faint">Loading lead…</p>;
  if (!data) return <p className="text-ink-faint">Lead not found.</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold">{data.customerName}</h1>
          <p className="text-sm text-ink-faint">{data.company}</p>
        </div>
        <StatusBadge status={data.status} />
      </div>

      <div className="card grid grid-cols-2 gap-4 md:grid-cols-3">
        <Field label="Mobile" value={data.mobile} />
        <Field label="Alternate" value={data.alternateMobile} />
        <Field label="Email" value={data.email} />
        <Field label="City" value={data.city} />
        <Field label="Source" value={data.leadSource} />
        <Field label="Priority" value={data.priority} />
        <Field label="Assigned To" value={data.assignedTo?.name} />
        <Field label="Payment Status" value={data.paymentStatus} />
        <Field label="Product" value={data.productInterested} />
      </div>

      {isMaster && (
        <div className="card">
          <p className="mb-2 text-sm font-medium text-ink">Reassign lead</p>
          <div className="flex items-center gap-3">
            <select
              className="input-field max-w-xs"
              defaultValue=""
              onChange={handleReassign}
            >
              <option value="" disabled>
                Select employee…
              </option>
              {employees?.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name} ({emp.email})
                </option>
              ))}
            </select>
            <span className="text-xs text-ink-faint">
              Currently: {data.assignedTo?.name || "Unassigned"}
            </span>
          </div>
        </div>
      )}

      <div className="card">
        <p className="mb-2 text-sm font-medium text-ink">Update status</p>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => handleStatusChange(s)}
              disabled={s === data.status}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                s === data.status
                  ? "border-pine-500 bg-pine-500 text-white"
                  : "border-ink/15 text-ink-soft hover:border-pine-300"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <p className="mb-3 text-sm font-medium text-ink">Notes</p>
        <div className="mb-3 space-y-3">
          {data.notes?.length ? (
            data.notes
              .slice()
              .reverse()
              .map((note) => (
                <div key={note._id} className="rounded-card bg-surface p-3 text-sm">
                  <p className="text-ink">{note.text}</p>
                  <p className="mt-1 text-xs text-ink-faint">
                    {note.addedBy?.name || "Unknown"} · {new Date(note.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
          ) : (
            <p className="text-sm text-ink-faint">No notes yet.</p>
          )}
        </div>
        <div className="flex gap-2">
          <input
            className="input-field"
            placeholder="Add a note…"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
          />
          <button onClick={handleAddNote} className="btn-primary shrink-0">
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
