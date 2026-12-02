const DEFAULT_MUSIC_API_URL = `http://${window.location.hostname}:8081`;

export const MUSIC_API_URL = (
  import.meta.env.VITE_MUSIC_API_URL || DEFAULT_MUSIC_API_URL
).replace(/\/$/, "");

export async function fetchMusicCatalog() {
  let response;
  try {
    response = await fetch(`${MUSIC_API_URL}/api/v1/music/tracks`, { cache: "no-store" });
  } catch {
    throw new Error("No se pudo conectar con la biblioteca musical del servidor.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.message || "La biblioteca musical del servidor no está disponible. Inténtalo más tarde o contacta al administrador.");
  }

  return (Array.isArray(payload?.tracks) ? payload.tracks : []).map((track) => ({
    ...track,
    musicRange: track.music_range || "",
    audioUrl: new URL(track.audio_url, `${MUSIC_API_URL}/`).toString()
  }));
}
