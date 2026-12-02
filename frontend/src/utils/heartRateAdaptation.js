export const INITIAL_SIMULATED_HEART_RATE = 90;

export const MUSIC_ZONES = [
  { id: "hr-0-105", heartRateMin: 0, heartRateMax: 105, musicMin: 85, musicMax: 105 },
  { id: "hr-106-125", heartRateMin: 106, heartRateMax: 125, musicMin: 110, musicMax: 125 },
  { id: "hr-126-138", heartRateMin: 126, heartRateMax: 138, musicMin: 126, musicMax: 138 },
  { id: "hr-139-170", heartRateMin: 139, heartRateMax: 170, musicMin: 138, musicMax: 155 },
  { id: "hr-171-plus", heartRateMin: 171, heartRateMax: 229, musicMin: 155, musicMax: 175 }
];

function withLabels(zone) {
  const heartRateLabel = zone.heartRateMin === 0
    ? `≤${zone.heartRateMax} BPM`
    : zone.heartRateMax === 229
      ? `>170 BPM`
      : `${zone.heartRateMin}–${zone.heartRateMax} BPM`;
  return {
    ...zone,
    label: heartRateLabel,
    music: `Música ${zone.musicMin}–${zone.musicMax} BPM`
  };
}

export function zoneForHeartRate(bpm) {
  const value = Math.max(0, Math.min(229, Number(bpm) || 0));
  const zone = MUSIC_ZONES.find(({ heartRateMin, heartRateMax }) => value >= heartRateMin && value <= heartRateMax);
  return withLabels(zone || MUSIC_ZONES[MUSIC_ZONES.length - 1]);
}

export function stableZoneForHeartRate(bpm) {
  // Keep the public helper used by the wearable panel, but map directly through
  // the central table so every reported change immediately updates the target.
  return zoneForHeartRate(bpm);
}

function rangeFromTrack(track) {
  const match = String(track.musicRange || track.music_range || "").match(/^\s*(\d{2,3})\s*-\s*(\d{2,3})\s*$/);
  if (!match) return null;
  const min = Number(match[1]);
  const max = Number(match[2]);
  return min <= max ? { min, max } : null;
}

function rangeDistance(requested, candidate) {
  const center = (requested.musicMin + requested.musicMax) / 2;
  return Math.abs(center - (candidate.min + candidate.max) / 2);
}

export function getTrackCandidatesForZone(tracks, zone) {
  const classified = tracks.map((track, index) => {
    const range = rangeFromTrack(track);
    if (!range || track.unavailable) return null;
    return { track, index, range };
  }).filter(Boolean);

  const exact = classified.filter(({ range }) => range.min === zone.musicMin && range.max === zone.musicMax);
  if (exact.length) return exact;
  if (!classified.length) return [];

  const nearestDistance = Math.min(...classified.map(({ range }) => rangeDistance(zone, range)));
  return classified.filter(({ range }) => rangeDistance(zone, range) === nearestDistance);
}

function trackKey(track) {
  return String(track.id ?? track.name ?? "");
}

function pickCandidate(candidates, playedTrackIds, lastTrackId, random) {
  if (!candidates.length) return -1;
  const played = new Set(playedTrackIds);
  const unplayed = candidates.filter(({ track }) => !played.has(trackKey(track)));
  const notLast = candidates.filter(({ track }) => trackKey(track) !== lastTrackId);
  const pool = unplayed.length ? unplayed : notLast.length ? notLast : candidates;
  const randomValue = Math.max(0, Math.min(0.999999999, Number(random()) || 0));
  return pool[Math.floor(randomValue * pool.length)].index;
}

export function selectRandomTrackForSession(tracks, zone, currentIndex = -1, {
  playedTrackIds = [],
  lastTrackId = "",
  trackCycles = {},
  random = Math.random
} = {}) {
  const candidates = getTrackCandidatesForZone(tracks, zone);
  if (!candidates.length) {
    return { index: -1, playedTrackIds, lastTrackId, cycleReset: false };
  }

  const cycleKey = [...new Set(candidates.map(({ range }) => `${range.min} - ${range.max}`))].sort().join("|");
  const currentCycle = trackCycles[cycleKey] || [];
  const cycleHistory = new Set(currentCycle);
  const cycleReset = candidates.every(({ track }) => cycleHistory.has(trackKey(track)));
  const historyForSelection = cycleReset ? [] : currentCycle;
  const lastSelected = lastTrackId || trackKey(tracks[currentIndex] || {});
  const index = pickCandidate(candidates, historyForSelection, lastSelected, random);
  const selectedId = trackKey(tracks[index]);
  const nextPlayedTrackIds = playedTrackIds.includes(selectedId)
    ? playedTrackIds
    : [...playedTrackIds, selectedId];
  const nextCycle = historyForSelection.includes(selectedId)
    ? historyForSelection
    : [...historyForSelection, selectedId];
  return {
    index,
    playedTrackIds: nextPlayedTrackIds,
    lastTrackId: selectedId || lastTrackId,
    trackCycles: { ...trackCycles, [cycleKey]: nextCycle },
    cycleReset
  };
}

export function selectTrackForNextControl(tracks, { currentIndex = -1, direction = 1 } = {}) {
  const available = tracks
    .map((track, index) => ({ track, index }))
    .filter(({ track }) => !track.unavailable);
  if (!available.length) return -1;
  const currentPosition = available.findIndex(({ index }) => index === currentIndex);
  const nextPosition = currentPosition < 0
    ? 0
    : (currentPosition + direction + available.length) % available.length;
  return available[nextPosition].index;
}
