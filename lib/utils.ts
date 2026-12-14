export { cn } from "cn"

// The entrance for a live section's content (see animate-loading and
// animate-arrive in app/globals.css): loading copy holds back a beat, and
// whatever replaces it fades in.
export function enterClass(loading: boolean) {
  return loading ? "animate-loading" : "animate-arrive"
}

const byteUnits = ["B", "KB", "MB", "GB", "TB", "PB"]

// The protocol meters and prices delivery in 1,048,576-byte megabytes
// (decdn ADR 003), so each unit is 1024 of the one below it.
const unitStep = 1024

// Raw byte count → value in the largest unit (up to PB) that keeps it ≥ 1,
// plus the divisor so related figures can be put in the same unit.
export function scaleBytes(bytes: number) {
  let value = bytes
  let unit = 0
  while (value >= unitStep && unit < byteUnits.length - 1) {
    value /= unitStep
    unit += 1
  }
  return { value, unit: byteUnits[unit], divisor: unitStep ** unit }
}

// Whole bytes stay whole: "0 B", not "0.0 B".
export function formatBytes(bytes: number) {
  const { value, unit } = scaleBytes(bytes)
  return `${value.toFixed(unit === "B" ? 0 : 1)} ${unit}`
}

// 6-decimal USDC base units → "0.318204", without going through a float.
export function formatUsdc(base: string) {
  const value = BigInt(base)
  const scale = BigInt(1_000_000)
  const whole = value / scale
  const frac = (value % scale).toString().padStart(6, "0")
  return `${whole}.${frac}`
}

// 6-decimal USDC base units → "61.40", truncated (never rounded up) to cents.
export function formatUsdcCents(base: string) {
  const [whole, frac] = formatUsdc(base).split(".")
  return `${whole}.${frac.slice(0, 2)}`
}

export function truncateHex(hex: string, lead = 6, tail = 4) {
  if (hex.length <= lead + tail + 1) return hex
  return `${hex.slice(0, lead)}…${hex.slice(-tail)}`
}

// unix seconds → "2026-09-08 14:12" (UTC). Minutes are all a reader needs:
// index times move in cron ticks (wrangler.jsonc), and a settlement is
// checked by its tx link, not its second. Callers slice this
// "YYYY-MM-DD HH:MM" shape (hero, settlements-table).
export function formatUtcTime(timestamp: number) {
  return new Date(timestamp * 1000).toISOString().slice(0, 16).replace("T", " ")
}
