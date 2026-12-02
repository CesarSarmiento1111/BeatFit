import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTraining } from "../context/TrainingContext";
import { validateAuthForm } from "../utils/validators";
import logoImage from "../../assets/logo.png";

const LOGIN_INITIAL = {
  email: "",
  password: ""
};

const REGISTER_INITIAL = {
  firstName: "",
  lastName: "",
  email: "",
  password: ""
};

const TERMS_VERSION = "2026-11-prototype-v1";

function AuthPage() {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(LOGIN_INITIAL);
  const [formErrors, setFormErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [apiDetails, setApiDetails] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const termsDialogRef = useRef(null);
  const { login, register } = useAuth();
  const { setTrainingMode } = useTraining();
  const navigate = useNavigate();

  useEffect(() => {
    if (!termsOpen) return undefined;
    const previousFocus = document.activeElement;
    termsDialogRef.current?.focus();
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setTermsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      previousFocus?.focus?.();
    };
  }, [termsOpen]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setForm(nextMode === "login" ? LOGIN_INITIAL : REGISTER_INITIAL);
    setFormErrors({});
    setApiError("");
    setApiDetails([]);
    setShowPassword(false);
    setTermsAccepted(false);
    setTermsOpen(false);
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function startTrial() {
    setTrainingMode(null, true, true);
    navigate("/training");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setApiError("");
    setApiDetails([]);

    const errors = validateAuthForm(mode, { ...form, termsAccepted });
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "login") {
        await login(form);
        navigate("/");
      } else {
        await register({ ...form, termsAccepted: true, termsVersion: TERMS_VERSION });
        navigate("/dashboard", { replace: true });
      }
    } catch (error) {
      setApiError(error.message || "No se pudo completar la solicitud");
      setApiDetails(error.details || []);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="brand-section">
        <div className="fitbeat-logo">
          <img src={logoImage} alt="BeatFit Logo" className="fitbeat-logo-img" />
        </div>

        <h1>BeatFit</h1>
        <p>Entrena con ritmo. Supera tus limites.</p>
      </section>

      <section className="form-panel">
        {mode === "login" ? (
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="email-field">
              <div className="form-field-wrapper">
                <i className="form-icon fas fa-user"></i>
                <input
                  id="email-field"
                  name="email"
                  type="email"
                  placeholder="Correo electronico"
                  value={form.email}
                  onChange={updateField}
                />
              </div>
              {formErrors.email ? <small>{formErrors.email}</small> : null}
            </label>

            <label htmlFor="password-field">
              <div className="form-field-wrapper">
                <i className="form-icon fas fa-lock"></i>
                <input
                  id="password-field"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Contrasena"
                  value={form.password}
                  onChange={updateField}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                >
                  <i className={`fas fa-${showPassword ? "eye-slash" : "eye"}`}></i>
                </button>
              </div>
              {formErrors.password ? <small>{formErrors.password}</small> : null}
            </label>

            {apiError ? (
              <div className="api-error" role="alert">
                <p>{apiError}</p>
                {apiDetails.length > 0 ? (
                  <ul>
                    {apiDetails.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <div className="form-helpers">
              <a href="#" className="forgot-password">
                Olvidaste tu contrasena?
              </a>
            </div>

            <button type="submit" className="primary-btn" disabled={isSubmitting}>
              {isSubmitting ? "Procesando..." : "Iniciar Sesion"}
            </button>

            <div className="form-helpers">
              <div className="signup-prompt">
                No tienes una cuenta?{" "}
                <a
                  href="#"
                  className="signup-link"
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode("register");
                  }}
                >
                  Registrate
                </a>
              </div>
            </div>

            <button type="button" className="trial-entry-btn" onClick={startTrial}>
              Probar BeatFit sin registrarme
            </button>
            <p className="trial-entry-note">Prueba el entrenamiento y escucha hasta 5 canciones.</p>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="firstname-field">
              <div className="form-field-wrapper">
                <i className="form-icon fas fa-user"></i>
                <input
                  id="firstname-field"
                  name="firstName"
                  type="text"
                  placeholder="Nombre"
                  value={form.firstName}
                  onChange={updateField}
                />
              </div>
              {formErrors.firstName ? <small>{formErrors.firstName}</small> : null}
            </label>

            <label htmlFor="lastname-field">
              <div className="form-field-wrapper">
                <i className="form-icon fas fa-user"></i>
                <input
                  id="lastname-field"
                  name="lastName"
                  type="text"
                  placeholder="Apellido"
                  value={form.lastName}
                  onChange={updateField}
                />
              </div>
              {formErrors.lastName ? <small>{formErrors.lastName}</small> : null}
            </label>

            <label htmlFor="reg-email-field">
              <div className="form-field-wrapper">
                <i className="form-icon fas fa-envelope"></i>
                <input
                  id="reg-email-field"
                  name="email"
                  type="email"
                  placeholder="Email"
                  value={form.email}
                  onChange={updateField}
                />
              </div>
              {formErrors.email ? <small>{formErrors.email}</small> : null}
            </label>

            <label htmlFor="reg-password-field">
              <div className="form-field-wrapper">
                <i className="form-icon fas fa-lock"></i>
                <input
                  id="reg-password-field"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Contrasena"
                  value={form.password}
                  onChange={updateField}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                >
                  <i className={`fas fa-${showPassword ? "eye-slash" : "eye"}`}></i>
                </button>
              </div>
              {formErrors.password ? <small>{formErrors.password}</small> : null}
            </label>

            <div className="terms-consent">
              <input
                id="terms-accepted"
                type="checkbox"
                checked={termsAccepted}
                onChange={(event) => setTermsAccepted(event.target.checked)}
                aria-invalid={Boolean(formErrors.termsAccepted)}
                aria-describedby={formErrors.termsAccepted ? "terms-error" : undefined}
              />
              <div>
                <label htmlFor="terms-accepted">He leído y acepto</label>{" "}
                <button type="button" className="terms-link" onClick={() => setTermsOpen(true)}>Términos y condiciones</button>
                <span> y la política de tratamiento de datos personales.</span>
                {formErrors.termsAccepted ? <small id="terms-error" role="alert">{formErrors.termsAccepted}</small> : null}
              </div>
            </div>

            {apiError ? (
              <div className="api-error" role="alert">
                <p>{apiError}</p>
                {apiDetails.length > 0 ? (
                  <ul>
                    {apiDetails.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <button type="submit" className="primary-btn" disabled={isSubmitting}>
              {isSubmitting ? "Procesando..." : "Crear Cuenta"}
            </button>

            <button type="button" className="trial-entry-btn" onClick={startTrial}>
              Probar BeatFit sin registrarme
            </button>
            <p className="trial-entry-note">Prueba el entrenamiento y escucha hasta 5 canciones.</p>

            <div className="signup-prompt">
              Ya tienes una cuenta?{" "}
              <a
                href="#"
                className="signup-link"
                onClick={(e) => {
                  e.preventDefault();
                  switchMode("login");
                }}
              >
                Iniciar Sesion
              </a>
            </div>
          </form>
        )}
      </section>
      {termsOpen ? (
        <div className="terms-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setTermsOpen(false); }}>
          <section className="terms-modal" role="dialog" aria-modal="true" aria-labelledby="terms-title" tabIndex={-1} ref={termsDialogRef}>
            <button type="button" className="terms-modal-close" aria-label="Cerrar términos" onClick={() => setTermsOpen(false)}>×</button>
            <span className="section-eyebrow">BEATFIT · PROTOTIPO · VERSIÓN {TERMS_VERSION}</span>
            <h2 id="terms-title">Términos y tratamiento de datos</h2>
            <div className="terms-modal-copy">
              <p>Los datos personales que proporciones al registrarte se tratarán para crear tu cuenta y permitir el funcionamiento de BeatFit y sus funcionalidades.</p>
              <p>El tratamiento debe ajustarse a la Ley 1581 de 2012, al régimen general de protección de datos personales en Colombia y a las disposiciones aplicables sobre Habeas Data. Según esa normativa, puedes solicitar conocer, actualizar y rectificar tus datos, conocer el uso que se les ha dado y ejercer los demás derechos aplicables, incluidos los de presentar consultas o reclamos y solicitar la revocación o supresión cuando corresponda.</p>
              <p><strong>BeatFit es un prototipo.</strong> Este texto es informativo y no reemplaza una política de privacidad. Antes de un despliegue real, el responsable debe definir y publicar la política aplicable y ajustar el tratamiento a las reglas vigentes.</p>
              <p>El tratamiento de datos personales de niñas, niños y adolescentes está sujeto a requisitos adicionales. Si eres menor de edad, revisa esta información con tu madre, padre o representante legal antes de entregar datos personales.</p>
            </div>
            <button type="button" className="primary-btn terms-modal-accept" onClick={() => setTermsOpen(false)}>Entendido</button>
          </section>
        </div>
      ) : null}
    </main>
  );
}

export default AuthPage;
