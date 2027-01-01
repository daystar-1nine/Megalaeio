import { EVENT_INFO } from "@/lib/config";

export function formatMoneyMinor(amountMinor: number | null | undefined, currency = "INR"): string {
  if (amountMinor === null || amountMinor === undefined) {
    return "Details to be announced";
  }
  if (amountMinor === 0) {
    return "Free (confirmed)";
  }
  const major = amountMinor / 100;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: major % 1 === 0 ? 0 : 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
}

export function formatDateTimeIST(iso: string | null | undefined): string {
  if (!iso) return "Details to be announced";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Details to be announced";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: EVENT_INFO.timezone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: EVENT_INFO.timezone,
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dt);
}

export function formatTeamPolicy(
  mode: string,
  minSize: number | null,
  maxSize: number | null
): string {
  if (mode === "unconfirmed") return "Details to be announced";
  if (mode === "individual") return "Individual participation";
  if (mode === "team") {
    if (minSize && maxSize) {
      return minSize === maxSize
        ? `Team of ${minSize}`
        : `Team of ${minSize}–${maxSize}`;
    }
    if (maxSize) return `Team (up to ${maxSize})`;
    if (minSize) return `Team (minimum ${minSize})`;
    return "Team participation (size TBA)";
  }
  if (mode === "either") {
    if (minSize && maxSize) return `Individual or team (${minSize}–${maxSize})`;
    return "Individual or team";
  }
  return "Details to be announced";
}

export function formatPhoneLink(phone: string): string {
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}

export function formatRegistrationStatusLabel(status: string): string {
  switch (status) {
    case "open":
      return "Registration Open";
    case "closed":
      return "Registration Closed";
    case "full":
      return "Capacity Full";
    case "tba":
    default:
      return "Details to be announced";
  }
}
