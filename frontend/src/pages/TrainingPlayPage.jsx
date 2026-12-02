import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { fetchMusicCatalog } from "../api/musicApi";
import { useAuth } from "../context/AuthContext";
import { useTraining } from "../context/TrainingContext";
import { INITIAL_SIMULATED_HEART_RATE, selectTrackForNextControl, stableZoneForHeartRate, zoneForHeartRate } from "../utils/heartRateAdaptation";

const TRAINING_NAMES = { running: "Running", lifting: "Lifting", hiking: "Hiking", crossfit: "Crossfit", hiit: "HIIT", cycling: "Cycling", mindfulness: "Mindfulness" };
const TRAINING_ICONS = { running: "🏃", lifting: "🏋️", hiking: "🥾", crossfit: "💪", hiit: "⚡", cycling: "🚴", mindfulness: "🧘" };
const INITIAL_HEART_RATE = INITIAL_SIMULATED_HEART_RATE;
const CATALOG_REFRESH_MS = 60_000;

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function WearablePanel({ onZoneChange, currentTrack }) {
  const {
    trainingSession,
    recordHeartRate,
    setSimulatedHeartRate,
    setSimulationActive: updateSimulationActive,
    setAutoSimulation: updateAutoSimulation
  } = useTraining();
  const heartRate = trainingSession.simulatedHeartRate ?? INITIAL_HEART_RATE;
  const simulationActive = trainingSession.simulationActive;
  const autoSimulation = trainingSession.autoSimulation;
  const [zone, setZone] = useState(() => zoneForHeartRate(heartRate));
  const zoneRef = useRef(zone);
  const heartRateRef = useRef(heartRate);
  const initialSampleRecordedRef = useRef(false);
  const samples = trainingSession.heartRateSamples;

  useEffect(() => {
    if (trainingSession.startedAtMs == null || initialSampleRecordedRef.current) return;
    initialSampleRecordedRef.current = true;
    heartRateRef.current = heartRate;
    recordHeartRate(heartRate);
    onZoneChange(zoneRef.current);
  }, [heartRate, onZoneChange, recordHeartRate, trainingSession.startedAtMs]);

  useEffect(() => {
    heartRateRef.current = heartRate;
    const nextZone = zoneForHeartRate(heartRate);
    if (nextZone.id !== zoneRef.current.id) {
      zoneRef.current = nextZone;
      setZone(nextZone);
      onZoneChange(nextZone);
    }
  }, [heartRate, onZoneChange]);

  useEffect(() => {
    if (!simulationActive) return undefined;
    const timer = window.setInterval(() => recordHeartRate(heartRateRef.current), 5000);
    return () => window.clearInterval(timer);
  }, [recordHeartRate, simulationActive]);

  const changeHeartRate = useCallback((value) => {
    const bpm = Math.max(55, Math.min(200, Number(value)));
    heartRateRef.current = bpm;
    setSimulatedHeartRate(bpm);
    recordHeartRate(bpm);
    const nextZone = stableZoneForHeartRate(bpm, zoneRef.current.id);
    if (nextZone.id !== zoneRef.current.id) {
      zoneRef.current = nextZone;
      setZone(nextZone);
      onZoneChange(nextZone);
    }
  }, [onZoneChange, recordHeartRate, setSimulatedHeartRate]);

  useEffect(() => {
    if (!autoSimulation || !simulationActive) return undefined;
    const timer = window.setInterval(() => {
      const delta = Math.random() > 0.52 ? 1 : -1;
      changeHeartRate(Math.max(65, Math.min(190, heartRateRef.current + delta)));
    }, 1800);
    return () => window.clearInterval(timer);
  }, [autoSimulation, changeHeartRate, simulationActive]);

  const recentSamples = samples.slice(-24);
  const barWidth = Math.max(6, Math.floor(100 / Math.max(recentSamples.length, 1)) - 2);
  const requestedRange = `${zone.musicMin} - ${zone.musicMax}`;
  const adaptationPending = Boolean(currentTrack?.musicRange && currentTrack.musicRange !== requestedRange);

  return (
    <section className="heart-card" aria-label="Simulación de smartwatch">
      <div className="local-player-heading">
        <div><span className="section-eyebrow">SEÑAL DE ENTRENAMIENTO</span><h2>Smartwatch</h2></div>
        <button type="button" className={simulationActive ? "connection-pill connected" : "connection-pill"} onClick={() => updateSimulationActive(!simulationActive)}><span />{simulationActive ? "Simulación activa" : "Desconectado"}</button>
      </div>
      <p className="heart-caption">Frecuencia cardíaca actual</p>
      <div className="heart-reading"><strong>{heartRate}</strong><span>BPM</span><i aria-hidden="true">♥</i></div>
      <div className="heart-zone"><div><span>Rango actual</span><strong>{zone.label}</strong></div><span className="zone-range">Música {zone.musicMin}–{zone.musicMax}</span></div>
      <div className="bpm-evolution" role="img" aria-label={`Evolución de frecuencia cardíaca, ${samples.length} mediciones registradas`}>
        <div className="bpm-evolution-heading"><span>Evolución durante la sesión</span><small>{samples.length} mediciones</small></div>
        <div className="bpm-bars">{recentSamples.map((sample, index) => <span key={`${sample.elapsedSeconds}-${index}`} title={`${sample.bpm} BPM`} style={{ height: `${Math.max(8, Math.min(100, ((sample.bpm - 50) / 170) * 100))}%`, width: `${barWidth}%` }} />)}</div>
      </div>
      <label className="heart-slider-label" htmlFor="heart-rate-slider">Ajustar pulsaciones</label>
      <input id="heart-rate-slider" className="heart-slider" type="range" min="55" max="200" value={heartRate} onChange={(event) => changeHeartRate(event.target.value)} disabled={!simulationActive} style={{ "--range-progress": `${((heartRate - 55) / 145) * 100}%` }} />
      <div className="range-labels"><span>55 BPM</span><span>200 BPM</span></div>
      <label className="auto-simulation"><input type="checkbox" checked={autoSimulation} onChange={(event) => updateAutoSimulation(event.target.checked)} disabled={!simulationActive} /><span>Simular variación automática</span></label>
      {adaptationPending ? <div className="adaptation-card"><span className="adaptation-pulse">↗</span><div><small>ADAPTACIÓN PENDIENTE · {zone.music}</small><p>La pista actual continúa</p><span>Al terminar, se elegirá una canción de esta zona o la carpeta alternativa más cercana. La selección usa la frecuencia cardíaca más reciente.</span></div></div> : null}
      <p className="simulation-note">Datos simulados para demostración. No se conecta a un dispositivo real.</p>
    </section>
  );
}

function TrainingPlayPage() {
  const { trainingType } = useParams();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const {
    trainingSession,
    startTrainingSession,
    completeTrainingSession,
    resetTrainingRun,
    selectTrackForSession,
    markTrackPlayed,
    countTrialSong
  } = useTraining();
  const audioRef = useRef(null);
  const currentIndexRef = useRef(-1);
  const tracksRef = useRef([]);
  const desiredZoneRef = useRef(null);
  const autoPlayNextRef = useRef(false);
  const playbackGenerationRef = useRef(0);
  const endedGenerationRef = useRef(-1);
  const refreshCatalogRef = useRef(null);
  const catalogRequestRef = useRef(0);

  const [tracks, setTracks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [position, setPosition] = useState(0);
  const [catalogStatus, setCatalogStatus] = useState("loading");
  const [catalogMessage, setCatalogMessage] = useState("");
  const [error, setError] = useState("");
  const [isFinishing, setIsFinishing] = useState(false);
  const [showTrialPrompt, setShowTrialPrompt] = useState(false);

  const activity = String(trainingType || "running").toLowerCase();
  const trainingName = TRAINING_NAMES[activity] || "Entrenamiento";
  const trainingIcon = TRAINING_ICONS[activity] || "🏋️";
  const manualMode = trainingSession.mode === "manual";
  const wearableMode = trainingSession.mode === "wearable";
  const trialLimitReached = trainingSession.isTrial && trainingSession.trialLimitReached;
  const currentTrack = tracks[currentIndex] || null;
  const progress = useMemo(() => duration ? Math.min(100, (position / duration) * 100) : 0, [position, duration]);

  useEffect(() => {
    if (trainingSession.trialLimitReached) setShowTrialPrompt(true);
  }, [trainingSession.trialLimitReached]);

  useEffect(() => {
    if (!trainingSession.mode) {
      navigate("/training", { replace: true });
      return;
    }
    const isSameActiveRun = trainingSession.trainingType === activity
      && trainingSession.startedAtMs != null
      && !trainingSession.completion;
    const session = startTrainingSession(activity);
    desiredZoneRef.current = session.mode === "wearable"
      ? zoneForHeartRate(session.simulatedHeartRate ?? INITIAL_HEART_RATE)
      : null;
    if (!isSameActiveRun) {
      audioRef.current?.pause();
      if (audioRef.current) {
        audioRef.current.removeAttribute("src");
        audioRef.current.load();
      }
      tracksRef.current = [];
      currentIndexRef.current = -1;
      setTracks([]);
      setCurrentIndex(-1);
      setPosition(0);
      setDuration(0);
      setElapsedTime(0);
      setIsPlaying(false);
      setError("");
      setCatalogMessage("");
      setCatalogStatus("loading");
      setIsFinishing(false);
      autoPlayNextRef.current = false;
      playbackGenerationRef.current += 1;
      endedGenerationRef.current = -1;
    }
  }, [activity, navigate, startTrainingSession, trainingSession.mode]);

  useEffect(() => {
    if (trainingSession.startedAtMs == null) return undefined;
    const updateElapsed = () => setElapsedTime(Math.floor((performance.now() - trainingSession.startedAtMs) / 1000));
    updateElapsed();
    const timer = window.setInterval(updateElapsed, 500);
    return () => window.clearInterval(timer);
  }, [trainingSession.startedAtMs]);

  const activateTrack = useCallback((index, { autoplay = true, restart = false, countDeparture = true } = {}) => {
    if (index < 0 || index >= tracksRef.current.length) return;
    if (countDeparture && trainingSession.isTrial && currentIndexRef.current >= 0 && currentIndexRef.current !== index) {
      if (countTrialSong()) {
        audioRef.current?.pause();
        return;
      }
    }
    markTrackPlayed(tracksRef.current[index]);
    if (currentIndexRef.current === index) {
      if (restart && audioRef.current) {
        playbackGenerationRef.current += 1;
        endedGenerationRef.current = -1;
        audioRef.current.currentTime = 0;
      }
      if (autoplay) audioRef.current?.play().catch(() => setError("No se pudo reproducir esta canción. Prueba con otra pista."));
      return;
    }
    currentIndexRef.current = index;
    playbackGenerationRef.current += 1;
    endedGenerationRef.current = -1;
    autoPlayNextRef.current = autoplay;
    setCurrentIndex(index);
    setPosition(0);
    setDuration(0);
    setError("");
  }, [countTrialSong, markTrackPlayed, trainingSession.isTrial]);

  const refreshCatalog = useCallback(async () => {
    const requestId = ++catalogRequestRef.current;
    setCatalogStatus("loading");
    try {
      const catalogTracks = await fetchMusicCatalog();
      if (requestId !== catalogRequestRef.current) return;
      const nextTracks = manualMode ? catalogTracks : catalogTracks.filter((track) => track.musicRange);
      if (!manualMode && !desiredZoneRef.current) desiredZoneRef.current = zoneForHeartRate(INITIAL_HEART_RATE);
      const activeId = tracksRef.current[currentIndexRef.current]?.id;
      let mergedTracks = nextTracks;
      const retainedTrack = tracksRef.current.find((track) => track.id === activeId);
      const audio = audioRef.current;
      const keepPlayingTrack = audio && !audio.ended && (!audio.paused || audio.currentTime > 0);
      if (retainedTrack && !nextTracks.some((track) => track.id === activeId) && keepPlayingTrack) {
        mergedTracks = [...nextTracks, { ...retainedTrack, unavailable: true }];
      }

      tracksRef.current = mergedTracks;
      setTracks(mergedTracks);
      setCatalogMessage("");
      setCatalogStatus(nextTracks.length ? "ready" : "empty");
      const retainedIndex = mergedTracks.findIndex((track) => track.id === activeId);
      const initialIndex = retainedIndex >= 0
        ? retainedIndex
        : manualMode
          ? mergedTracks.findIndex((track) => !track.unavailable)
          : desiredZoneRef.current
            ? selectTrackForSession(mergedTracks, desiredZoneRef.current)
            : mergedTracks.findIndex((track) => !track.unavailable);
      currentIndexRef.current = initialIndex;
      setCurrentIndex(initialIndex);
    } catch (catalogError) {
      if (requestId !== catalogRequestRef.current) return;
      setCatalogStatus(tracksRef.current.length ? "ready" : "error");
      setCatalogMessage(catalogError.message || "La biblioteca del servidor no está disponible.");
    }
  }, [manualMode, selectTrackForSession]);

  refreshCatalogRef.current = refreshCatalog;
  useEffect(() => {
    if (trainingSession.startedAtMs == null) return undefined;
    let active = true;
    const load = async () => { if (active) await refreshCatalog(); };
    load();
    const timer = window.setInterval(load, CATALOG_REFRESH_MS);
    return () => { active = false; catalogRequestRef.current += 1; window.clearInterval(timer); };
  }, [refreshCatalog, trainingSession.startedAtMs]);

  const handleZoneChange = useCallback((zone) => {
    desiredZoneRef.current = zone;
  }, []);

  const currentAudioUrl = currentTrack?.audioUrl || "";
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!currentAudioUrl) {
      autoPlayNextRef.current = false;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      return;
    }
    audio.src = currentAudioUrl;
    audio.load();
    if (autoPlayNextRef.current) {
      autoPlayNextRef.current = false;
      audio.play().catch(() => setError("No se pudo reproducir esta canción. Comprueba que siga disponible en el servidor."));
    }
  }, [currentAudioUrl]);

  useEffect(() => { if (audioRef.current) audioRef.current.volume = volume; }, [volume]);
  useEffect(() => () => {
    audioRef.current?.pause();
    if (audioRef.current) { audioRef.current.removeAttribute("src"); audioRef.current.load(); }
  }, []);

  const togglePlay = async () => {
    if (!currentTrack || !audioRef.current) return;
    try {
      if (audioRef.current.paused) { await audioRef.current.play(); setError(""); }
      else audioRef.current.pause();
    } catch { setError("No se pudo reproducir esta canción. Comprueba que siga disponible en el servidor."); }
  };

  const playTrack = (index) => activateTrack(index, { autoplay: true });

  const skip = (direction) => {
    if (trialLimitReached) return;
    if (trainingSession.isTrial && currentIndexRef.current >= 0 && countTrialSong()) {
      audioRef.current?.pause();
      return;
    }
    const nextIndex = wearableMode && direction > 0
      ? selectTrackForSession(tracksRef.current, desiredZoneRef.current, currentIndexRef.current)
      : selectTrackForNextControl(tracksRef.current, { currentIndex: currentIndexRef.current, direction });
    if (nextIndex < 0) return;
    activateTrack(nextIndex, {
      autoplay: true,
      restart: nextIndex === currentIndexRef.current,
      countDeparture: false
    });
  };

  const handleTrackEnded = (event) => {
    const audio = event.currentTarget;
    const generation = playbackGenerationRef.current;
    if (!audio.ended || endedGenerationRef.current === generation) return;
    endedGenerationRef.current = generation;

    if (trainingSession.isTrial && countTrialSong()) return;

    let nextIndex;
    if (manualMode) {
      const available = tracksRef.current.map((track, index) => ({ track, index })).filter(({ track }) => !track.unavailable);
      const currentPosition = available.findIndex(({ index }) => index === currentIndexRef.current);
      nextIndex = available.length ? available[(Math.max(0, currentPosition) + 1) % available.length].index : -1;
    } else {
      nextIndex = desiredZoneRef.current
        ? selectTrackForSession(tracksRef.current, desiredZoneRef.current, currentIndexRef.current)
        : -1;
    }
    if (nextIndex < 0) return;
    activateTrack(nextIndex, { autoplay: true, restart: nextIndex === currentIndexRef.current, countDeparture: false });
  };

  const handleFinishSession = () => {
    if (isFinishing) return;
    setIsFinishing(true);
    audioRef.current?.pause();
    const summary = completeTrainingSession();
    if (!summary) {
      setIsFinishing(false);
      setError("No se pudo calcular el cierre de esta sesión. Intenta iniciar el entrenamiento de nuevo.");
      return;
    }
    navigate("/training/summary");
  };

  const handleBackToTraining = () => {
    audioRef.current?.pause();
    resetTrainingRun();
    navigate("/training/select-type");
  };

  const emptyCatalog = catalogStatus === "empty";
  const progressPercent = `${progress}%`;

  return (
    <main className="training-play-layout">
      <header className="training-play-header">
        <button type="button" className="ghost-btn back-btn" onClick={handleBackToTraining}>← Atrás</button>
        <button type="button" className="ghost-btn" onClick={() => trainingSession.isTrial ? navigate("/") : logout()}>{trainingSession.isTrial ? "Salir de la prueba" : "Cerrar sesión"}</button>
      </header>

      <section className="training-play-content training-play-expanded">
        <div className="training-type-display"><div className="training-type-icon">{trainingIcon}</div><h1>{trainingName}</h1></div>
        <div className="timer-container"><div className="timer-display">{formatTime(elapsedTime)}</div><p className="timer-label">Duración del entrenamiento</p></div>
        {trainingSession.isTrial ? <p className="trial-song-counter" role="status">{trialLimitReached ? "Has usado tus 5 canciones de prueba." : `Prueba gratis · ${5 - trainingSession.trialSongsCompleted} canciones disponibles`}</p> : null}

        <div className={manualMode ? "training-demo-grid manual-player-grid" : "training-demo-grid"}>
          <section className="music-player local-player" aria-label="Reproductor de música local">
            <div className="local-player-heading"><div><span className="section-eyebrow">MÚSICA DEL SERVIDOR</span><h2>Reproductor BeatFit</h2><p className="library-source-note">Biblioteca de música configurada en el servidor</p></div><button type="button" className="catalog-refresh-btn" onClick={() => refreshCatalogRef.current?.()} disabled={catalogStatus === "loading"}>↻ Actualizar</button></div>
            <audio ref={audioRef} preload="metadata" onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)} onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)} onEnded={handleTrackEnded} onError={() => currentTrack && setError(`No se pudo reproducir “${currentTrack.name}”. Comprueba que el archivo siga disponible en la biblioteca del servidor.`)} />
            <div className="local-track-art">♫</div>
            <div className="player-info"><p className="now-playing">{currentTrack?.name || (catalogStatus === "loading" ? "Buscando música…" : "Aún no hay música disponible")}</p><p className="track-artist">{currentTrack ? (currentTrack.artist || "Artista no disponible") : (catalogStatus === "ready" ? "Catálogo del servidor BeatFit" : "MP3, WAV y formatos compatibles")}</p>{wearableMode && currentTrack?.musicRange ? <p className="library-source-note">Canción de la carpeta {currentTrack.musicRange} BPM</p> : null}</div>
            <div className="player-progress"><input className="seek-slider" aria-label="Posición de reproducción" type="range" min="0" max={duration || 0} step="1" value={Math.min(position, duration || 0)} disabled={!currentTrack} style={{ "--range-progress": progressPercent }} onChange={(event) => { const value = Number(event.target.value); setPosition(value); if (audioRef.current) audioRef.current.currentTime = value; }} /><div className="progress-time"><span>{formatTime(position)}</span><span>{formatTime(duration)}</span></div></div>
            <div className="player-controls"><button type="button" className="control-btn" title="Anterior" aria-label="Anterior" disabled={trialLimitReached || !tracks.some((track) => !track.unavailable)} onClick={() => skip(-1)}>⏮</button><button type="button" className="player-btn play-pause-btn" title={isPlaying ? "Pausar" : "Reproducir"} aria-label={isPlaying ? "Pausar" : "Reproducir"} disabled={!currentTrack || trialLimitReached} onClick={togglePlay}>{isPlaying ? "⏸" : "▶"}</button><button type="button" className="control-btn" title="Siguiente" aria-label="Siguiente" disabled={trialLimitReached || !tracks.some((track) => !track.unavailable)} onClick={() => skip(1)}>⏭</button></div>
            <label className="volume-control">🔊 Volumen <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => { const value = Number(event.target.value); setVolume(value); if (audioRef.current) audioRef.current.volume = value; }} /><span>{Math.round(volume * 100)}%</span></label>
            {catalogMessage ? <div className="api-error catalog-error" role="status"><p>{catalogMessage}</p></div> : null}
            {emptyCatalog ? <p className="empty-playlist library-empty">{wearableMode ? "Todavía no hay canciones clasificadas en las carpetas BPM del servidor. Cuando estén disponibles, BeatFit las seleccionará según la zona cardíaca." : "El servidor todavía no tiene canciones disponibles. El administrador puede añadir archivos compatibles a la biblioteca BeatFit y volver a actualizar el catálogo."}</p> : null}
            <div className="player-playlist"><div className="playlist-title"><h3>Lista de reproducción</h3><span>{tracks.filter((track) => !track.unavailable).length} pistas</span></div>{tracks.length ? <ul className="local-track-list">{tracks.map((track, index) => <li key={track.id}><button type="button" className={index === currentIndex ? "track-row active" : "track-row"} onClick={() => playTrack(index)} disabled={track.unavailable || trialLimitReached}><span className="track-number">{index === currentIndex && isPlaying ? "♫" : String(index + 1).padStart(2, "0")}</span><span className="track-row-copy"><strong>{track.name}</strong><small>{track.artist || "Artista no disponible"}</small></span><span className="track-row-play">{index === currentIndex && isPlaying ? "Ⅱ" : "▶"}</span></button></li>)}</ul> : !emptyCatalog && catalogStatus === "loading" ? <p className="empty-playlist">Conectando con el catálogo musical…</p> : null}</div>
          </section>

          {wearableMode ? <WearablePanel key={trainingSession.startedAtMs ?? "new-session"} onZoneChange={handleZoneChange} currentTrack={currentTrack} /> : null}
        </div>
        {error ? <div className="api-error" role="alert"><p>{error}</p></div> : null}
        <button type="button" className="finish-btn" onClick={handleFinishSession} disabled={isFinishing}>{isFinishing ? "Cerrando sesión…" : "Terminar sesión"}</button>
      </section>
      {showTrialPrompt ? (
        <div className="terms-modal-backdrop" role="presentation">
          <section className="terms-modal trial-prompt" role="dialog" aria-modal="true" aria-labelledby="trial-prompt-title">
            <span className="section-eyebrow">PRUEBA COMPLETADA</span>
            <h2 id="trial-prompt-title">¿Te gustó BeatFit?</h2>
            <div className="terms-modal-copy"><p>Ya escuchaste 5 canciones. Te invitamos a registrarte: <strong>¡es totalmente gratis!</strong> Crea tu cuenta para seguir disfrutando de la música mientras entrenas.</p></div>
            <button type="button" className="primary-btn terms-modal-accept" onClick={() => navigate("/")}>Registrarme gratis</button>
            <button type="button" className="trial-continue-btn" onClick={() => setShowTrialPrompt(false)}>Cerrar y seguir con el entrenamiento</button>
          </section>
        </div>
      ) : null}
    </main>
  );
}

export default TrainingPlayPage;
