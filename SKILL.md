---
name: pdf
description: Generate a visually polished, content-rich PDF document on any topic, or convert an existing Markdown file to a professionally styled PDF. Produces publication-quality A4 PDFs with professional typography, clear hierarchy, content cards, and consistent styling. Use when the user asks to create, write, or generate a PDF about a subject, or when they ask to convert a Markdown file to PDF (e.g. "/pdf" after creating a .md file).
argument-hint: [topic, subject, or path to a .md file]
---

# PDF Document Generator

Create a deeply researched, visually excellent PDF document on the topic provided by the user, **or** convert an existing Markdown file to a styled PDF.

## Setup (run once)

```bash
cd scripts && bash install.sh && npx puppeteer browsers install chrome
```

This installs Puppeteer and its bundled Chromium for HTML-to-PDF rendering. The `npx puppeteer browsers install chrome` step is required -- without it, the converter will fail with a "Could not find Chrome" error.

## Workflow

### Detecting the mode

Before starting, determine which workflow to follow:

1. **Markdown conversion mode**: if `$ARGUMENTS` is a path to an existing `.md` file, or if the conversation context has a recently created/discussed `.md` file and the user said something like "/pdf" or "make a pdf" or "convert to pdf", use the **Markdown-to-PDF** workflow below.
2. **Topic research mode**: if `$ARGUMENTS` is a topic/subject (not a file path), use the original **Topic-to-PDF** workflow further below.

---

## Markdown-to-PDF Workflow

Use this when converting an existing Markdown file to PDF.

### Step 1 -- Convert Markdown to styled HTML

```bash
node scripts/md-to-html.mjs <input.md> [output.html]
```

If the output path is omitted, the HTML is saved next to the input file with a `.html` extension. The converter applies the full PDF skill design system (typography, colors, tables, code blocks with syntax labels, box-drawing character support).

### Step 2 -- Convert HTML to PDF

```bash
node scripts/html-to-pdf.mjs <output.html> [output.pdf]
```

### Step 3 -- Preview and verify

```bash
node scripts/pdf-preview.mjs <output.html> [preview-dir]
```

Open the preview PNGs and check for:
- Overflowing code blocks or tables
- Orphaned headings at page bottoms
- Broken page breaks through code blocks or tables
- Missing content

If issues are found, either fix the source Markdown (preferred) or adjust the intermediate HTML, then re-run steps 1-3.

### Step 4 -- Deliver

Copy the PDF to the desired location (default: next to the input `.md` file) and tell the user the output path.

---

## Topic-to-PDF Workflow

Use this when the user provides a topic/subject to research and write about.

### Step 1 — Research and outline

Based on `$ARGUMENTS`, develop a thorough outline:

- Identify 4–8 main sections that cover the topic comprehensively
- Each section should have 2–4 subsections
- Plan content cards for key insights, definitions, or important takeaways
- Ensure logical flow: introduction → core content → synthesis / conclusion

### Step 2 — Write the HTML document

Create a single self-contained HTML file (all CSS inline in `<style>`) at a location the user can find (default: `~/Desktop/<topic-slug>.html`).

Follow **all** design rules below precisely.

### Step 3 — Convert to PDF

```bash
node scripts/html-to-pdf.mjs ~/Desktop/<topic-slug>.html
```

The PDF is saved next to the HTML file. Tell the user the output path.

### Step 4 — Preview and verify

After conversion, render the HTML as page screenshots (with simulated print margins) to verify layout:

```bash
node scripts/pdf-preview.mjs ~/Desktop/<topic-slug>.html
```

This captures the first 3 pages and last page as PNGs in `/tmp/pdf-preview/`. Open and inspect each image with the `read` tool. Check for:

- Missing or uneven margins (left/right should be ~22 mm, top ~25 mm)
- Overflowing text or elements
- Orphaned headings at the bottom of a page
- Content cards or tables breaking across page boundaries
- Page numbers visible and correctly centered

If issues are found, fix the HTML, re-convert, and re-preview.

---

## Design System (mandatory)

### Page and Margins

- A4 format
- Margins: 25 mm top, 28 mm bottom, 22 mm left/right (set by the converter via Puppeteer)
- CSS `@page` must only set `size: A4` — do **not** set `margin` in `@page` (the converter controls margins exclusively; adding CSS margins would double them)

### Typography

Use the system font stack for maximum compatibility:

```css
font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
```

### HTML Title

Always include a `<title>` tag matching the document title. The converter extracts it for PDF metadata.

| Element | Size | Weight | Color | Spacing |
|---------|------|--------|-------|---------|
| H1 (document title) | 24pt | 700 (bold) | #000000 | margin-bottom: 28pt |
| H2 (main sections) | 17pt | 600 (semi-bold) | #1D1D1F | margin-top: 32pt; margin-bottom: 12pt |
| H3 (subsections) | 14pt | 600 (semi-bold) | #3A3A3C | margin-top: 20pt; margin-bottom: 8pt |
| Body text | 11pt | 400 (regular) | #1D1D1F | line-height: 1.6 |
| Meta / captions | 9.5pt | 400 | #6E6E73 | line-height: 1.4 |

### Paragraphs

- Maximum 4–6 lines per paragraph
- Clear spacing between paragraphs (`margin-bottom: 10pt`)
- No wall-of-text blocks — break up long passages
- Comfortable line length (the margins already constrain this)

### Content Cards

Use content cards to highlight key insights, definitions, important quotes, or summary takeaways. A content card is a visually distinct block:

```css
.content-card {
  background: #F5F5F7;
  border-left: 4px solid #0071E3;
  border-radius: 6px;
  padding: 16pt 18pt;
  margin: 18pt 0;
}
.content-card .card-label {
  font-size: 9pt;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5pt;
  color: #0071E3;
  margin-bottom: 8pt;
}
.content-card p {
  font-size: 11pt;
  color: #1D1D1F;
  margin: 0;
}
```

Card labels examples: `KEY INSIGHT`, `DEFINITION`, `SUMMARY`, `IMPORTANT`, `EXAMPLE`.

Use 3–6 content cards throughout the document — enough to add structure, not so many they lose impact.

Note: the `.card-label` needs adequate spacing from the card body text — `margin-bottom: 8pt` ensures the label breathes.

### Color System

| Role | Color |
|------|-------|
| Primary text | #1D1D1F |
| Title | #000000 |
| Subsection heading | #3A3A3C |
| Meta / secondary | #6E6E73 |
| Accent (card border, card label) | #0071E3 |
| Card background | #F5F5F7 |
| Page background | #FFFFFF |

No other colors. No gradients. No decorative elements.

### Lists and Tables

- Use bullet lists only when listing genuinely parallel items (not as a substitute for prose)
- Tables only for structured comparative data
- Table styling: light header row (#F5F5F7 background, semi-bold), subtle cell borders (#E5E5EA), 10pt text
- Prefer flowing prose over lists whenever possible

### Horizontal Rules

Use a subtle `<hr>` between H2-level major sections to create visual breathing room:

```css
hr {
  border: none;
  border-top: 1px solid #E5E5EA;
  margin: 28pt 0;
}
```

Do **not** place an `<hr>` directly after the title/subtitle block. The subtitle already provides visual separation. The first `<hr>` should appear after the introductory section text, before the second H2.

### Page Numbers

The converter automatically adds centered page numbers in the footer (`1 / 8` style) using 8pt text in #6E6E73. No manual footer HTML needed — the converter handles this.

### Print Safety

These rules are non-negotiable:

- `word-wrap: break-word; overflow-wrap: break-word;` on body
- No `position: fixed` or `position: absolute`
- No content wider than the text column
- `break-inside: avoid` on content cards and tables
- `break-after: avoid` on headings
- Test mentally: every line must fit within margins; no overflow
- Bottom margin is 28mm (slightly larger than top) to accommodate the page number footer
- **Critical:** never set `margin` in CSS `@page` — the converter controls all margins; adding CSS margins doubles them and wastes space

---

## Content Quality Rules

### Depth

- Write with genuine expertise — no filler, no generic statements
- Each section must offer real insight: explain *why*, not just *what*
- Show connections between concepts
- Include specific examples, data, or concrete illustrations where appropriate
- Aim for the quality of a well-written long-form article or whitepaper

### Structure

Each section follows this pattern:

1. **Brief framing** — one or two sentences establishing context
2. **Core explanation** — clear, precise, logically developed prose
3. **Assessment or implication** — what this means, why it matters, or how it connects

### Length

- The document should be substantial: typically 2,000–4,000 words depending on topic complexity
- Prefer depth over breadth — fewer sections done well over many shallow ones

### Language

- Write in the same language as the user's topic / request
- If the topic is given in German, write the entire document in German
- If in English, write in English
- Clear, precise, professional tone — not academic jargon, not casual blog style

---

## Final Quality Checklist (apply before conversion)

Before converting to PDF, review the HTML and verify:

- [ ] No text can possibly overflow margins (no wide tables, no long unbroken strings)
- [ ] All headings follow the type scale exactly
- [ ] Content cards use `break-inside: avoid`
- [ ] Paragraphs are short (4–6 lines max)
- [ ] Color usage is consistent and limited to the defined palette
- [ ] No orphaned headings at page bottoms (`break-after: avoid`)
- [ ] The document reads as a cohesive, professionally typeset piece

---

## HTML Template Skeleton

Use this as a starting point (expand the content sections):

```html
<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Document Title</title>
<style>
  @page {
    size: A4;
  }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    font-size: 11pt;
    font-weight: 400;
    color: #1D1D1F;
    line-height: 1.6;
    word-wrap: break-word;
    overflow-wrap: break-word;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  h1 {
    font-size: 24pt;
    font-weight: 700;
    color: #000000;
    margin-bottom: 28pt;
    line-height: 1.2;
    break-after: avoid;
  }
  h2 {
    font-size: 17pt;
    font-weight: 600;
    color: #1D1D1F;
    margin-top: 32pt;
    margin-bottom: 12pt;
    line-height: 1.3;
    break-after: avoid;
  }
  h3 {
    font-size: 14pt;
    font-weight: 600;
    color: #3A3A3C;
    margin-top: 20pt;
    margin-bottom: 8pt;
    line-height: 1.3;
    break-after: avoid;
  }
  p {
    margin-bottom: 10pt;
  }
  .meta {
    font-size: 9.5pt;
    color: #6E6E73;
    line-height: 1.4;
  }
  .subtitle {
    font-size: 13pt;
    color: #6E6E73;
    margin-bottom: 32pt;
    font-weight: 400;
  }
  hr {
    border: none;
    border-top: 1px solid #E5E5EA;
    margin: 28pt 0;
  }
  .content-card {
    background: #F5F5F7;
    border-left: 4px solid #0071E3;
    border-radius: 6px;
    padding: 16pt 18pt;
    margin: 18pt 0;
    break-inside: avoid;
  }
  .content-card .card-label {
    font-size: 9pt;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5pt;
    color: #0071E3;
    margin-bottom: 8pt;
  }
  .content-card p {
    font-size: 11pt;
    color: #1D1D1F;
    margin: 0;
  }
  ul, ol {
    margin: 10pt 0;
    padding-left: 20pt;
  }
  li {
    margin-bottom: 4pt;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 16pt 0;
    font-size: 10pt;
    break-inside: avoid;
  }
  th {
    background: #F5F5F7;
    font-weight: 600;
    text-align: left;
    padding: 8pt 10pt;
    border-bottom: 2px solid #E5E5EA;
  }
  td {
    padding: 8pt 10pt;
    border-bottom: 1px solid #E5E5EA;
  }
</style>
</head>
<body>

<h1>Document Title</h1>
<p class="subtitle">Optional subtitle or framing sentence</p>

<h2>First Section Title</h2>
<p>Opening section content goes here...</p>

<h3>Subsection Title</h3>
<p>Subsection content...</p>

<div class="content-card">
  <div class="card-label">Key Insight</div>
  <p>Important takeaway text here.</p>
</div>

<hr>

<h2>Second Section Title</h2>
<p>Next section content...</p>

<!-- Continue with more sections, each separated by <hr> -->

</body>
</html>
```

---

## Start

$ARGUMENTS
