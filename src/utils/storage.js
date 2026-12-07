const PREFIX = 'nvc:'

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

// Returns false if the browser refused (quota exceeded etc.)
export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function remove(key) {
  localStorage.removeItem(PREFIX + key)
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
