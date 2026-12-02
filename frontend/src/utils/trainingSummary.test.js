import assert from "node:assert/strict";
import test from "node:test";
import { buildTrainingSummary, formatTrainingDuration } from "./trainingSummary.js";

test("manual summaries contain duration and no physiological values", () => {
  const summary = buildTrainingSummary({
    mode: "manual",
    trainingType: "running",
    startedAt: "2026-11-29T12:00:00.000Z",
    durationSeconds: 125,
    heartRateSamples: [{ bpm: 90 }, { bpm: 110 }]
  });

  assert.equal(summary.durationSeconds, 125);
  assert.equal(summary.trainingName, "Running");
  assert.equal(summary.heartRateStats, null);
  assert.equal("average" in summary, false);
});

test("wearable statistics are calculated from recorded samples only", () => {
  const summary = buildTrainingSummary({
    mode: "wearable",
    trainingType: "cycling",
    durationSeconds: 600,
    heartRateSamples: [{ bpm: 80 }, { bpm: 100 }, { bpm: 120 }]
  });

  assert.deepEqual(summary.heartRateStats, { average: 100, minimum: 80, maximum: 120, sampleCount: 3 });
});

test("wearable summaries avoid invented stats when there are too few samples", () => {
  const summary = buildTrainingSummary({
    mode: "wearable",
    trainingType: "hiking",
    durationSeconds: 2,
    heartRateSamples: [{ bpm: 92 }]
  });

  assert.equal(summary.heartRateStats, null);
  assert.equal(formatTrainingDuration(3661), "1:01:01");
});
