---
name: frontend-design
description: Use when making visual design decisions for UI — aesthetic direction, typography, color, layout, motion. Prevents generic "AI slop" by enforcing intentional design choices.
argument-hint: "[component or page to design]"
---

# Frontend Design Skill

Create **distinctive, production-grade** frontend interfaces. Prioritize exceptional design quality over generic aesthetics.

## Before Coding — Commit to a Direction

Answer these before touching code:
- What is the **purpose** of this page/component?
- Who is the **audience** (age, trust level, context)?
- What is the **tone** (serious, friendly, premium, urgent)?
- Are there **constraints** (brand colors, accessibility requirements)?

Then commit to a **bold aesthetic direction** — do not default to whatever looks "safe."

## Design Execution Principles

### Typography
- Choose **characterful fonts** — not Inter, not Roboto, not "generic sans"
- Establish a clear type hierarchy: display / heading / body / caption
- Pair fonts with intention (serif + sans, display + mono, etc.)
- Use font weight, size contrast, and tracking as design tools

### Color
- Build a **cohesive scheme**: 1 dominant, 1–2 supporting, 1 sharp accent
- Avoid: purple gradients, teal-on-dark defaults, generic blue CTAs
- Use color semantically — reserve red for errors, use neutrals for structure
- Contrast ratios: 4.5:1 minimum for body text (WCAG AA)

### Layout & Composition
- Consider asymmetry, overlap, and grid-breaking where intentional
- Use whitespace as a design element — not just "padding"
- Mobile-first always; no horizontal scroll on any viewport
- Group related elements with proximity, not just borders

### Motion & Animation
- Animations: 150–300ms duration, ease-in-out or spring easing
- Motion should have **meaning** — guide attention, confirm action, show state
- Never animate for decoration alone; respect `prefers-reduced-motion`

### Atmospheric Details
- Backgrounds: textured, gradient, or patterned — not flat white by default
- Micro-interactions on hover, focus, and active states
- Consistent border-radius system (pick a scale and stick to it)
- Shadows: layered and directional, not just `box-shadow: 0 2px 4px`

## Anti-Patterns (Never Do These)

- Default system font stack as a final decision
- Purple-to-blue gradients as the "modern" choice
- Card grid with equal padding and zero visual hierarchy
- Hero with centered text, stock photo background, and a blue button
- Tables with no row differentiation
- Forms with no visual feedback states

## Delivery Checklist

Before calling a UI complete:
- [ ] Typography hierarchy is clear at a glance
- [ ] Color scheme has intentional contrast and accent
- [ ] Mobile layout is tested and doesn't scroll horizontally
- [ ] Interactive states (hover, focus, active, disabled) are all defined
- [ ] Motion is purposeful and respects `prefers-reduced-motion`
- [ ] No placeholder or lorem ipsum content in final output
