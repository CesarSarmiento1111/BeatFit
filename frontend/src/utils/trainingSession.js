import { INITIAL_SIMULATED_HEART_RATE } from "./heartRateAdaptation.js";

export function createTrainingSession({ mode, trainingType, startedAtMs, startedAt }) {
  const wearable = mode === "wearable";
  return {
    mode,
    trainingType,
    startedAtMs,
    startedAt,
    heartRateSamples: [],
    playedTrackIds: [],
    lastTrackId: "",
    trackCycles: {},
    simulatedHeartRate: wearable ? INITIAL_SIMULATED_HEART_RATE : null,
    simulationActive: wearable,
    autoSimulation: false,
    engineSessionId: null,
    completion: null
  };
}
