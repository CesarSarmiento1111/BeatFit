import { createContext, useCallback, useContext, useRef, useState } from "react";
import { selectRandomTrackForSession } from "../utils/heartRateAdaptation";
import { buildTrainingSummary } from "../utils/trainingSummary";
import { createTrainingSession } from "../utils/trainingSession";
import { getAnalyticsVisitorId, recordAnalyticsSession } from "../utils/analytics";

const TrainingContext = createContext();

const EMPTY_SESSION = {
  mode: null,
  isTrial: false,
  trialSongsCompleted: 0,
  trialLimitReached: false,
  trainingType: null,
  startedAtMs: null,
  startedAt: null,
  heartRateSamples: [],
  playedTrackIds: [],
  lastTrackId: "",
  trackCycles: {},
  simulatedHeartRate: null,
  simulationActive: false,
  autoSimulation: false,
  engineSessionId: null,
  completion: null
};

export function TrainingProvider({ children }) {
  const [trainingSession, setTrainingSession] = useState(EMPTY_SESSION);
  const sessionRef = useRef(EMPTY_SESSION);

  const updateSession = useCallback((update) => {
    const next = update(sessionRef.current);
    sessionRef.current = next;
    setTrainingSession(next);
    return next;
  }, []);

  const setTrainingMode = useCallback((mode, isTrial = false, resetTrial = false) => {
    updateSession((current) => ({
      ...EMPTY_SESSION,
      mode,
      isTrial: Boolean(isTrial),
      trialSongsCompleted: isTrial && current.isTrial && !resetTrial ? current.trialSongsCompleted : 0,
      trialLimitReached: isTrial && current.isTrial && !resetTrial ? current.trialLimitReached : false
    }));
  }, [updateSession]);

  const countTrialSong = useCallback(() => {
    let limitReached = false;
    updateSession((current) => {
      if (!current.isTrial || current.trialLimitReached) {
        limitReached = Boolean(current.trialLimitReached);
        return current;
      }
      const trialSongsCompleted = current.trialSongsCompleted + 1;
      limitReached = trialSongsCompleted >= 5;
      return { ...current, trialSongsCompleted, trialLimitReached: limitReached };
    });
    return limitReached;
  }, [updateSession]);

  const startTrainingSession = useCallback((trainingType) => {
    return updateSession((current) => {
      if (current.trainingType === trainingType && current.startedAtMs != null && !current.completion) {
        return current;
      }
      return {
        ...createTrainingSession({
          mode: current.mode,
          trainingType,
          startedAtMs: performance.now(),
          startedAt: new Date().toISOString()
        }),
        isTrial: current.isTrial,
        trialSongsCompleted: current.trialSongsCompleted,
        trialLimitReached: current.trialLimitReached
      };
    });
  }, [updateSession]);

  const recordHeartRate = useCallback((bpm) => {
    const session = sessionRef.current;
    if (session.mode !== "wearable" || session.startedAtMs == null || session.completion) return;
    const sample = {
      bpm: Math.round(Number(bpm)),
      elapsedSeconds: Math.max(0, Math.floor((performance.now() - session.startedAtMs) / 1000))
    };
    updateSession((current) => ({
      ...current,
      heartRateSamples: [...current.heartRateSamples, sample]
    }));
  }, [updateSession]);

  const setSimulatedHeartRate = useCallback((bpm) => {
    const value = Math.max(55, Math.min(200, Math.round(Number(bpm))));
    updateSession((current) => current.mode === "wearable" && current.startedAtMs != null && !current.completion
      ? { ...current, simulatedHeartRate: value }
      : current);
  }, [updateSession]);

  const setSimulationActive = useCallback((active) => {
    updateSession((current) => current.mode === "wearable" && current.startedAtMs != null && !current.completion
      ? { ...current, simulationActive: Boolean(active), autoSimulation: active ? current.autoSimulation : false }
      : current);
  }, [updateSession]);

  const setAutoSimulation = useCallback((active) => {
    updateSession((current) => current.mode === "wearable" && current.startedAtMs != null && !current.completion
      ? { ...current, autoSimulation: current.simulationActive && Boolean(active) }
      : current);
  }, [updateSession]);

  const selectTrackForSession = useCallback((tracks, zone, currentIndex = -1, random = Math.random) => {
    const current = sessionRef.current;
    const selection = selectRandomTrackForSession(tracks, zone, currentIndex, {
      playedTrackIds: current.playedTrackIds || [],
      lastTrackId: current.lastTrackId || "",
      trackCycles: current.trackCycles || {},
      random
    });
    if (selection.index >= 0) {
      updateSession((session) => ({
        ...session,
        playedTrackIds: selection.playedTrackIds,
        lastTrackId: selection.lastTrackId,
        trackCycles: selection.trackCycles
      }));
    }
    return selection.index;
  }, [updateSession]);

  const markTrackPlayed = useCallback((trackOrId) => {
    const trackId = typeof trackOrId === "string" ? trackOrId : trackOrId?.id;
    if (!trackId) return;
    const musicRange = typeof trackOrId === "object" ? (trackOrId?.musicRange || trackOrId?.music_range || "") : "";
    updateSession((session) => {
      const playedTrackIds = session.playedTrackIds || [];
      const trackCycles = session.trackCycles || {};
      const cycle = musicRange ? trackCycles[musicRange] || [] : [];
      const alreadyInCycle = cycle.includes(trackId);
      if (playedTrackIds.includes(trackId) && session.lastTrackId === trackId && (!musicRange || alreadyInCycle)) return session;
      return {
        ...session,
        playedTrackIds: playedTrackIds.includes(trackId) ? playedTrackIds : [...playedTrackIds, trackId],
        lastTrackId: trackId,
        trackCycles: musicRange && !alreadyInCycle
          ? { ...trackCycles, [musicRange]: [...cycle, trackId] }
          : trackCycles
      };
    });
  }, [updateSession]);

  const resetTrainingRun = useCallback(() => {
    updateSession((current) => ({
      ...EMPTY_SESSION,
      mode: current.mode,
      isTrial: current.isTrial,
      trialSongsCompleted: current.trialSongsCompleted,
      trialLimitReached: current.trialLimitReached
    }));
  }, [updateSession]);

  const completeTrainingSession = useCallback(() => {
    const current = sessionRef.current;
    if (current.completion) return current.completion;
    if (current.startedAtMs == null || !current.mode || !current.trainingType) return null;

    const endedAtMs = performance.now();
    const completion = buildTrainingSummary({
      mode: current.mode,
      trainingType: current.trainingType,
      startedAt: current.startedAt,
      durationSeconds: Math.max(0, Math.floor((endedAtMs - current.startedAtMs) / 1000)),
      heartRateSamples: current.heartRateSamples
    });
    const visitorId = getAnalyticsVisitorId();
    recordAnalyticsSession({
      userId: visitorId,
      userLabel: `Visitante ${visitorId.slice(-4)}`,
      trainingType: completion.trainingType,
      trainingName: completion.trainingName,
      mode: completion.mode,
      durationSeconds: completion.durationSeconds,
      heartRateSamples: current.heartRateSamples,
      trackCount: current.playedTrackIds?.length || 0
    });
    updateSession((session) => ({ ...session, completion }));
    return completion;
  }, [updateSession]);

  const setEngineSessionId = useCallback((engineSessionId) => {
    updateSession((session) => ({ ...session, engineSessionId }));
  }, [updateSession]);

  const clearTrainingSession = useCallback(() => {
    sessionRef.current = EMPTY_SESSION;
    setTrainingSession(EMPTY_SESSION);
  }, []);

  return (
    <TrainingContext.Provider value={{
      trainingSession,
      setTrainingMode,
      countTrialSong,
      startTrainingSession,
      setEngineSessionId,
      recordHeartRate,
      setSimulatedHeartRate,
      setSimulationActive,
      setAutoSimulation,
      selectTrackForSession,
      markTrackPlayed,
      resetTrainingRun,
      completeTrainingSession,
      clearTrainingSession
    }}>
      {children}
    </TrainingContext.Provider>
  );
}

export function useTraining() {
  const context = useContext(TrainingContext);
  if (!context) throw new Error("useTraining must be used within TrainingProvider");
  return context;
}
