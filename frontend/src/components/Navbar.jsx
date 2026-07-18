import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out");
    } catch {
      toast.success("Logged out");
    }
    navigate("/login");
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-ink/8 bg-surface-raised px-6">
      <div />
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-medium text-ink">{user?.name}</p>
          <p className="text-xs capitalize text-ink-faint">{user?.role}</p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-pine-500 font-display text-sm font-semibold text-white">
          {user?.name?.[0]?.toUpperCase()}
        </div>
        <button onClick={handleLogout} className="btn-secondary">
          Log out
        </button>
      </div>
    </header>
  );
}
