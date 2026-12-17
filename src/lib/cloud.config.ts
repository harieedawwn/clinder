// Firebase web config for short share links (Phase 12). Public values, not secrets — security comes from docs/firestore.rules.
// Leave empty to disable short links (the app then shares long #s= links only).
export const cloudConfig = { apiKey: 'AIzaSyAOMQ6CvBNGMWRRpz2E9RSWDJ-Vdl4aSTE', projectId: 'ciinder', // Firebase project id (cannot be renamed)
  /** Cloudflare Worker (worker/preview.js) that serves per-set link previews, e.g. 'https://clinder.abc.workers.dev'. Empty = links point straight at the app. */
  previewBase: 'https://clinder.nguyenlehaidang2k10.workers.dev' }
