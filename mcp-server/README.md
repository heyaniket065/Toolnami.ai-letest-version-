# ToolNami MCP Server

Lightweight **Model Context Protocol (MCP)** server that lets Claude Desktop and other MCP-compatible AI agents run core [ToolNami](https://toolnami.ai.studio) utilities directly inside chat:

- **`format_text`** — Uppercase, lowercase, title case, slugify, trim/collapse whitespace, remove duplicate lines, or sort lines (plus word/character/line stats).
- **`validate_json`** — Strict JSON syntax validator with pretty-print/minify output, nesting depth, and byte count.
- **`generate_simple_pdf`** — Creates a real A4 PDF document using `pdf-lib` and returns Base64 PDF bytes + page count.

## 1. Install & Build

```bash
cd mcp-server
npm install
npm run build
```

## 2. Connect to Claude Desktop

Add this entry to your `claude_desktop_config.json`:

- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "toolnami": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/mcp-server/dist/index.js"]
    }
  }
}
```

Restart Claude Desktop — the 3 ToolNami tools will appear in the tools menu automatically.

## 3. Connect to a Remote AI Agent

For hosted/remote agents (such as web apps or cloud bots), swap `StdioServerTransport` in `src/index.ts` for `StreamableHTTPServerTransport` from `@modelcontextprotocol/sdk/server/streamableHttp.js`, deploy it behind HTTPS (e.g., Cloud Run, Fly.io, or Railway), and point your agent's MCP endpoint URL to `https://your-mcp-host/mcp`.
