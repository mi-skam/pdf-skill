#!/usr/bin/env node
/**
 * Converts an HTML file to a high-quality PDF using Puppeteer.
 *
 * Usage: node html-to-pdf.mjs <input.html> [output.pdf]
 *
 * If output is omitted, replaces .html with .pdf in the input path.
 * Extracts <title> from HTML for PDF metadata.
 * Margins are controlled via CSS @page in the HTML — the converter
 * does NOT set its own margins (to avoid double-margin conflicts).
 * Page numbers are added via a footer template.
 */

import { readFile } from "node:fs/promises";
import { resolve, basename, dirname, join } from "node:path";
import puppeteer from "puppeteer";

const [, , inputArg, outputArg] = process.argv;

if (!inputArg) {
	console.error("Usage: node html-to-pdf.mjs <input.html> [output.pdf]");
	process.exit(1);
}

const inputPath = resolve(inputArg);
const outputPath = outputArg ? resolve(outputArg) : join(dirname(inputPath), basename(inputPath, ".html") + ".pdf");

const html = await readFile(inputPath, "utf-8");

const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();

await page.setContent(html, { waitUntil: "networkidle0" });

// Extract title from HTML for metadata
const title = await page.evaluate(() => {
	const el = document.querySelector("title");
	return el ? el.textContent.trim() : "";
});

await page.pdf({
	path: outputPath,
	format: "A4",
	printBackground: true,
	preferCSSPageSize: false,
	displayHeaderFooter: true,
	headerTemplate: "<span></span>",
	footerTemplate: `
    <div style="width: 100%; font-size: 8pt; color: #6E6E73; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <span class="pageNumber"></span> / <span class="totalPages"></span>
    </div>
  `,
	margin: {
		top: "25mm",
		bottom: "28mm",
		left: "22mm",
		right: "22mm",
	},
});

await browser.close();

console.log(`PDF created: ${outputPath} (${title || "untitled"})`);
