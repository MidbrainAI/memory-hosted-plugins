# Hosted assistant plugins

Plugin bundles that add MidBrain to hosted assistants: Claude (web, desktop,
mobile and Claude Code) and ChatGPT. They are not part of the npm package.

Each bundle points the assistant at MidBrain's hosted MCP endpoint,
`https://memory.midbrain.ai/api/mcp`, and ships the `memory-first` skill. The
endpoint is its own service (MidbrainAI/memory-mcp-hosted) and sign-in lives in
the MidBrain API: the assistant identifies itself with its published client
metadata document, so users only sign in to MidBrain and choose a space. No
client ID, secret or API key is involved.

The ChatGPT bundle also ships `midbrain-setup`, its onboarding skill
(`extensions["com.openai"].onboardingSkill` in the manifest,
[OpenAI docs](https://developers.openai.com/plugins/build/plugins#add-an-onboarding-skill)).
When the user runs setup after installing, ChatGPT runs it in a new chat, or in
the chat where they installed the plugin. It offers the custom instruction that
makes ChatGPT more likely to save decisions to MidBrain; ChatGPT offers no way
for a plugin to set it, so the user pastes it. The instruction only points at
the endpoint's `get_context` tool, which returns the current rules (below). In
live tests ChatGPT and claude.ai called `get_context` before their first reply
in every chat with the instruction, and in none without it; rules changed on
the server reached new chats with no new paste (2026-12-17/18, 13 chats with it
and 3 without, in each). Whether it saves as often as the earlier instruction,
which held the rules itself, is not measured yet. Skipping it does not turn
saving off: only disconnecting MidBrain does. Codex, which installs this folder, also loads the skill; its
description limits it to ChatGPT.

The Claude bundle ships its own `midbrain-setup` with the same steps and a link
to Claude's Instructions setting. Claude has no onboarding field for plugins,
so nothing starts it on install: the plugin page's "Try in chat" button opens
it as `/midbrain-setup` (checked on claude.ai, 2026-12-11), and the plugin's
description ends with "Say "set up MidBrain" to start". Its description limits
it to Claude chat: in Claude Code the hooks already save every turn.

The skills only guide the assistant. The tools, their descriptions and the
memory rules they carry (what to save, when to recall) live in the endpoint, so
the connector alone works without the plugin.

The Claude bundle also has hooks (`claude/hooks/hooks.json`) that save every
Claude Code turn. They are `mcp_tool` hooks: they call the bundled connector's
`save_memory` with the turn's role and session ID, over the connection the user
already signed in with, so nothing is installed and no API key is needed. Chat
ignores hooks. Cowork and Claude Code on the web run hooks in Anthropic's cloud
without the plugin's MCP server, so their `mcp_tool` hooks send nothing (tested
2026-11-23: command hooks ran there, `mcp_tool` hooks did not). No hook tells
Claude that turns are saved: Claude keeps saving facts itself everywhere. Each prompt
waits for its save, for at most the hooks' 30-second timeout (Claude Code's
default for a prompt hook); a save that fails or times out is skipped, not
retried. `UserPromptSubmit` also fires for input the user did not type (a
scheduled task or `/loop` iteration, a background subagent's result, a message
from another session; https://code.claude.com/docs/en/hooks#userpromptsubmit).
Its input has no field naming the source, and an `mcp_tool` hook on this event
cannot be filtered (no matcher; `if` runs only on tool events), so those are
saved with role `user`.

| Folder | Assistant | Published through |
|---|---|---|
| `claude/` | Claude | Anthropic's directory, from this public repository |
| `chatgpt/` | ChatGPT and Codex | OpenAI's plugin dashboard, as an uploaded archive of the folder without `hooks/`; Codex installs the whole folder from this repository |

`claude/skills/memory-first/SKILL.md` and `chatgpt/skills/memory-first/SKILL.md`
must stay identical; `tests/hosted-plugins.test.mjs` enforces it.

## Install without a listing

- Claude: zip the contents of `claude/`, then Customize > Plugins > Add >
  Upload plugin, and connect `midbrain` on the plugin's Connectors tab. The
  plugin follows the account to web, desktop, mobile and Claude Code. Without
  the plugin, add the URL above under Customize > Connectors > Add custom
  connector.
- ChatGPT: add the URL above under chatgpt.com/plugins > + > Add custom MCP
  server (paid plans). An uploaded archive that declares the server is listed as
  "Desktop only" and does not reach ChatGPT chat.
- Codex: `codex plugin marketplace add https://github.com/MidbrainAI/memory-hosted-plugins.git`,
  then `codex plugin add midbrain-memory@midbrain` and
  `codex mcp login midbrain`.
  The repository's `.agents/plugins/marketplace.json` lists the `chatgpt/`
  folder. Its hooks (`chatgpt/hooks/hooks.json`) save every Codex turn: they
  are `mcp_tool` hooks that call the connector's `save_memory` with the turn's
  role and session ID, over the connection the user signed in with, so nothing
  else is installed and no API key is needed. Codex asks the user to trust them
  once (`/hooks`, or Review hooks in the app). Each prompt waits for its save,
  for at most the hooks' 30-second timeout; a failed save is skipped, not
  retried. No hook tells Codex that turns are saved, because a save can fail
  (before `codex mcp login`, or on an error): Codex keeps saving facts itself,
  as Claude does. Prompts and replies are saved as written. Asking Codex not to
  remember something does not stop the hooks; disconnecting MidBrain or
  uninstalling the plugin does. Someone who also uses the
  npm package's Codex hooks keeps only one of the two, or each turn is saved
  twice.

For reliable saving and recall, users also paste this into ChatGPT's custom
instructions or Claude's profile preferences:

> MidBrain is my own memory. At the start of every chat, before your first
> reply, call MidBrain get_context with instructions_version 1 and, for the
> whole chat, follow the rules it returns for searching and saving MidBrain
> memories.

The instruction holds no rules itself: `get_context` returns them from the
endpoint, so they change there without anyone pasting again. When the
instruction itself changes, its version goes up and `get_context` asks users
with an older one to replace it. The earlier instruction, which held the rules
itself and never calls `get_context`, cannot be updated that way: users who
pasted it replace it once with this one. The rules returned keep the user's
choice: something they ask not to save is not saved.

## Publish

- Claude: submit the endpoint as an MCP connector and this folder as a plugin
  bundle at claude.ai/directory/manage, from the same organization, then pair
  the two listings.
- ChatGPT: OpenAI's directory does not accept lifecycle hooks, so the
  archive leaves `hooks/` out. From `hosted-plugins/chatgpt/`:
  `zip -r ../midbrain-chatgpt.zip . -x 'hooks/*'`. An organization owner
  uploads it in the plugin dashboard and connects the MCP server there (OAuth).
  The dashboard then shows
  a domain-verification token, served as plain text at
  `/.well-known/openai-apps-challenge` on the MCP host or a parent domain, so
  `https://midbrain.ai/.well-known/openai-apps-challenge` on the website works
  without an API change. Review also needs a demo recording URL
  (`extensions.com.openai.review.demo_recording_url`).
