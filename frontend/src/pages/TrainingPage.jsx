import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTraining } from "../context/TrainingContext";

function TrainingPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { setTrainingMode, trainingSession } = useTraining();

  const modes = [
    {
      id: "manual",
      name: "Manual",
      icon: "♫",
      description: "Disfruta la música y controla tu entrenamiento sin mediciones cardíacas."
    },
    {
      id: "wearable",
      name: "Dispositivo wearable",
      icon: "⌚",
      description: "Explora la simulación de un smartwatch con pulso manual o variación automática."
    }
  ];

  const handleSelectMode = (mode) => {
    setTrainingMode(mode, trainingSession.isTrial);
    navigate("/training/select-type");
  };

  return (
    <main className="training-layout">
      <header className="training-header">
        <button type="button" className="ghost-btn back-btn" onClick={() => navigate(trainingSession.isTrial ? "/" : "/dashboard")}>← Atrás</button>
        <button type="button" className="ghost-btn" onClick={() => trainingSession.isTrial ? navigate("/") : logout()}>{trainingSession.isTrial ? "Salir de la prueba" : "Cerrar sesión"}</button>
      </header>
      <section className="training-content">
        <div className="training-intro">
          <h1>Selecciona el modo de entrenamiento</h1>
          <p>Elige si quieres usar la simulación de un dispositivo wearable o entrenar sin mediciones cardíacas.</p>
        </div>
        <div className="training-cards training-mode-cards">
          {modes.map((mode) => (
            <article className="training-card training-mode-card" key={mode.id}>
              <div className="card-icon">{mode.icon}</div>
              <h2>{mode.name}</h2>
              <p>{mode.description}</p>
              <button type="button" className="card-btn" onClick={() => handleSelectMode(mode.id)}>
                Elegir modo
              </button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default TrainingPage;
