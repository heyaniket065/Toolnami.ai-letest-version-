import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { z } from "zod";

const server = new McpServer({
  name: "toolnami-mcp-server",
  version: "1.0.0",
});

// Helper: measure JSON nesting depth safely
function getJsonDepth(value: unknown, current = 0): number {
  if (value === null || typeof value !== "object") return current;
  if (Array.isArray(value)) {
    return value.length === 0
      ? current + 1
      : Math.max(...value.map((item) => getJsonDepth(item, current + 1)));
  }
  const vals = Object.values(value as Record<string, unknown>);
  return vals.length === 0
    ? current + 1
    : Math.max(...vals.map((item) => getJsonDepth(item, current + 1)));
}

// Helper: wrap long text lines to fit within a given PDF line width
function wrapText(
  text: string,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  fontSize: number,
  maxWidth: number,
): string[] {
  const result: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    if (!paragraph.trim()) {
      result.push("");
      continue;
    }
    const words = paragraph.split(/\s+/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        line = candidate;
      } else {
        if (line) result.push(line);
        line = word;
      }
    }
    if (line) result.push(line);
  }
  return result;
}

// 1. Text Formatter Tool
server.tool(
  "format_text",
  "Format and analyze text using ToolNami text utilities (uppercase, lowercase, titlecase, slugify, trim_collapse, remove_duplicate_lines, sort_lines).",
  {
    text: z.string().min(1).describe("The raw input text to format."),
    operation: z
      .enum([
        "uppercase",
        "lowercase",
        "titlecase",
        "slugify",
        "trim_collapse",
        "remove_duplicate_lines",
        "sort_lines",
      ])
      .describe("Formatting transformation to apply."),
  },
  async ({ text, operation }) => {
    let output = text;

    switch (operation) {
      case "uppercase":
        output = text.toUpperCase();
        break;
      case "lowercase":
        output = text.toLowerCase();
        break;
      case "titlecase":
        output = text
          .toLowerCase()
          .replace(/\b\w/g, (ch) => ch.toUpperCase());
        break;
      case "slugify":
        output = text
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9\s-]/g, "")
          .replace(/[\s_-]+/g, "-")
          .replace(/^-+|-+$/g, "");
        break;
      case "trim_collapse":
        output = text
          .split(/\r?\n/)
          .map((l) => l.trim().replace(/\s+/g, " "))
          .join("\n")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
        break;
      case "remove_duplicate_lines": {
        const seen = new Set<string>();
        output = text
          .split(/\r?\n/)
          .filter((l) => {
            if (seen.has(l)) return false;
            seen.add(l);
            return true;
          })
          .join("\n");
        break;
      }
      case "sort_lines":
        output = text
          .split(/\r?\n/)
          .sort((a, b) => a.localeCompare(b))
          .join("\n");
        break;
    }

    const words = output.trim() ? output.trim().split(/\s+/).length : 0;
    const lines = output ? output.split(/\r?\n/).length : 0;

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              operation,
              formattedText: output,
              stats: {
                characters: output.length,
                words,
                lines,
              },
              source: "https://toolnami.ai.studio/tools/text-formatter",
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// 2. JSON Validator & Formatter Tool
server.tool(
  "validate_json",
  "Validate a JSON string, report exact syntax errors, and return pretty-printed or minified output with structural stats.",
  {
    jsonString: z.string().min(1).describe("The JSON payload string to validate."),
    mode: z
      .enum(["pretty", "minify"])
      .default("pretty")
      .describe("Formatting mode for valid JSON output."),
    indent: z
      .number()
      .int()
      .min(1)
      .max(8)
      .default(2)
      .describe("Indentation spaces when mode is 'pretty'."),
  },
  async ({ jsonString, mode, indent }) => {
    try {
      const parsed: unknown = JSON.parse(jsonString);
      const formatted =
        mode === "minify" ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent);
      const rootType = Array.isArray(parsed) ? "array" : parsed === null ? "null" : typeof parsed;
      const topLevelCount =
        parsed && typeof parsed === "object"
          ? Array.isArray(parsed)
            ? parsed.length
            : Object.keys(parsed).length
          : 0;

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                valid: true,
                rootType,
                topLevelCount,
                depth: getJsonDepth(parsed),
                bytes: Buffer.byteLength(formatted, "utf8"),
                formatted,
                source: "https://toolnami.ai.studio/tools/json-validator",
              },
              null,
              2,
            ),
          },
        ],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Invalid JSON syntax";
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                valid: false,
                error: message,
                source: "https://toolnami.ai.studio/tools/json-validator",
              },
              null,
              2,
            ),
          },
        ],
      };
    }
  },
);

// 3. Simple PDF Generator Tool
server.tool(
  "generate_simple_pdf",
  "Generate a clean A4 PDF document from a title and body text, returning Base64 PDF bytes and document metadata.",
  {
    title: z.string().min(1).max(200).describe("Heading displayed at the top of the PDF."),
    body: z.string().min(1).max(50000).describe("Plain-text body content (supports newlines)."),
    author: z.string().max(120).optional().describe("Optional PDF author metadata."),
  },
  async ({ title, body, author }) => {
    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(title);
    pdfDoc.setCreator("ToolNami MCP Server (https://toolnami.ai.studio)");
    if (author) pdfDoc.setAuthor(author);

    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const pageWidth = 595.28; // A4 width (pt)
    const pageHeight = 841.89; // A4 height (pt)
    const margin = 50;
    const maxWidth = pageWidth - margin * 2;

    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;

    // Draw title
    const titleSize = 20;
    const titleLines = wrapText(title, fontBold, titleSize, maxWidth);
    for (const line of titleLines) {
      page.drawText(line, {
        x: margin,
        y,
        size: titleSize,
        font: fontBold,
        color: rgb(0.06, 0.14, 0.32),
      });
      y -= titleSize + 6;
    }

    // Divider line
    y -= 6;
    page.drawLine({
      start: { x: margin, y },
      end: { x: pageWidth - margin, y },
      thickness: 1,
      color: rgb(0.82, 0.86, 0.92),
    });
    y -= 20;

    // Draw body lines across pages as needed
    const bodySize = 11.5;
    const lineHeight = 17;
    const bodyLines = wrapText(body, fontRegular, bodySize, maxWidth);

    for (const line of bodyLines) {
      if (y < margin + lineHeight) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      if (line) {
        page.drawText(line, {
          x: margin,
          y,
          size: bodySize,
          font: fontRegular,
          color: rgb(0.15, 0.18, 0.24),
        });
      }
      y -= lineHeight;
    }

    const pdfBytes = await pdfDoc.save();
    const base64 = Buffer.from(pdfBytes).toString("base64");

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              title,
              filename:
                title
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-+|-+$/g, "") || "toolnami-document",
              mimeType: "application/pdf",
              pages: pdfDoc.getPageCount(),
              sizeBytes: pdfBytes.byteLength,
              base64,
              source: "https://toolnami.ai.studio",
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("ToolNami MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error in ToolNami MCP server:", err);
  process.exit(1);
});
