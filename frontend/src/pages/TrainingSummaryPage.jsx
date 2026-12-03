import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTraining } from "../context/TrainingContext";
import { formatTrainingDuration } from "../utils/trainingSummary";

function TrainingSummaryPage() {
  const navigate = useNavigate();
  const { trainingSession, clearTrainingSession } = useTraining();
  const summary = trainingSession.completion;

  useEffect(() => {
    if (!summary) navigate(trainingSession.isTrial ? "/" : "/dashboard", { replace: true });
  }, [navigate, summary, trainingSession.isTrial]);

  if (!summary) return null;

  const handleDashboard = () => {
    clearTrainingSession();
    navigate(trainingSession.isTrial ? "/" : "/dashboard", { replace: true });
  };

  return (
    <main className="training-summary-layout">
      <section className="training-summary-card">
        <div className="summary-confetti" aria-hidden="true">✦</div>
        <span className="section-eyebrow">BEATFIT · SESIÓN FINALIZADA</span>
        <h1>¡Entrenamiento completado!</h1>
        <p className="summary-recognition">Buen trabajo por completar tu sesión.</p>

        <div className="summary-activity">
          <span className="summary-activity-icon" aria-hidden="true">{summary.trainingType === "running" ? "🏃" : summary.trainingType === "cycling" ? "🚴" : summary.trainingType === "hiking" ? "🥾" : summary.trainingType === "mindfulness" ? "🧘" : "💪"}</span>
          <div><small>ACTIVIDAD</small><strong>{summary.trainingName}</strong></div>
        </div>

        <div className="summary-duration"><small>DURACIÓN TOTAL</small><strong>{formatTrainingDuration(summary.durationSeconds)}</strong></div>

        {summary.mode === "wearable" ? (
          summary.heartRateStats ? (
            <div className="summary-heart-stats" aria-label="Resumen de la simulación cardíaca">
              <div><small>PROMEDIO</small><strong>{summary.heartRateStats.average}</strong><span>BPM</span></div>
              <div><small>MÍNIMO</small><strong>{summary.heartRateStats.minimum}</strong><span>BPM</span></div>
              <div><small>MÁXIMO</small><strong>{summary.heartRateStats.maximum}</strong><span>BPM</span></div>
            </div>
          ) : <p className="summary-insufficient">No hubo suficientes mediciones de la simulación para calcular los valores de frecuencia cardíaca.</p>
        ) : null}

        <p className="summary-invitation">Cada sesión cuenta. Vuelve a BeatFit cuando quieras seguir entrenando.</p>
        <button type="button" className="primary-btn summary-dashboard-btn" onClick={handleDashboard}>{trainingSession.isTrial ? "Crear cuenta gratis" : "Volver al dashboard"}</button>
      </section>
    </main>
  );
}

export default TrainingSummaryPage;
