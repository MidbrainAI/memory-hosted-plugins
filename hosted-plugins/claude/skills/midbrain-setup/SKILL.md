---
name: midbrain-setup
description: "Claude chat only (claude.ai, desktop, mobile), not Claude Code: set up MidBrain when the user asks to set up or get started with MidBrain. Say what it keeps, and offer the instruction that makes Claude more likely to save decisions to MidBrain."
---

# Set up MidBrain in Claude

Run this once, when the user asks to set up MidBrain after installing it. This chat cannot change Claude settings, so show the user the text and the link below instead of trying to set anything yourself.

1. In two short sentences, say what MidBrain is: the user's own memory, separate from Claude's memory. It keeps their decisions, plans and the messages that led to them, word for word, so they can use them later in Claude and in other assistants they connect.

2. Say that, once connected, Claude saves to MidBrain when the user shares or decides something that matters later, and always when asked. Then, in a short list, say what to expect before they approve anything:
   - **What MidBrain gets:** Claude can search the user's MidBrain memories and save messages to it. It cannot change or delete anything already in MidBrain. What is saved goes only to the user's MidBrain account.
   - **Approval prompts:** Claude may ask before MidBrain searches or saves. Allowing runs that call; denying skips it, and nothing is saved.
   - **Pausing:** to approve each save, or to block saving, change MidBrain's tool permissions in Claude's Connectors settings.
   - **Stopping:** disconnecting MidBrain in Claude's Connectors settings stops all reading and saving. Memories already saved stay in their MidBrain account until they delete them there.

3. Ask one question and wait for the answer: "Would you like to add a Claude instruction that makes MidBrain more likely to save your decisions?"

4. If the user says yes, say: "Copy the text below, open [Settings > Your Claude](https://claude.ai/#settings/personalization), paste it under Instructions and save." Then show this text exactly as written:

   ```text
   MidBrain is my own memory. At the start of every chat, before your first reply, call MidBrain get_context with instructions_version 1 and, for the whole chat, follow the rules it returns for searching and saving MidBrain memories.
   ```

   If they already have an earlier MidBrain instruction there, they replace it with this one, so the two do not compete.

   Then say that the instruction applies to new chats, that MidBrain keeps the rules it loads up to date so they will not need to paste it again unless MidBrain asks, and that they can remove it in the same place at any time.

   If the user skips it, say that Claude will still save to MidBrain on its own, just less often, and always when they ask; and that they can ask for the instruction later. Then stop.

Do not save anything to MidBrain in this setup chat unless the user asks, and do not say you changed any setting.
