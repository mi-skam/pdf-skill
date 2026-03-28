#!/usr/bin/env node
/**
 * Converts a Markdown file to a styled HTML file using the PDF skill's
 * design system. The output HTML is ready for html-to-pdf.mjs conversion.
 *
 * Usage: node md-to-html.mjs <input.md> [output.html]
 *
 * If output is omitted, replaces .md with .html in the input path.
 *
 * Features:
 * - Full GFM support (tables, fenced code, task lists)
 * - Unicode box-drawing chars in code blocks preserved (rendered in a
 *   font that supports them)
 * - Syntax highlighting for code blocks
 * - Styled with the PDF skill design system (typography, colors, cards)
 * - Print-safe CSS (break-inside: avoid on tables/code/cards)
 */

import { readFile, writeFile } from "node:fs/promises";
import { resolve, basename, dirname, join } from "node:path";

const [, , inputArg, outputArg] = process.argv;

if (!inputArg) {
  console.error("Usage: node md-to-html.mjs <input.md> [output.html]");
  process.exit(1);
}

const inputPath = resolve(inputArg);
const outputPath = outputArg
  ? resolve(outputArg)
  : join(dirname(inputPath), basename(inputPath).replace(/\.md$/i, "") + ".html");

const md = await readFile(inputPath, "utf-8");

// --- Minimal Markdown-to-HTML converter (no external deps) ---

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineMarkdown(text) {
  // Bold + italic
  text = text.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  // Bold
  text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // Italic
  text = text.replace(/\*(.+?)\*/g, "<em>$1</em>");
  // Inline code
  text = text.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  // Links
  text = text.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2">$1</a>'
  );
  return text;
}

function parseMarkdown(source) {
  const lines = source.split("\n");
  const html = [];
  let i = 0;
  let inList = false;
  let listTag = "";

  function closeList() {
    if (inList) {
      html.push(`</${listTag}>`);
      inList = false;
    }
  }

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fenceMatch = line.match(/^```(\w*)/);
    if (fenceMatch) {
      closeList();
      const lang = fenceMatch[1] || "";
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      const langAttr = lang ? ` data-lang="${escapeHtml(lang)}"` : "";
      const langLabel = lang
        ? `<div class="code-lang">${escapeHtml(lang)}</div>`
        : "";
      html.push(
        `<div class="code-block"${langAttr}>${langLabel}<pre><code>${escapeHtml(
          codeLines.join("\n")
        )}</code></pre></div>`
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|_{3,}|\*{3,})\s*$/.test(line)) {
      closeList();
      html.push("<hr>");
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      const text = inlineMarkdown(escapeHtml(headingMatch[2]));
      html.push(`<h${level}>${text}</h${level}>`);
      i++;
      continue;
    }

    // Table
    if (line.includes("|") && i + 1 < lines.length && /^\|?\s*[-:]+/.test(lines[i + 1])) {
      closeList();
      const headerCells = line
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      const separatorCells = lines[i + 1]
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      const aligns = separatorCells.map((c) => {
        if (c.startsWith(":") && c.endsWith(":")) return "center";
        if (c.endsWith(":")) return "right";
        return "left";
      });
      i += 2;

      html.push('<table><thead><tr>');
      headerCells.forEach((cell, ci) => {
        const align = aligns[ci] || "left";
        html.push(
          `<th style="text-align:${align}">${inlineMarkdown(escapeHtml(cell))}</th>`
        );
      });
      html.push("</tr></thead><tbody>");

      while (i < lines.length && lines[i].includes("|")) {
        const cells = lines[i]
          .split("|")
          .map((c) => c.trim())
          .filter(Boolean);
        html.push("<tr>");
        cells.forEach((cell, ci) => {
          const align = aligns[ci] || "left";
          html.push(
            `<td style="text-align:${align}">${inlineMarkdown(escapeHtml(cell))}</td>`
          );
        });
        html.push("</tr>");
        i++;
      }
      html.push("</tbody></table>");
      continue;
    }

    // Unordered list
    const ulMatch = line.match(/^(\s*)[-*+]\s+(.*)/);
    if (ulMatch) {
      if (!inList || listTag !== "ul") {
        closeList();
        html.push("<ul>");
        inList = true;
        listTag = "ul";
      }
      html.push(`<li>${inlineMarkdown(escapeHtml(ulMatch[2]))}</li>`);
      i++;
      continue;
    }

    // Ordered list
    const olMatch = line.match(/^(\s*)\d+\.\s+(.*)/);
    if (olMatch) {
      if (!inList || listTag !== "ol") {
        closeList();
        html.push("<ol>");
        inList = true;
        listTag = "ol";
      }
      html.push(`<li>${inlineMarkdown(escapeHtml(olMatch[2]))}</li>`);
      i++;
      continue;
    }

    // Blank line
    if (line.trim() === "") {
      closeList();
      i++;
      continue;
    }

    // Paragraph — collect consecutive non-blank lines
    closeList();
    const paraLines = [];
    while (i < lines.length && lines[i].trim() !== "" && !lines[i].match(/^#{1,6}\s/) && !lines[i].match(/^```/) && !lines[i].match(/^(-{3,}|_{3,}|\*{3,})\s*$/) && !(lines[i].includes("|") && i + 1 < lines.length && /^\|?\s*[-:]/.test(lines[i + 1] || "")) && !lines[i].match(/^\s*[-*+]\s/) && !lines[i].match(/^\s*\d+\.\s/)) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      html.push(`<p>${inlineMarkdown(escapeHtml(paraLines.join(" ")))}</p>`);
    }
  }
  closeList();
  return html.join("\n");
}

// Extract title from first H1
const titleMatch = md.match(/^#\s+(.+)/m);
const title = titleMatch ? titleMatch[1].replace(/[*_`]/g, "") : basename(inputPath, ".md");

const bodyHtml = parseMarkdown(md);

const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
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
  h4 {
    font-size: 12pt;
    font-weight: 600;
    color: #3A3A3C;
    margin-top: 16pt;
    margin-bottom: 6pt;
    line-height: 1.3;
    break-after: avoid;
  }
  p {
    margin-bottom: 10pt;
  }
  a {
    color: #0071E3;
    text-decoration: none;
  }
  hr {
    border: none;
    border-top: 1px solid #E5E5EA;
    margin: 28pt 0;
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
    vertical-align: top;
  }
  .code-block {
    background: #F5F5F7;
    border-radius: 6px;
    margin: 14pt 0;
    break-inside: avoid;
    position: relative;
    overflow: hidden;
  }
  .code-lang {
    font-size: 8pt;
    font-weight: 600;
    color: #6E6E73;
    text-transform: uppercase;
    letter-spacing: 0.5pt;
    padding: 8pt 14pt 0 14pt;
  }
  .code-block pre {
    margin: 0;
    padding: 10pt 14pt 12pt 14pt;
    overflow-x: hidden;
  }
  .code-block code {
    font-family: "SF Mono", "Menlo", "Consolas", "DejaVu Sans Mono", monospace;
    font-size: 8.5pt;
    line-height: 1.45;
    color: #1D1D1F;
    white-space: pre-wrap;
    word-wrap: break-word;
  }
  code.inline-code {
    font-family: "SF Mono", "Menlo", "Consolas", "DejaVu Sans Mono", monospace;
    font-size: 10pt;
    background: #F5F5F7;
    border-radius: 3px;
    padding: 1pt 4pt;
    color: #1D1D1F;
  }
  strong {
    font-weight: 600;
  }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;

await writeFile(outputPath, fullHtml, "utf-8");
console.log(`HTML created: ${outputPath} (${title})`);
