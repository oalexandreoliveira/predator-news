# Litigante — Design system

## Product and surface

Litigante is an independent legal information publication for general readers and legal professionals. The home page is a front page for the latest edition. The research area is a reference tool for browsing decisions, theses, and legal foundations. Edition pages prioritize long-form reading, clear sourcing, and editorial limits.

## Design tokens

```design-tokens
fonts: Georgia, Inter, system-ui
colors: #742A40, #4F1D2E, #F4EFE6, #EBE2D5, #FCFAF6, #33272B, #75676A
radii: 0px, 2px, 50%
```

## Visual rules

- Keep the existing beige and burgundy palette and the standalone Roman serif L.
- Use Georgia for editorial titles and Inter/system sans-serif for controls, body copy, and metadata.
- Keep long-form text near 65–72 characters per line, with generous line-height.
- Use a front-page hierarchy: current edition first, related items second, research and archive next.
- Prefer rules, whitespace, and typography over repeated cards, badges, decorative numbering, large metric panels, or glows.
- Keep source, date, category, and editorial scope visible on legal content.
- Use solid surfaces for sticky navigation. Avoid decorative blur and ambient gradients.
- Support keyboard focus, mobile navigation, readable controls, and reduced motion.
- Keep theme switching and search/filter interactions immediate and reversible.

## Interaction rules

- The current edition link is the primary action on the home page.
- Search and category filtering update the archive as the reader types or selects an option.
- Legal research filters retain explicit labels and update result counts.
- Mobile navigation uses native disclosure behavior and remains operable by keyboard.

## Decision log

### 2026-12-03 — Editorial UI review

Reorganized the home page around the latest edition rather than an abstract brand headline. Removed the decorative monogram panel from the hero, replaced three equal application cards with a lead thesis and supporting proof/risk notes, changed archive category chips to a labeled select, and made the research catalog metrics subordinate to direct links.

Updated shared layout and typography for edition, decision, thesis, and foundation pages. Preserved all editorial and legal data, source links, research filters, dark theme, and existing brand colors. Reduced motion and visible keyboard focus are included in the refreshed interface.
