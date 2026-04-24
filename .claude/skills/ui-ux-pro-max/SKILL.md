---
name: ui-ux-pro-max
description: UI/UX design intelligence for web and mobile. Use when designing pages, picking typography/color systems, reviewing UI code, or improving interface quality. Covers accessibility, interaction patterns, layout, forms, charts, and responsive design across Next.js, React, Tailwind, shadcn/ui, and more.
argument-hint: "[page, component, or design problem]"
---

# UI/UX Pro Max

Comprehensive design intelligence for professional web and mobile interfaces.
50+ styles · 161 color palettes · 57 font pairings · 99 UX guidelines · 10 tech stacks.

## When to Invoke

- Designing a new page or component from scratch
- Choosing a visual style, color palette, or font pairing
- Reviewing UI code for quality, accessibility, or consistency issues
- Fixing interaction patterns (forms, modals, navigation, tables)
- Improving responsiveness or mobile experience

## Priority-Ordered Guidelines

### 1. Accessibility (CRITICAL)
- Contrast ratio: 4.5:1 body, 3:1 large text (WCAG AA minimum)
- All interactive elements keyboard-navigable with visible focus rings
- ARIA labels on icon-only buttons, form fields, and dynamic regions
- Alt text on all meaningful images; `alt=""` for decorative
- Never rely on color alone to convey information

### 2. Touch & Interaction (CRITICAL)
- Minimum tap target: **44×44px** (iOS HIG + Material baseline)
- Spacing between targets: 8px minimum
- Provide immediate visual feedback on all interactions (< 100ms)
- Swipe, long-press, and gesture patterns must have visible affordances

### 3. Performance (HIGH)
- Lazy load images below the fold (`loading="lazy"`)
- Avoid layout shift — set explicit width/height on media
- Minimize blocking renders; prefer CSS over JS for animations
- Skeleton screens over spinners for content-heavy loads

### 4. Style Selection (HIGH)
Match style to product type:
- **Finance / Tax / Legal** → Clean minimalism, high trust signals, serif accents
- **SaaS dashboard** → Functional clarity, data density, bento grid
- **E-commerce** → Conversion-first, large imagery, clear CTAs
- **Portfolio** → Personality-driven, unconventional layouts
- **Consumer mobile** → Thumb-zone design, bottom navigation, large text

Always use SVG icons — never raster icon images.

### 5. Layout & Responsive (HIGH)
- Mobile-first CSS (min-width breakpoints)
- No fixed widths that break on small screens
- Max content width: 1280px (dashboard), 800px (reading), 1440px (marketing)
- Viewport meta tag required: `width=device-width, initial-scale=1`
- Grid systems: CSS Grid for 2D, Flexbox for 1D

### 6. Typography & Color (MEDIUM)
- Body line-height: 1.5–1.75
- Never use pure black (#000) on white — use near-black (#0f0f0f or similar)
- Semantic color tokens: `--color-primary`, `--color-error`, `--color-muted`
- Limit body font to 2 weights; display font 1–2 weights
- Font pairing rule: contrast in classification (serif+sans) or weight

### 7. Animation (MEDIUM)
- Duration: 150ms (micro) · 250ms (transitions) · 400ms (page/modal)
- Easing: `ease-out` for entrances, `ease-in` for exits, spring for interactive
- Never animate `width`/`height` — use `transform: scale()` and `opacity`
- Respect `prefers-reduced-motion: reduce` media query

### 8. Forms & Feedback (MEDIUM)
- Every input needs a visible, persistent label (no placeholder-only)
- Error messages: below the field, red + icon, specific ("Email is required")
- Success states: green checkmark, not just "submitted"
- Progressive disclosure: show advanced options only when needed
- Disable submit button during async operations (prevent double-submit)

### 9. Navigation Patterns (HIGH)
- Bottom nav: max 5 items on mobile
- Breadcrumbs on pages > 2 levels deep
- Active state must be visually distinct from hover state
- Deep links must work — no navigation state that breaks on refresh

### 10. Charts & Data (LOW for most pages)
- Choose chart type by data relationship (not aesthetics)
- Always include a legend if using color encoding
- Accessible chart colors: never red+green only; use pattern fills for P&C
- Empty state must be designed — not just a blank chart

## Tech Stack Reference

**Next.js + shadcn/ui + Tailwind** (this project's stack):
- Use `cn()` utility for conditional class merging
- Prefer shadcn primitives (Dialog, Sheet, Popover) over custom modals
- Tailwind: use design tokens via CSS variables, not hardcoded color values
- Server components for data-heavy pages; client components only for interactivity

## Pre-Delivery Checklist

- [ ] Contrast ratios pass WCAG AA
- [ ] All interactions keyboard-accessible
- [ ] Tap targets ≥ 44×44px on mobile
- [ ] Empty, loading, error, and success states all designed
- [ ] No horizontal scroll on 320px viewport
- [ ] Animation respects `prefers-reduced-motion`
- [ ] Typography hierarchy clear without color
