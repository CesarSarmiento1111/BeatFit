import { useMemo, useState } from "react";
import { readAnalytics, clearAnalytics } from "../utils/analytics";

const dateLabel = (value) => value ? new Date(value).toLocaleDateString("es-CO", { day: "2-digit", month: "short" }) : "—";
const durationLabel = (seconds) => `${Math.floor(seconds / 60)} min ${seconds % 60} s`;

function AdminPage() {
  const [data, setData] = useState(readAnalytics);
  const [period, setPeriod] = useState("all");
  const filtered = useMemo(() => {
    const cutoff = period === "all" ? 0 : Date.now() - Number(period) * 86400000;
    return {
      sessions: data.sessions.filter((item) => new Date(item.endedAt).getTime() >= cutoff),
      events: data.events.filter((item) => new Date(item.at).getTime() >= cutoff)
    };
  }, [data, period]);
  const bpm = filtered.sessions.flatMap((session) => session.heartRateSamples || []).map((sample) => Number(sample.bpm)).filter(Number.isFinite);
  const totalSeconds = filtered.sessions.reduce((sum, session) => sum + (Number(session.durationSeconds) || 0), 0);
  const appSeconds = filtered.events.filter((event) => event.type === "app_session").reduce((sum, event) => sum + (Number(event.durationSeconds) || 0), 0);
  const uniqueUsers = new Set(filtered.sessions.map((session) => session.userId).filter(Boolean)).size;
  const buttons = Object.entries(filtered.events.filter((event) => event.type === "click").reduce((counts, event) => ({ ...counts, [event.label]: (counts[event.label] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const pages = Object.entries(filtered.events.filter((event) => event.type === "page_view").reduce((counts, event) => ({ ...counts, [event.label]: (counts[event.label] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const bpmMean = bpm.length ? Math.round(bpm.reduce((sum, value) => sum + value, 0) / bpm.length) : null;
  const bpmMin = bpm.length ? Math.min(...bpm) : null;
  const bpmMax = bpm.length ? Math.max(...bpm) : null;
  const reset = () => { if (window.confirm("¿Borrar todas las estadísticas guardadas en este navegador?")) { clearAnalytics(); setData(readAnalytics()); } };

  return <main className="admin-layout">
    <header className="admin-header"><div><span className="section-eyebrow">BEATFIT · ANÁLISIS</span><h1>Estadísticas</h1><p>Actividad registrada en este navegador</p></div>
      <div className="admin-actions"><select aria-label="Periodo" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="all">Todo el tiempo</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option></select><button className="ghost-btn" onClick={() => setData(readAnalytics())}>Actualizar</button><button className="ghost-btn" onClick={reset}>Borrar datos</button></div>
    </header>
    <p className="admin-notice">Prototipo: los datos se guardan solo en este navegador y no representan estadísticas compartidas entre usuarios.</p>
    <section className="admin-metrics">
      <article className="admin-metric"><span>Usuarios activos</span><strong>{uniqueUsers}</strong><small>identificados en sesiones</small></article>
      <article className="admin-metric"><span>Entrenamientos</span><strong>{filtered.sessions.length}</strong><small>sesiones completadas</small></article>
      <article className="admin-metric"><span>Tiempo de entrenamiento</span><strong>{durationLabel(totalSeconds)}</strong><small>tiempo acumulado</small></article>
      <article className="admin-metric"><span>Tiempo en la aplicación</span><strong>{durationLabel(appSeconds)}</strong><small>sesiones de navegación cerradas</small></article>
      <article className="admin-metric"><span>Clics</span><strong>{filtered.events.filter((event) => event.type === "click").length}</strong><small>botones y enlaces</small></article>
      <article className="admin-metric"><span>Frecuencia cardíaca media</span><strong>{bpmMean ?? "—"}{bpmMean ? " BPM" : ""}</strong><small>{bpm.length ? `${bpmMin} mínimo · ${bpmMax} máximo · ${bpm.length} mediciones` : "Sin mediciones todavía"}</small></article>
    </section>
    <section className="admin-panels"><article className="admin-panel"><h2>Botones más usados</h2>{buttons.length ? <ol>{buttons.map(([label, count]) => <li key={label}><span>{label}</span><strong>{count}</strong></li>)}</ol> : <p>Aún no hay clics registrados.</p>}</article>
      <article className="admin-panel"><h2>Páginas visitadas</h2>{pages.length ? <ol>{pages.map(([label, count]) => <li key={label}><span>{label}</span><strong>{count}</strong></li>)}</ol> : <p>Las visitas nuevas aparecerán aquí.</p>}</article>
      <article className="admin-panel"><h2>Preferencias de entrenamiento</h2>{Object.entries(filtered.sessions.reduce((counts, session) => { const name = session.trainingName || session.trainingType || "Otro"; counts[name] = (counts[name] || 0) + 1; return counts; }, {})).sort((a,b) => b[1]-a[1]).map(([name,count]) => <p className="admin-row" key={name}><span>{name}</span><strong>{count}</strong></p>)}{!filtered.sessions.length && <p>Aún no hay sesiones completadas.</p>}</article>
    </section>
    <section className="admin-panel admin-table-wrap"><h2>Sesiones recientes</h2><div className="admin-table-scroll"><table><thead><tr><th>Usuario</th><th>Fecha</th><th>Actividad</th><th>Modo</th><th>Duración</th><th>BPM medio</th><th>Canciones</th></tr></thead><tbody>{[...filtered.sessions].reverse().slice(0, 20).map((session) => { const samples = session.heartRateSamples || []; const avg = samples.length ? Math.round(samples.reduce((sum, sample) => sum + sample.bpm, 0) / samples.length) : "—"; return <tr key={session.id}><td>{session.userLabel || "Invitado"}</td><td>{dateLabel(session.endedAt)}</td><td>{session.trainingName || session.trainingType}</td><td>{session.mode}</td><td>{durationLabel(session.durationSeconds || 0)}</td><td>{avg}</td><td>{session.trackCount || 0}</td></tr>; })}</tbody></table></div>{!filtered.sessions.length && <p>Aún no hay sesiones completadas.</p>}</section>
  </main>;
}

export default AdminPage;
