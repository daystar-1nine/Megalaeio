/**
 * Original architectural isometric illustration of the MEGALEIO 2027 modular engineering structure.
 * Used as the static accessible fallback when WebGL is unavailable, initializing, or fails.
 */
export function HeroFallbackArt({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative w-full h-full flex items-center justify-center bg-off-white/60 border border-border rounded-[4px] overflow-hidden ${className}`}
      role="img"
      aria-label="Isometric illustration of modular engineering blocks assembled into a robotics gantry structure"
    >
      <svg
        viewBox="0 0 520 420"
        fill="none"
        className="w-full h-full max-w-[520px]"
      >
        {/* Subtle drafting axes */}
        <path
          d="M260 28V392M48 210H472M110 123L410 297M410 123L110 297"
          stroke="#151922"
          strokeOpacity="0.08"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Ground plinth shadow */}
        <polygon points="260,350 430,264 260,178 90,264" fill="#151922" fillOpacity="0.08" />

        {/* Baseplate isometric slab */}
        <polygon points="260,336 420,256 260,176 100,256" fill="#E5E8EE" stroke="#151922" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="100,256 260,336 260,352 100,272" fill="#222736" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="420,256 260,336 260,352 420,272" fill="#151922" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />

        {/* Baseplate grid lines */}
        <path
          d="M140,236 L300,316 M180,216 L340,296 M220,196 L380,276 M220,296 L380,216 M180,276 L340,196 M140,256 L300,176"
          stroke="#151922"
          strokeOpacity="0.1"
          strokeWidth="1"
        />

        {/* Left Foundation Module — Electric Blue */}
        <polygon points="150,248 214,280 278,248 214,216" fill="#3B82F6" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="150,248 214,280 214,226 150,194" fill="#1D4ED8" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="278,248 214,280 214,226 278,194" fill="#1E40AF" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="150,194 214,226 278,194 214,162" fill="#3B82F6" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />

        {/* Right Structural Tower — Brick Red */}
        <polygon points="266,248 330,280 330,152 266,120" fill="#D62828" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="394,248 330,280 330,152 394,120" fill="#B51F1F" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="266,120 330,152 394,120 330,88" fill="#EF4444" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        {/* Modular stud caps on top red tower */}
        <ellipse cx="308" cy="120" rx="11" ry="6" fill="#EF4444" stroke="#151922" strokeWidth="1.5" />
        <ellipse cx="352" cy="120" rx="11" ry="6" fill="#EF4444" stroke="#151922" strokeWidth="1.5" />
        <ellipse cx="330" cy="109" rx="11" ry="6" fill="#EF4444" stroke="#151922" strokeWidth="1.5" />

        {/* Cross Truss Beam — Off-white / Charcoal */}
        <polygon points="184,182 320,114 338,123 202,191" fill="#F4F5F7" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="184,182 202,191 202,205 184,196" fill="#D5DAE3" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="202,191 338,123 338,137 202,205" fill="#151922" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />

        {/* Cantilever Robotics Gantry Unit — Sunny Yellow */}
        <polygon points="178,162 242,194 242,158 178,126" fill="#FFC300" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="274,178 242,194 242,158 274,142" fill="#EAB300" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="178,126 242,158 274,142 210,110" fill="#FFD43B" stroke="#151922" strokeWidth="2" strokeLinejoin="round" />
        <ellipse cx="212" cy="134" rx="10" ry="5.5" fill="#FFD43B" stroke="#151922" strokeWidth="1.5" />
        <ellipse cx="240" cy="140" rx="10" ry="5.5" fill="#FFD43B" stroke="#151922" strokeWidth="1.5" />

        {/* Suspended sensor probe */}
        <line x1="210" y1="184" x2="210" y2="216" stroke="#151922" strokeWidth="3" />
        <circle cx="210" cy="218" r="8" fill="#151922" stroke="#FFC300" strokeWidth="2.5" />

        {/* Accent Gear ring */}
        <circle cx="330" cy="204" r="22" fill="#F4F5F7" stroke="#151922" strokeWidth="2.5" />
        <circle cx="330" cy="204" r="10" fill="#151922" />
        <circle cx="330" cy="204" r="4" fill="#FFC300" />

        {/* Corner dimension annotation */}
        <path d="M90 365H430" stroke="#151922" strokeOpacity="0.35" strokeWidth="1" />
        <path d="M90 360V370M430 360V370" stroke="#151922" strokeOpacity="0.35" strokeWidth="1" />
        <text
          x="260"
          y="386"
          textAnchor="middle"
          fill="#4A5162"
          fontSize="10"
          fontFamily="ui-monospace, monospace"
          letterSpacing="1.6"
        >
          MODULAR ASSEMBLY · UNIT 2027-A
        </text>
      </svg>
    </div>
  );
}
