import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const STAGES = ["New", "Contacted", "Demo", "Payment", "Won"];

const linkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-card px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-pine-50 text-pine-700" : "text-ink-soft hover:bg-surface hover:text-ink"
  }`;

export default function Sidebar() {
  const { isMaster } = useAuth();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-ink/8 bg-surface-raised px-4 py-6 md:flex">
      <div className="mb-8 px-2">
        <p className="font-display text-lg font-semibold text-ink">Pipeline</p>
        <p className="text-xs text-ink-faint">Lead Management CRM</p>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        <NavLink to="/" end className={linkClass}>
          Dashboard
        </NavLink>
        <NavLink to="/leads" className={linkClass}>
          Leads
        </NavLink>
        {isMaster && (
          <NavLink to="/employees" className={linkClass}>
            Employees
          </NavLink>
        )}
      </nav>

      {/* Signature element: the pipeline rail - a stepped line encoding the
          lead workflow order, used here as an ambient reminder of the funnel. */}
      <div className="mt-8 rounded-card border border-ink/8 p-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-faint">Pipeline</p>
        <ol className="relative ml-1 border-l border-pine-100 pl-4">
          {STAGES.map((stage, i) => (
            <li key={stage} className="relative pb-3 last:pb-0">
              <span
                className={`absolute -left-[19px] top-1 h-2.5 w-2.5 rounded-full ${
                  i === 0 ? "bg-pine-500" : "bg-pine-100"
                }`}
              />
              <span className="text-xs text-ink-soft">{stage}</span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
