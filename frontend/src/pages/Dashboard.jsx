import { useAuth } from "../context/AuthContext";
import MasterDashboard from "./MasterDashboard";
import EmployeeDashboard from "./EmployeeDashboard";

export default function Dashboard() {
  const { isMaster } = useAuth();
  return isMaster ? <MasterDashboard /> : <EmployeeDashboard />;
}
