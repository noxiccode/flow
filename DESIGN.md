# FLOW — Folio (approved visual direction)

## Visual theme
The approved original Folio concept is the sole visual reference. Preserve its editorial split, warm paper background, red completion count, narrow progress line, numbered task rows, and restrained wordmark. No Index colors, extra cards, or landing-page decoration.

## Color and typography
Exact Folio palette: paper #f4efe5, surface #fffdf6, text #262521, muted #6c675f, line #cfc9bd, accent #b43828, on-accent #fff, hover #e9e3d8.
Original type: Georgia / Times New Roman for the editorial heading, Georgia for wordmark and large count, Arial for interface, monospace for row numbers. No external fonts or network assets.

## Layout and controls
Original 1180px shell, 6vw outer padding, 79px masthead, 0.8:1.35 split with 8% gap, 56px top spacing. At <=720px stack summary and list. Input and add button are separate controls of equal height, with an 8px gap and 12px radii. Use 8px small controls, 6px checkbox. Maintain visible labels, accessible focus and 44px mobile action targets. No redundant local-storage label, footer counters, or Enter shortcut hint.

The summary contains the remaining count and a progress bar with a concise completion fraction. Long lists extend the document; vertical scrolling is explicitly enabled, with reserved scrollbar space.

## Motion
New row: 280ms fade/7px translation. Deletion or filtered exit: 200ms fade/12px translation; remaining rows settle with 240ms transform. State and LocalStorage update immediately; transient visuals are inert. Checkbox tick 250ms, progress 400ms, filter 180ms, button press 120ms. Respect prefers-reduced-motion. No continuous animation.

## Implementation
Preserve the existing task data schema and LocalStorage key, pure functions, validation, and safe text rendering. No production dependencies. Original Folio source: flow_design_review.html (previous design review). Prior skill guidance from Unslop, Impeccable, Taste Skill and Deft was applied manually; no claim of an automated audit without a recorded run.
