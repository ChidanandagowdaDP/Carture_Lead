const STATUS_STYLES = {
  New: "bg-ink/5 text-ink-soft",
  Assigned: "bg-pine-50 text-pine-700",
  Contacted: "bg-pine-50 text-pine-700",
  Interested: "bg-amber-50 text-amber-600",
  "Demo Scheduled": "bg-amber-50 text-amber-600",
  "Demo Completed": "bg-amber-100 text-amber-600",
  "Payment Pending": "bg-amber-100 text-amber-600",
  Completed: "bg-pine-500 text-white",
  Rejected: "bg-danger-500/10 text-danger-500",
  Lost: "bg-danger-500/10 text-danger-500",
  Duplicate: "bg-ink/5 text-ink-faint",
  "Wrong Number": "bg-ink/5 text-ink-faint",
  "Call Later": "bg-ink/5 text-ink-soft",
  "No Response": "bg-ink/5 text-ink-soft",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
        STATUS_STYLES[status] || "bg-ink/5 text-ink-soft"
      }`}
    >
      {status}
    </span>
  );
}
