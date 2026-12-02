import assert from "node:assert/strict";
import test from "node:test";
import { selectRandomTrackForSession, selectTrackForNextControl, stableZoneForHeartRate, zoneForHeartRate } from "./heartRateAdaptation.js";

test("heart-rate examples map to the configured music folders", () => {
  const cases = [
    [90, 85, 105],
    [110, 110, 125],
    [135, 126, 138],
    [160, 138, 155],
    [171, 155, 175],
    [190, 155, 175]
  ];

  for (const [heartRate, musicMin, musicMax] of cases) {
    const zone = zoneForHeartRate(heartRate);
    assert.equal(zone.musicMin, musicMin, `${heartRate} BPM lower range`);
    assert.equal(zone.musicMax, musicMax, `${heartRate} BPM upper range`);
  }
});

test("latest heart-rate zone maps directly without accumulating older targets", () => {
  stableZoneForHeartRate(90);
  const latest = stableZoneForHeartRate(160);
  assert.equal(latest.musicMin, 138);
  assert.equal(latest.musicMax, 155);
  assert.deepEqual(stableZoneForHeartRate(90), zoneForHeartRate(90));
});

test("selects a track by its folder range and ignores track BPM values", () => {
  const tracks = [
    { name: "Slow track", bpm: 90, musicRange: "85 - 105" },
    { name: "Quick track", bpm: 90, musicRange: "110 - 125" }
  ];

  assert.equal(selectRandomTrackForSession(tracks, zoneForHeartRate(110), -1, { random: () => 0 }).index, 1);
});

test("wearable next control immediately selects the current heart-rate folder", () => {
  const tracks = [
    { name: "Current 90", musicRange: "85 - 105" },
    { name: "Intermediate", musicRange: "110 - 125" },
    { name: "Target 135", musicRange: "126 - 138" },
    { name: "High", musicRange: "155 - 175" }
  ];
  const currentZone = zoneForHeartRate(135);

  assert.equal(selectRandomTrackForSession(tracks, currentZone, 0, { random: () => 0 }).index, 2);
});

test("automatic track end uses only the latest heart-rate zone", () => {
  const tracks = [
    { name: "Initial zone", musicRange: "85 - 105" },
    { name: "Latest zone", musicRange: "126 - 138" },
    { name: "Intermediate zone", musicRange: "110 - 125" }
  ];
  let latestZone = zoneForHeartRate(90);
  latestZone = zoneForHeartRate(110);
  latestZone = zoneForHeartRate(135);

  assert.equal(selectRandomTrackForSession(tracks, latestZone, 0, { random: () => 0 }).index, 1);
});

test("manual next and wearable previous remain conventional playlist navigation", () => {
  const tracks = [
    { name: "Current", musicRange: "85 - 105" },
    { name: "Next", musicRange: "110 - 125" },
    { name: "Target", musicRange: "126 - 138" }
  ];
  const zone = zoneForHeartRate(135);

  assert.equal(selectTrackForNextControl(tracks, { currentIndex: 0, direction: 1, wearable: false, zone }), 1);
  assert.equal(selectTrackForNextControl(tracks, { currentIndex: 2, direction: -1 }), 1);
});

test("random session selection prefers unplayed songs, resets cycles, and excludes the last song", () => {
  const tracks = [
    { id: "a", name: "A", musicRange: "85 - 105" },
    { id: "b", name: "B", musicRange: "85 - 105" },
    { id: "c", name: "C", musicRange: "85 - 105" }
  ];
  const zone = zoneForHeartRate(90);
  const first = selectRandomTrackForSession(tracks, zone, -1, { random: () => 0 });
  assert.equal(first.index, 0);
  const second = selectRandomTrackForSession(tracks, zone, first.index, { ...first, random: () => 0.99 });
  assert.equal(second.index, 2);
  const third = selectRandomTrackForSession(tracks, zone, second.index, { ...second, random: () => 0 });
  assert.equal(third.index, 1);
  const nextCycle = selectRandomTrackForSession(tracks, zone, third.index, { ...third, random: () => 0 });
  assert.equal(nextCycle.cycleReset, true);
  assert.equal(nextCycle.index, 0);
  assert.deepEqual(nextCycle.playedTrackIds, ["a", "c", "b"]);
  assert.deepEqual(nextCycle.trackCycles["85 - 105"], ["a"]);
});

test("a one-song folder may repeat after its selection cycle is exhausted", () => {
  const tracks = [{ id: "only", name: "Only song", musicRange: "85 - 105" }];
  const first = selectRandomTrackForSession(tracks, zoneForHeartRate(90), -1, { random: () => 0.7 });
  const repeated = selectRandomTrackForSession(tracks, zoneForHeartRate(90), first.index, { ...first, random: () => 0.4 });

  assert.equal(repeated.index, 0);
  assert.equal(repeated.cycleReset, true);
});

test("returning to a prior zone keeps that folder's session history", () => {
  const tracks = [
    { id: "90-a", name: "90 A", musicRange: "85 - 105" },
    { id: "90-b", name: "90 B", musicRange: "85 - 105" },
    { id: "170-a", name: "170 A", musicRange: "138 - 155" }
  ];
  const first = selectRandomTrackForSession(tracks, zoneForHeartRate(90), -1, { random: () => 0 });
  const high = selectRandomTrackForSession(tracks, zoneForHeartRate(170), first.index, { ...first, random: () => 0 });
  const returned = selectRandomTrackForSession(tracks, zoneForHeartRate(90), high.index, { ...high, random: () => 0 });

  assert.equal(returned.index, 1);
  assert.deepEqual(returned.playedTrackIds, ["90-a", "170-a", "90-b"]);
});

test("falls back to the closest available folder and avoids consecutive repeats", () => {
  const tracks = [
    { name: "Current", musicRange: "85 - 105" },
    { name: "Closest fallback", musicRange: "126 - 138" },
    { name: "Farther fallback", musicRange: "155 - 175" }
  ];
  const zone = zoneForHeartRate(160);

  const fallback = selectRandomTrackForSession(tracks, zone, 0, { random: () => 0 });
  assert.equal(fallback.index, 1);
  const repeated = selectRandomTrackForSession(tracks, zone, fallback.index, { ...fallback, random: () => 0 });
  assert.equal(repeated.index, 1);
  assert.equal(selectRandomTrackForSession([], zone).index, -1);
});

test("does not select unavailable or unclassified tracks for wearable adaptation", () => {
  const tracks = [
    { name: "No category", bpm: 100 },
    { name: "Unavailable", musicRange: "85 - 105", unavailable: true }
  ];

  assert.equal(selectRandomTrackForSession(tracks, zoneForHeartRate(90)).index, -1);
});
