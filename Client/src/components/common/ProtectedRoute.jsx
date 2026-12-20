import { Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/AuthContext";

// Shows the page only to logged in users with the allowed role
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Loading...</p>;
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" />;
  return children;
}
