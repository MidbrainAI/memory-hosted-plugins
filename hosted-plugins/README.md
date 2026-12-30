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
for a plugin to set it, so the user pastes it. In the earlier, unversioned
trial (2026-12-11), ChatGPT saved in 73 of 75 chats with the instruction and
74 of 105 without it. Version reporting still needs a separate client trial.
The setup skill is scoped to ChatGPT, even when Codex installs the same bundle.

The Claude bundle ships its own `midbrain-setup` with the same steps and a link
to Claude's official personalization guide. Claude has no onboarding field for plugins,
so nothing starts it on install: the plugin page's "Try in chat" button opens
it as `/midbrain-setup` (checked on claude.ai, 2026-12-11), and the plugin's
description ends with "Say "set up MidBrain" to start". Its description limits
it to Claude chat: in Claude Code the hooks already save every turn.

The connector still works without the plugin. The profile is optional.
Skipping it does not disable the connector. Current tool permissions still apply.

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

## Profile releases

[The manifest](instructions/manifest.json) holds complete user-facing profiles for
each client and a public changelog. The last entry is the latest release.
A published version never changes: a change to its text or notes is a new version.
`sync.mjs` enforces it with the digests in
[published.json](instructions/published.json) and in the hosted catalog, and
refuses to drop a published version. Increment the profile version only when
users need to review different instructions. Plugin and API versions are
independent.

1. Prepare an entry with the next positive integer and both profiles. Have the
   MidBrain team review the behavior, privacy implications and change summary.
2. Run `node hosted-plugins/instructions/sync.mjs ../memory-mcp-hosted --write`
   from the repository root, substituting the companion checkout. Review both
   generated blocks, the server's public notes (`instruction-releases.json`) and
   the copyable text with its checksum (`profile-reviews.json`). Run again without
   `--write` to check for drift, then run `node --test`.
3. Release in this order. For a new version of an existing profile, merge the
   bundles here first, then deploy the hosted service with the exported catalog,
   so a user who follows a notice finds the same paragraph in their setup skill.
   For the first release (v1), deploy the hosted service first: the bundles tell
   users to report `instructions_version`, which only that server code handles.
   Maintain backward compatibility.

A user can leave their existing profile in place. Clients report a version
on ordinary searches and saves. When it is older than the latest release, the
service adds a separate notice with every change since the reported version, the steps, a settings link and
each app's complete paragraph in a code block, even for a user with an older
plugin; `check_midbrain_updates` returns the same notice. The profile asks the
assistant to show those steps and the paragraph once per chat, and the skills say
the same. Where the host shows the MidBrain card, the user can also review and
copy the text there. The model can still omit details, so the card and the review
page stay. A chat profile is edited in that app's settings.

The official release page offers the full paragraph, a Copy button and manual
steps. A test preview is for inspection and copying only. Keep preview fixtures
outside the release manifest. The generator rejects entries tagged as previews.
If the installed setup bundle matches the new version, setup can also display
its own copy verbatim. Never reconstruct a paragraph from the changelog.
Only the user can paste it into their settings. An absent label means unknown.
An observed label alone does not establish approval. No setup check is required
at chat startup.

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
