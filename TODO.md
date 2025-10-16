# TODO: UI Improvements for Medical AR Surgical Guide

## Objective
Fix layout visibility issues on Home page, expand video output on Webcam page, and unify responsive styling across all pages (Home, Webcam, ARGuide) with a lighter theme.

## Steps

- [x] 1. Update src/App.css: Implement responsive flex/grid classes, media queries, and lighten purple theme (e.g., softer colors, full viewport heights, wrap/overflow handling).

- [x] 2. Edit src/components/Home.jsx: Change horizontal-steps to wrapped flex or grid for full visibility, ensure #instructions is full-width.

- [x] 3. Edit src/components/Webcam.jsx: Remove maxWidth from video, set to full responsive size (e.g., 100% width, 50vh height), update canvas accordingly, make step-display grid.

- [x] 4. Edit src/components/ARGuide.jsx: Use grid for horizontal-step-info, set a-scene to full width/height, wrap buttons. (Changes via CSS propagation; no JSX edits needed.)

- [x] 5. Test changes: Run `npm run dev`, navigate pages, verify full visibility, responsive video output, no overflows. Use browser to check localhost:5173.

- [x] 6. Update this TODO.md with completion notes.

## Completion Notes
- Home: Steps now in responsive grid (.steps-grid), full visibility with wrap/stack on mobile.
- Webcam: Video full responsive (50vh, cover fit via .video-container), canvas overlays scale.
- AR Guide: Panels in grid, buttons wrap, AR scene full width/60vh (50vh mobile).
- Theme: Lighter lavender gradient background, #9370DB accents, improved contrast/spacing.
- All pages unified, no overflows, better mobile support.
