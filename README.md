# PDF Skill

A skill for AI coding agents that generates publication-quality A4 PDFs with professional typography, clear hierarchy, and consistent styling.

## Features

- **Topic → PDF**: Research a topic and generate a polished PDF document
- **Markdown → PDF**: Convert any `.md` file to a beautifully styled PDF
- Professional design system (typography, colors, tables, code blocks)
- Unicode box-drawing character support in code blocks
- Preview and verify workflow with page-by-page screenshots

## Install

```bash
npx skills add mi-skam/pdf-skill
```

## Setup

After installing, run once to set up Puppeteer + Chromium:

```bash
cd scripts && bash install.sh
```

## Usage

Invoke the skill by asking your agent to create a PDF about a topic, or to convert a Markdown file to PDF (e.g. `/pdf`).

## License

MIT
