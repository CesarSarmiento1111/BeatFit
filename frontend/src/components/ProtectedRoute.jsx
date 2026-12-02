import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTraining } from "../context/TrainingContext";

function ProtectedRoute({ children, allowTrial = false }) {
  const { isAuthenticated } = useAuth();
  const { trainingSession } = useTraining();

  if (!isAuthenticated && !(allowTrial && trainingSession.isTrial)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
