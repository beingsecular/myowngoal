/**
 * Whisper Atelier v3 (whisperselling.xyz) — Deployment Config
 *
 * - Standalone on Heroku or localhost: automatically connects to window.location.origin.
 * - Frontend on Vercel (whisperselling.xyz) + Backend on Heroku:
 *   Set HEROKU_BACKEND_URL to your Heroku URL (e.g. https://api.whisperselling.xyz or https://your-app.herokuapp.com).
 */
window.WHISPER_CONFIG = {
  HEROKU_BACKEND_URL: "https://www.whisperselling.xyz",

  ICE_SERVERS: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" }
  ],

  getBackendUrl: function () {
    const host = window.location.hostname;
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.endsWith(".herokuapp.com") ||
      host.startsWith("api.")
    ) {
      return window.location.origin;
    }
    return this.HEROKU_BACKEND_URL;
  }
};
