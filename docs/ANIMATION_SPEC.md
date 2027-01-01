# MEGALEIO 2027 — Animation & Interaction Specification

This document defines the motion system before implementation so every transition reinforces the engineering exhibition theme, remains accessible, and avoids decorative noise.

## Global Principles

1. **Mechanical precision over bounce.** Curves emulate damped actuators and precision snaps (`[0.22, 1, 0.36, 1]` deceleration) rather than rubbery overshoot.
2. **One motion library + CSS.** CSS transitions handle hover, focus, active, tab underline, and drawer states. `framer-motion` (wrapped in `<MotionConfig reducedMotion="user">`) handles coordinated hero text entrance, blueprint reveal hairlines, modal transitions, and route-level progress cues. React Three Fiber owns only the hero 3D assembly timeline.
3. **Never replay or hijack scroll.** The hero assembly plays once per browser session (tracked via `sessionStorage`), settles into a calm static equilibrium, and provides a manual "Replay assembly" button. Scrolling is never hijacked.
4. **Reduced motion and WebGL resilience.** When `prefers-reduced-motion: reduce` is active, 3D parts render immediately in their assembled rest state with zero camera drift, and CSS/Framer reveals fade cleanly without spatial displacement. If WebGL initialization fails or context is lost, the SVG architectural isometric fallback replaces the canvas immediately with zero layout shift.
5. **Layout stability.** Only `transform`, `opacity`, and `clip-path` are animated (compositor-only). No width/height/top/left animation on tables or major sections.

## Shared Tokens (`frontend/src/components/motion/tokens.ts`)

| Token | Duration | Easing | Use |
| --- | --- | --- | --- |
| `micro` | 140 ms | `cubic-bezier(0.22, 1, 0.36, 1)` | Button press, focus ring, toggle |
| `ui` | 220 ms | `cubic-bezier(0.22, 1, 0.36, 1)` | Hover lift, filter pill, dropdown |
| `reveal` | 480 ms | `cubic-bezier(0.22, 1, 0.36, 1)` | Section/blueprint entrance |
| `step` | 320 ms | `cubic-bezier(0.22, 1, 0.36, 1)` | Registration step change, day switch |
| `assembly` | 2800 ms | Damped exponential settle | Hero 3D modular assembly (once/session) |

## Section-by-Section Choreography

| Surface | Motion | Accessibility / Fallback |
| --- | --- | --- |
| **Header** | Subtle background opacity + hairline border transition past `16px` scroll | Zero height change (no CLS) |
| **Hero Typography** | Fast staggered opacity/12px rise (`0ms`, `60ms`, `120ms`, `180ms`) | Readable immediately if JS/motion disabled |
| **Hero 3D Scene** | Original modular engineering tower & gantry assembling from exploded vertical offsets into exact grid lock, followed by subtle pointer parallax (`<= 0.08 rad`) | Plays once per session; settles still; static pose on reduced motion; isometric SVG fallback if no WebGL |
| **Countdown** | Clean tabular-nums digit swap with no bouncing | No negative numbers; polite static rendering if reduced motion |
| **Events Catalogue** | Restrained card elevation (`-2px`) + crisp left accent rule highlight on hover/focus | Equivalent keyboard `:focus-visible` style; zero stagger delay over 240 ms |
| **Event Details** | Blueprint hairline rule draws horizontally (`scaleX: 0 -> 1`) behind specification header | Paragraphs and tables remain static and immediately readable |
| **Schedule** | Day switcher indicator slide + soft content crossfade | Full schedule remains accessible as semantic HTML |
| **Registration** | Step progress bar width via `scaleX`, step pane soft horizontal slide (`16px`) | Form values preserved; error summary receives focus |
| **Gallery** | Soft opacity reveal on tiles; modal lightbox fade/scale (`0.97 -> 1`) | Keyboard `Escape`, `ArrowLeft`, `ArrowRight`, focus return to trigger |
| **Admin Panel** | Spinner/inline save badge/toast transitions only | Tables never animate rows |
