---
name: healthguard-frontend-design
description: Design, improve, and implement production-quality HealthGuard frontend interfaces. Use for pages, layouts, spacing, typography, forms, tables, dialogs, dashboards, navigation, the administrator portal, or any frontend quality review.
---

# Skill: HealthGuard Frontend Design and Implementation

## Purpose

Design, improve, and implement production-quality HealthGuard frontend interfaces. Prioritize clarity, consistency, accessibility, responsive behavior, maintainability, and functional correctness.

## When to use

Use this skill whenever:
- Creating or redesigning a page.
- Changing layouts, spacing, padding, typography, colors, or responsive behavior.
- Creating or modifying forms, tables, dashboards, navigation, dialogs, or shared components.
- Fixing visual inconsistencies.
- Implementing the Admin portal.
- Reviewing frontend quality before declaring a task complete.

## Required workflow

1. Inspect the existing page and related components before editing.
2. Identify the existing design tokens, styling system, icon library, component conventions, and router.
3. Inspect nearby pages for consistency.
4. State the visual/layout problems being solved.
5. Reuse existing components where appropriate.
6. Implement the smallest coherent change.
7. Check loading, empty, error, success, disabled, and validation states.
8. Check keyboard interaction and accessibility.
9. Check mobile, tablet, and desktop layouts.
10. Run typecheck, lint, tests, and production build.
11. Review the final page for regressions and inconsistent spacing.

## Design principles

### Hierarchy
- Every page needs a clear primary heading.
- Descriptions should be concise and secondary to the heading.
- Primary actions must be visually distinguishable from secondary actions.
- Related information should be grouped.
- Use typography, spacing, and alignment to establish hierarchy, not decoration.

### Spacing
- Use design tokens or the established spacing scale.
- Align page gutters across related pages.
- Keep card, form, table, and modal padding consistent.
- Avoid arbitrary margins and repeated compensating offsets.
- Avoid double padding from nested wrappers.
- Use consistent vertical rhythm between sections.

### Typography
- Use a limited, consistent type scale.
- Keep body text comfortably readable.
- Use weight and size consistently for headings, labels, values, and helper text.
- Avoid too many font sizes or weights on one page.
- Use tabular numerals for financial values and metrics when supported.

### Color
- Use semantic design tokens.
- Keep text contrast strong.
- Use success, warning, danger, and info colors consistently.
- Do not use color as the only indicator of state.
- Avoid unnecessary gradients, saturated backgrounds, and decorative color blocks.

### Components
- Reuse established buttons, fields, cards, badges, tables, dialogs, and feedback components.
- Keep component APIs typed and predictable.
- Avoid duplicated CSS and duplicated business logic.
- Avoid creating abstractions that are used only once without a clear reason.
- Keep business rules and API calls out of presentational components where the architecture provides service/hooks layers.

### Forms
- Every field has a visible label.
- Required and optional fields are clear.
- Validation errors appear near the relevant field.
- Preserve user input after recoverable server errors.
- Disable duplicate submission while a request is pending.
- Use appropriate input types and constraints.
- Destructive actions require confirmation.

### Tables and data-heavy pages
- Optimize for scanning and comparison.
- Align numeric columns consistently.
- Keep status badges consistent.
- Provide loading, empty, error, and pagination states.
- Use server-side pagination for large datasets.
- Avoid squeezing all columns into a tiny mobile viewport.
- Make row actions discoverable without clutter.

### Responsive layout
- Design for narrow screens rather than merely shrinking desktop.
- Use the repository's breakpoint conventions.
- Prevent page-level horizontal overflow.
- Keep interactive targets comfortably usable.
- Adapt sidebars, tables, forms, dialogs, and headers intentionally.
- Test at 360, 390, 768, 1024, and 1440 px widths.

### Accessibility
- Use semantic HTML.
- Associate labels with fields.
- Support keyboard navigation.
- Show focus indicators.
- Give icon-only buttons accessible names.
- Use correct dialog behavior.
- Maintain contrast.
- Respect reduced-motion settings.
- Announce important async feedback accessibly where supported.

### Healthcare/insurance product context
- Favor a calm, professional, trustworthy visual language.
- Prioritize data clarity and operational speed.
- Do not hide important claim status, payment state, ownership, or validation information.
- Avoid decorative visualizations that do not answer a real operational question.
- Avoid exposing sensitive medical or personal information unnecessarily.
- Preserve the distinction between Client, Analyst, and the singleton Admin portal.

## Anti-patterns

Do not:
- Add random padding/margins to fix one screenshot without understanding the layout.
- Use different spacing for equivalent components across pages.
- Add unnecessary gradients, glass effects, animations, or oversized cards.
- Use emoji as interface icons.
- Use color alone to communicate status.
- Add a new UI framework without checking existing dependencies.
- Replace functional UI with static mockups.
- Hardcode dashboard metrics or fake data in production paths.
- Bypass API services or authorization for convenience.
- Ignore mobile behavior.
- Suppress TypeScript errors with `any`, `@ts-ignore`, or unsafe casts to make the build pass.
- Claim visual quality based only on a successful build.

## Definition of done

A frontend change is complete only when:
- It follows the existing architecture and design tokens.
- It is visually consistent with related pages.
- It has all relevant async and interaction states.
- It works at mobile, tablet, and desktop sizes.
- It is keyboard-accessible and uses semantic markup.
- It passes typecheck, lint, relevant tests, and production build.
- No unrelated page or shared component regresses.
- Any necessary screenshots or visual QA notes are recorded.
