# The Legends Hut: Design System (Master)

Global source of truth for the customer site and admin UI. Page files in `pages/` override this where they exist.

Generated with ui-ux-pro-max (`restaurant food ordering dark moody`), then adjusted to the brand: the tool's red/light palette was replaced by the logo's black, white and gold as required by the project plan (section 11).

## Colors (dark only)

| Role | Hex | Token | Use |
| --- | --- | --- | --- |
| Background | `#0B0B0B` | `--background` | Page |
| Surface | `#121212` | `--surface` | Alternating sections |
| Card | `#161616` | `--card` | Cards, drawers |
| Foreground | `#F5F3EE` | `--foreground` | Body text (warm white) |
| Muted text | `#A8A29E` | `--muted-foreground` | Secondary text (7.6:1 on bg) |
| Gold | `#D4A537` | `--gold` / `--primary` | CTAs, prices, highlights only |
| On gold | `#0B0B0B` | `--primary-foreground` | Text on gold buttons (9.4:1) |
| Secondary | `#F5F3EE` | `--secondary` | White outline / alt buttons |
| Border | `rgb(255 255 255 / 12%)` | `--border` | Dividers |
| Destructive | `#EF5350` | `--destructive` | Errors |

Gold is never used for large body text blocks. Keep at most one gold CTA per viewport section.

## Typography

- Display: **Barlow Condensed** 600–800, uppercase, tight leading. Echoes the logo lettering.
- Body: **Barlow** 400–600, 16px base, 1.6 line height.
- Loaded with `next/font/google` (no layout shift).

## Style

Dark, moody, photography-led. Warm lantern photos and the venue's music poster wall are the recurring visual theme. Square-ish corners (6px radius), thin gold rules as accents, no gradients-as-decoration, no glow effects, no emoji icons (Lucide only).

## Motion

Subtle: 150–300ms hover/colour transitions, small fade/translate reveals. Everything respects `prefers-reduced-motion`.

## Layout

Mobile first; check at 375, 768, 1024, 1440. Container max 1200px with 16px gutters on mobile. Touch targets 44px minimum. Sticky header with Order and Reserve CTAs; persistent basket button on menu pages.

## Avoid

Low-quality imagery, outdated opening hours, placeholder-only form labels, hover-only affordances, horizontal scroll.
