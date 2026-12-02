import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logoImage from "../../assets/logo.png";

function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const fullName = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();

  return (
    <main className="dashboard-layout">
      <header className="dashboard-header">
        <button type="button" className="ghost-btn close-btn" onClick={logout}>Cerrar sesión</button>
      </header>
      <section className="dashboard-content">
        <div className="welcome-section">
          <div className="brand-section dashboard-brand">
            <div className="fitbeat-logo">
              <img src={logoImage} alt="BeatFit" className="fitbeat-logo-img" />
            </div>
            <h1>BeatFit</h1>
          </div>
          <h1 className="welcome-title">Bienvenido</h1>
          <h2 className="welcome-user">{fullName || "Usuario"}</h2>
          <p>{user?.email ?? "Sin correo"}</p>
          <p>Tu música local acompaña cada entrenamiento.</p>
          <button type="button" className="primary-btn primary-btn-small" onClick={() => navigate("/training")}>
            Comenzar entrenamiento
          </button>
        </div>
      </section>
    </main>
  );
}

export default DashboardPage;
