import { Navigate, Route, Routes } from "react-router-dom";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import TrainingPage from "./pages/TrainingPage";
import TrainingTypeSelectionPage from "./pages/TrainingTypeSelectionPage";
import TrainingPlayPage from "./pages/TrainingPlayPage";
import TrainingSummaryPage from "./pages/TrainingSummaryPage";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import { TrainingProvider } from "./context/TrainingContext";
import AdminPage from "./pages/AdminPage";

function App() {
  const { isAuthenticated } = useAuth();
  const authenticatedHome = "/dashboard";

  return (
    <TrainingProvider>
      <Routes>

        <Route path="/admin" element={<AdminPage />} />

        {/* Página de login */}
        <Route
          path="/"
          element={
            isAuthenticated ? <Navigate to={authenticatedHome} replace /> : <AuthPage />
          }
        />

        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Página de entrenamiento */}
        <Route
          path="/training"
          element={
            <ProtectedRoute allowTrial>
              <TrainingPage />
            </ProtectedRoute>
          }
        />

        {/* Selección de tipo de entrenamiento */}
        <Route
          path="/training/select-type"
          element={
            <ProtectedRoute allowTrial>
              <TrainingTypeSelectionPage />
            </ProtectedRoute>
          }
        />

        {/* Reproductor / entrenamiento */}
        <Route
          path="/training/play/:trainingType"
          element={
            <ProtectedRoute allowTrial>
              <TrainingPlayPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/training/summary"
          element={
            <ProtectedRoute allowTrial>
              <TrainingSummaryPage />
            </ProtectedRoute>
          }
        />

        {/* Ruta anterior de preferencias: se conserva por compatibilidad, sin mostrar la encuesta. */}
        <Route path="/music-survey" element={<Navigate to="/dashboard" replace />} />

        {/* Ruta fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </TrainingProvider>
  );
}

export default App;
