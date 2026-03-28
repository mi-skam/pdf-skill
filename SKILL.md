---
name: pdf
description: Generate a visually polished, content-rich PDF document on any topic, or convert an existing Markdown file to a professionally styled PDF. Produces publication-quality A4 PDFs with professional typography, clear hierarchy, content cards, and consistent styling. Use when the user asks to create, write, or generate a PDF about a subject, or when they ask to convert a Markdown file to PDF (e.g. "/pdf" after creating a .md file).
argument-hint: [topic, subject, or path to a .md file]
---

# PDF Document Generator

## Setup (run once)

```bash
cd scripts && bash install.sh && npx puppeteer browsers install chrome
```

## Mode Detection

- **Markdown conversion**: `$ARGUMENTS` is a `.md` file path, or context has a recent `.md` file → use Markdown workflow
- **Topic research**: `$ARGUMENTS` is a topic/subject → use Topic workflow

---

## Markdown Workflow

1. `node scripts/md-to-html.mjs <input.md> [output.html]`
2. `node scripts/html-to-pdf.mjs <output.html> [output.pdf]`
3. `node scripts/pdf-preview.mjs <output.html>` — inspect PNGs in `/tmp/pdf-preview/`. Fix only if content is broken (overflow, missing text). Otherwise deliver.
4. Tell user the output path.

---

## Topic Workflow

### Step 1 — Research and write HTML

Read the template: `cat scripts/template.html`

Create a single self-contained HTML file at `~/Desktop/<topic-slug>.html` following the template structure and all design rules below. Develop 4–8 main sections with 2–4 subsections each.

### Step 2 — Convert and deliver

```bash
node scripts/html-to-pdf.mjs ~/Desktop/<topic-slug>.html
```

Tell the user the output path. **Do not preview** — the design system and template guarantee correct layout. Done.

---

## Design Rules

The template file (`scripts/template.html`) is the canonical reference for CSS. Copy its `<style>` block exactly. These rules supplement it:

### Layout
- A4 format. Margins controlled by converter (25mm top, 28mm bottom, 22mm L/R). **Never** set `margin` in `@page`.
- `<title>` tag must match document title (used for PDF metadata).
- Page numbers are auto-added by the converter.

### Content Structure
- Paragraphs: max 4–6 lines, `margin-bottom: 10pt`. No walls of text.
- Use `<hr>` between H2 sections (not after title block).
- 3–6 content cards total. Labels: `KEY INSIGHT`, `DEFINITION`, `SUMMARY`, `IMPORTANT`, `EXAMPLE`.
- Tables only for comparative data. Bullet lists only for genuinely parallel items. Prefer prose.

### Colors (only these)
| Role | Color |
|------|-------|
| Primary text | #1D1D1F |
| Title | #000000 |
| Subsection heading | #3A3A3C |
| Meta/secondary | #6E6E73 |
| Accent | #0071E3 |
| Card/header bg | #F5F5F7 |

No gradients, no decorative elements.

### Print Safety
- `break-inside: avoid` on cards, tables, code blocks
- `break-after: avoid` on headings
- No `position: fixed/absolute`. No content wider than text column.

### Content Quality
- 2,000–4,000 words. Depth over breadth.
- Each section: brief framing → core explanation → assessment/implication.
- Write in the user's language. Professional tone.
- Real expertise — explain *why*, show connections, use concrete examples.

---

## Start

$ARGUMENTS
