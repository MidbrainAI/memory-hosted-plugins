# MidBrain hosted plugins

Public plugin bundles for Claude, ChatGPT, and Codex, connecting to
`https://memory.midbrain.ai/api/mcp` through the user's authenticated connection.

See [installation and publishing instructions](hosted-plugins/README.md).
The [hosted MCP service](https://github.com/MidbrainAI/memory-mcp-hosted)
implements the tools. These bundles do not include or depend on the
[npm MCP server](https://github.com/MidbrainAI/midbrain-memory-mcp).

## Development

Node.js 22 or newer:

```sh
npm ci --ignore-scripts
npm run check
```

Tests validate bundle manifests, assets, connection settings, and shared skills.
CI runs on Linux, Windows, and macOS. Nothing is published to npm.

## Versions and distribution

Plugin versions live in each bundle's manifest and memory-first skill; keep
these in step. They are independent of the npm MCP server's releases.
Directory submissions and marketplace distribution use this public repository.

## Origin

The base bundles were authored by Marcio Campos in
[original PR #114](https://github.com/MidbrainAI/midbrain-memory-mcp/pull/114)
(source commit `5179e026f6a699f62dff1ffa579121946351078f`).
The migration retains the MIT license and moves only plugin assets, docs, and tests.

Claude capture and its reviewed disclosures were authored in
[original PR #123](https://github.com/MidbrainAI/midbrain-memory-mcp/pull/123)
(source commit `7d1b8af4f292f9ed541cc5fa1cbf09ccfdbc0bf3`).

Codex capture and the marketplace listing were authored in
[original PR #124](https://github.com/MidbrainAI/midbrain-memory-mcp/pull/124)
(source commit `5b81fd6a93c8f62566f005ad3cb9fa24c0fbb921`).
