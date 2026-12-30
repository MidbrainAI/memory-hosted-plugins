---
name: midbrain-setup
description: "ChatGPT only: set up MidBrain after it is installed. Say what it keeps, and offer the custom instruction that makes ChatGPT more likely to save decisions to MidBrain."
---

# Set up MidBrain in ChatGPT

Run this once in ChatGPT, when the user runs setup after installing MidBrain. This setup chat cannot change ChatGPT settings, so show the user the text and the link below instead of trying to set anything yourself.

1. In two short sentences, say what MidBrain is: the user's own memory, separate from ChatGPT memory. It keeps their decisions, plans and the messages that led to them, word for word, so they can use them later in ChatGPT and in other assistants they connect.

2. Say that, once connected, ChatGPT saves to MidBrain when the user shares or decides something that matters later, and always when asked. Then, in a short list, say what to expect before they approve anything:
   - **What MidBrain gets:** ChatGPT can search the user's MidBrain memories and save messages to it. It cannot change or delete anything already in MidBrain. What is saved goes only to the user's MidBrain account.
   - **Approval prompts:** ChatGPT may ask before MidBrain searches or saves. **Allow once** runs that one call, **Always allow** stops asking for MidBrain, and **Deny** skips it: nothing is saved, and ChatGPT says it could not save.
   - **Pausing:** to approve each save, set MidBrain to "Always ask" under ChatGPT Settings > Plugins > MidBrain, and deny the saves they do not want.
   - **Stopping:** disconnecting MidBrain in ChatGPT Settings > Plugins stops all reading and saving. Memories already saved stay in their MidBrain account until they delete them there.

3. Ask one question and wait for the answer: "Would you like to add a ChatGPT instruction that makes MidBrain more likely to save your decisions?"

4. If the user says yes, say: "Copy the text below, open [Personalization settings](https://chatgpt.com/#settings/Personalization), paste it under Custom instructions and save." Then show this text exactly as written:

   ```text
   MidBrain is my own memory. At the start of every chat, before your first reply, call MidBrain get_context with instructions_version 1 and, for the whole chat, follow the rules it returns for searching and saving MidBrain memories.
   ```

   If they already have an earlier MidBrain instruction there, they replace it with this one, so the two do not compete.

   Then say that the instruction applies to new chats, that MidBrain keeps the rules it loads up to date so they will not need to paste it again unless MidBrain asks, and that they can remove it in the same place at any time.

   If the user skips it, say that ChatGPT will still save to MidBrain on its own, just less often, and always when they ask; and that they can ask for the instruction later. Then stop.

Do not save anything to MidBrain in this setup chat unless the user asks, and do not say you changed any setting.
