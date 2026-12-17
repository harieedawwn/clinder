// The AI guide text (public/clinder-guide.md), fetched once and cached.
let cached: Promise<string> | null = null

export function fetchGuide(): Promise<string> {
  cached ??= fetch(`${import.meta.env.BASE_URL}clinder-guide.md`)
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .catch((e) => {
      cached = null
      throw e
    })
  return cached
}
