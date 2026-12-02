import assert from "node:assert/strict";
import test from "node:test";
import { createTrainingSession } from "./trainingSession.js";
import { zoneForHeartRate } from "./heartRateAdaptation.js";

test("new wearable sessions start at 90 BPM with a clean simulation state", () => {
  const first = createTrainingSession({ mode: "wearable", trainingType: "running", startedAtMs: 10, startedAt: "now" });
  assert.equal(first.simulatedHeartRate, 90);
  assert.equal(first.simulationActive, true);
  assert.equal(first.autoSimulation, false);
  assert.deepEqual(first.heartRateSamples, []);
  assert.deepEqual(first.playedTrackIds, []);
  assert.deepEqual(first.trackCycles, {});
  assert.equal(first.completion, null);

  const initialZone = zoneForHeartRate(first.simulatedHeartRate);
  assert.deepEqual([initialZone.musicMin, initialZone.musicMax], [85, 105]);

  const next = createTrainingSession({ mode: "wearable", trainingType: "cycling", startedAtMs: 20, startedAt: "later" });
  assert.equal(next.simulatedHeartRate, 90);
  assert.deepEqual(next.heartRateSamples, []);
  assert.equal(next.autoSimulation, false);
});

test("manual sessions contain no heart-rate simulation state", () => {
  const session = createTrainingSession({ mode: "manual", trainingType: "lifting", startedAtMs: 10, startedAt: "now" });
  assert.equal(session.simulatedHeartRate, null);
  assert.equal(session.simulationActive, false);
  assert.equal(session.autoSimulation, false);
});
