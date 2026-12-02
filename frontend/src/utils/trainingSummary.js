const TRAINING_TYPE_NAMES = {
  running: "Running",
  lifting: "Lifting",
  hiking: "Hiking",
  crossfit: "Crossfit",
  hiit: "HIIT",
  cycling: "Cycling",
  mindfulness: "Mindfulness"
};

export function buildTrainingSummary({ mode, trainingType, startedAt, durationSeconds, heartRateSamples = [] }) {
  const summary = {
    mode,
    trainingType,
    trainingName: TRAINING_TYPE_NAMES[trainingType] || "Entrenamiento",
    startedAt,
    durationSeconds: Math.max(0, Math.floor(Number(durationSeconds) || 0)),
    heartRateStats: null
  };

  if (mode !== "wearable") return summary;

  const samples = heartRateSamples
    .map((sample) => Number(sample.bpm))
    .filter((bpm) => Number.isFinite(bpm) && bpm > 0);
  if (samples.length < 2) return summary;

  summary.heartRateStats = {
    average: Math.round(samples.reduce((total, bpm) => total + bpm, 0) / samples.length),
    minimum: Math.min(...samples),
    maximum: Math.max(...samples),
    sampleCount: samples.length
  };
  return summary;
}

export function formatTrainingDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
}
