import type { AccentColor } from "@/lib/types";

const ACCENT_HEX: Record<AccentColor, string> = {
  red: "#D62828",
  blue: "#1D4ED8",
  yellow: "#FFC300",
};

/**
 * Original geometric engineering emblems built on a unified isometric/orthographic grid.
 * These are technical motifs only — never presented as event photographs.
 */
export function EventCardVisual({
  visualKey,
  accentColor,
  className = "",
}: {
  visualKey: string;
  accentColor: AccentColor;
  className?: string;
}) {
  const accent = ACCENT_HEX[accentColor] || "#1D4ED8";
  const ink = "#151922";

  return (
    <svg
      viewBox="0 0 160 96"
      fill="none"
      aria-hidden="true"
      className={`w-full h-full ${className}`}
    >
      {/* Unified drafting background */}
      <rect width="160" height="96" fill="#ECEEF2" />
      <path
        d="M0 24H160M0 48H160M0 72H160M40 0V96M80 0V96M120 0V96"
        stroke="#151922"
        strokeOpacity="0.06"
        strokeWidth="1"
      />
      {/* Corner registration ticks */}
      <path d="M8 14V8H14M146 8H152V14M8 82V88H14M146 88H152V82" stroke="#151922" strokeOpacity="0.28" strokeWidth="1.5" />

      {visualKey === "line-follower" && (
        <g>
          <path d="M18 70C46 70 48 28 80 28C112 28 114 70 142 70" stroke={ink} strokeWidth="6" strokeLinecap="round" />
          <path d="M18 70C46 70 48 28 80 28C112 28 114 70 142 70" stroke="#F4F5F7" strokeWidth="1.5" strokeDasharray="5 5" />
          <rect x="64" y="18" width="32" height="20" rx="2" fill={accent} stroke={ink} strokeWidth="2" />
          <circle cx="71" cy="39" r="3" fill={ink} />
          <circle cx="89" cy="39" r="3" fill={ink} />
          <circle cx="80" cy="28" r="3.5" fill="#F4F5F7" stroke={ink} strokeWidth="1.5" />
        </g>
      )}

      {visualKey === "robomaze" && (
        <g stroke={ink} strokeWidth="2">
          <rect x="34" y="14" width="92" height="68" fill="#F4F5F7" />
          <path d="M34 36H64M54 14V56M80 36V82M80 36H108M104 58H126M54 68H80" strokeWidth="3.5" />
          <rect x="40" y="20" width="9" height="9" fill={accent} />
          <rect x="111" y="66" width="9" height="9" fill="#15803D" />
          <path d="M44 25H49V46H70V74" stroke={accent} strokeWidth="2" strokeDasharray="3 3" fill="none" />
        </g>
      )}

      {visualKey === "bridge-it" && (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
          <rect x="14" y="68" width="24" height="14" fill={ink} />
          <rect x="122" y="68" width="24" height="14" fill={ink} />
          <polygon points="30,68 55,34 80,68" fill="none" strokeWidth="2.5" />
          <polygon points="55,34 80,68 105,34" fill={accent} fillOpacity="0.85" strokeWidth="2.5" />
          <polygon points="80,68 105,34 130,68" fill="none" strokeWidth="2.5" />
          <line x1="20" y1="68" x2="140" y2="68" strokeWidth="4" />
          <line x1="55" y1="34" x2="105" y2="34" strokeWidth="3" />
        </g>
      )}

      {visualKey === "bgmi" && (
        <g stroke={ink} strokeWidth="2">
          <circle cx="80" cy="48" r="28" fill="#F4F5F7" />
          <circle cx="80" cy="48" r="16" stroke={accent} strokeWidth="2.5" />
          <path d="M80 12V28M80 68V84M44 48H60M100 48H116" strokeWidth="2.5" />
          <rect x="76" y="44" width="8" height="8" fill={accent} />
        </g>
      )}

      {visualKey === "robosoccer" && (
        <g stroke={ink} strokeWidth="2">
          <rect x="26" y="18" width="108" height="60" fill="#F4F5F7" strokeWidth="2.5" />
          <line x1="80" y1="18" x2="80" y2="78" strokeDasharray="4 4" />
          <circle cx="80" cy="48" r="13" fill="none" />
          <rect x="44" y="39" width="18" height="18" fill={accent} />
          <rect x="98" y="39" width="18" height="18" fill="#FFC300" />
          <circle cx="80" cy="48" r="5" fill={ink} />
        </g>
      )}

      {visualKey === "civil-junkyard" && (
        <g stroke={ink} strokeWidth="2">
          <rect x="36" y="54" width="44" height="20" fill={accent} />
          <rect x="42" y="48" width="10" height="6" fill={accent} />
          <rect x="64" y="48" width="10" height="6" fill={accent} />
          <rect x="74" y="32" width="44" height="22" fill="#1D4ED8" />
          <rect x="82" y="26" width="10" height="6" fill="#1D4ED8" />
          <rect x="100" y="26" width="10" height="6" fill="#1D4ED8" />
          <polygon points="48,48 64,20 80,48" fill="#F4F5F7" />
        </g>
      )}

      {visualKey === "tech-quiz" && (
        <g stroke={ink} strokeWidth="2">
          <rect x="38" y="20" width="84" height="56" rx="2" fill="#F4F5F7" />
          <rect x="38" y="20" width="84" height="14" fill={accent} />
          <circle cx="48" cy="27" r="2.5" fill="#F4F5F7" stroke="none" />
          <circle cx="57" cy="27" r="2.5" fill="#F4F5F7" stroke="none" />
          <path d="M52 46H106M52 57H92M52 68H76" strokeWidth="3" strokeLinecap="square" />
          <rect x="102" y="52" width="10" height="10" fill="#FFC300" />
        </g>
      )}

      {visualKey === "business-plan" && (
        <g stroke={ink} strokeWidth="2">
          <rect x="30" y="20" width="100" height="58" fill="#F4F5F7" />
          <rect x="46" y="54" width="14" height="16" fill="#1D4ED8" />
          <rect x="73" y="42" width="14" height="28" fill={accent} />
          <rect x="100" y="30" width="14" height="40" fill={ink} />
          <path d="M44 48L78 36L112 24" stroke="#D62828" strokeWidth="2.5" />
          <circle cx="112" cy="24" r="3" fill="#D62828" />
        </g>
      )}

      {visualKey === "powerlifting" && (
        <g stroke={ink} strokeWidth="2">
          <line x1="26" y1="48" x2="134" y2="48" strokeWidth="5" />
          <rect x="34" y="22" width="12" height="52" fill={accent} />
          <rect x="49" y="30" width="9" height="36" fill={ink} />
          <rect x="114" y="22" width="12" height="52" fill={accent} />
          <rect x="102" y="30" width="9" height="36" fill={ink} />
          <rect x="73" y="43" width="14" height="10" fill="#FFC300" />
        </g>
      )}

      {visualKey === "arm-wrestling" && (
        <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
          <rect x="34" y="64" width="92" height="12" fill={ink} />
          <path d="M54 64L68 34L80 42" stroke={accent} strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M106 64L92 34L80 42" stroke="#1D4ED8" strokeWidth="7" strokeLinecap="round" fill="none" />
          <rect x="72" y="30" width="16" height="16" transform="rotate(45 80 38)" fill="#FFC300" />
        </g>
      )}

      {!["line-follower", "robomaze", "bridge-it", "bgmi", "robosoccer", "civil-junkyard", "tech-quiz", "business-plan", "powerlifting", "arm-wrestling"].includes(visualKey) && (
        <g stroke={ink} strokeWidth="2">
          <rect x="52" y="30" width="56" height="38" fill={accent} />
          <rect x="60" y="22" width="14" height="8" fill={accent} />
          <rect x="86" y="22" width="14" height="8" fill={accent} />
        </g>
      )}
    </svg>
  );
}
