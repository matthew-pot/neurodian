<h1 align="center">Neurodian</h1>

<p align="center">Your notes, reworked with a right-click. Your AI chats, kept as a log in your notes.<br>With Claude Code, Codex or OpenRouter.</p>

<p align="center">
  <a href="https://obsidian.md/plugins?id=note-cli"><img alt="Install in Obsidian" src="https://img.shields.io/badge/Obsidian-Install-7C3AED?logo=obsidian&logoColor=white"></a>
  <a href="https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md"><img alt="Version" src="https://img.shields.io/github/manifest-json/v/matthew-pot/neurodian?label=version"></a>
  <img alt="Obsidian desktop" src="https://img.shields.io/badge/Obsidian-desktop%201.11.4%2B-informational">
  <a href="https://github.com/matthew-pot/neurodian/blob/main/LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green"></a>
</p>

<p align="center">English · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ja.md">日本語</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.de.md">Deutsch</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.fr.md">Français</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.es-419.md">Español (Latinoamérica)</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.pt-BR.md">Português (Brasil)</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ko.md">한국어</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.zh-CN.md">简体中文</a></p>

## Main features

### Dozens of ready-made AI actions, a right-click away

Select text, right-click and choose a ✨ AI action, each one built for its job: translate (189 languages), proofread, summarize, explain, look up in the AI dictionary, add checked sources, add tags and links, structure the note, make a diagram, table, chart or code, or draft one of 148 kinds of document. Results are checked before they are written (links respond, sources exist, diagrams draw) and go straight into the note, where the text is; one undo restores it.

Not sure which one to choose? **🪄 Let AI improve the note** reads the note and suggests the actions that would help it, each with what it would do there; the ones you keep run one after another without asking anything more: the AI makes their choices (where to embed from, the format, the language …). Switch on **Make it rich** in its window and it also suggests decorating the text and embedding images, videos and maps.

The actions don’t need the chat: use them on their own, or next to the chat you already use.

![Translate into French, Proofread, Summarize and Look up meaning run in turn on one note](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-3-ai-actions.gif)

Or say what you want in your own words: **Run with instruction…** writes the result below the text.

![A list of stops turned into a table with suggested times by Run with instruction](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-run-with-instruction.gif)

### Your conversations stay in your notes

Every question and answer is written into a note as the chat goes on: into the note you choose, or each chat thread into a new note of its own, in plain Markdown with the date and time and the model that answered. Over the weeks, your chats become a log you can search, link and edit, not a history left behind in a panel. One click turns writing off when you only want to ask.

![A question asked in the chat and the answer written into the note, ready to edit](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-chat-to-note.gif)

*Some waiting time for the AI is sped up in these recordings. They were made with version 1.x, where the chat was a panel at the bottom of the window; from 2.0 it is a floating input bar by default, and some menu items have new names.*

### A memory that grows from your conversations

With **Memory** (on by default), the chat remembers what matters, the way a brain does. Once a day, the AI reads the conversations written into your notes, with no tools and no access to your vault, and proposes what is worth keeping: facts, preferences, decisions, projects. Each proposal shows the words of the conversation it rests on, and nothing is remembered until you approve it. The memory is kept as plain notes in a `Memory` folder that you can read and edit, and each new message brings back the notes it concerns. Claude Code in the terminal can read it too. [More about Memory](#memory)

### And also

- **The AI you already have.** Runs the Claude Code and Codex programs you installed and signed in to, so your Claude or ChatGPT plan is used without an API key, or any model on OpenRouter with your own key. No Neurodian account, server or telemetry.
- **Voice and files.** Dictate (on-device on a Mac, with whisper.cpp or a speech service you choose), attach images and PDFs, transcribe audio and video, turn a PDF into Markdown, then summarize or translate the result like any other text.
- **Your vault stays yours.** AI actions run in an empty folder with no access to your vault, and the details of sources come from Crossref, Open Library or NDL Search, not from the model. Folders you mark stay off-limits to the AI.

## Quick start

1. In Obsidian, open **Settings → Community plugins → Browse**, search for **Neurodian**, then install and enable it ([or open it in Obsidian](https://obsidian.md/plugins?id=note-cli)).
2. Set up at least one provider:
   - **Claude Code**: install it, run `claude` once in a terminal and sign in.
   - **Codex**: install it and run `codex` once to sign in.
   - **OpenRouter**: paste an API key in Neurodian’s settings.
3. Select any text, right-click and choose **✨ AI actions**. To chat, click **Neurodian** in the status bar.

On a Mac, on-device voice input also needs `NoteSpeech.app` (see [Install and update](#install-and-update)).

## All features at a glance

| | |
| --- | --- |
| **Polish** | Let AI improve the note (it suggests the actions that fit the note and runs those you keep) · Translate… (189 languages, also into braille, Morse code or a spelling alphabet) · Proofread (spelling and grammar, consistent notation, suggest a rewrite) · Summarize · Highlight the key points · Add readings (ruby) |
| **Understand** | Check the content (facts, numbers and logic, counterarguments, ways it could fail, how each side would take it), of your own writing or someone else’s · Look up in the AI dictionary (from a word or only a vague description) · Explain, briefly or in detail · Add or show sources, in 20+ citation styles |
| **Organize** | Add tags and links from your vault · Retitle the note · Run on a whole folder (and organize it into subfolders) · Structure the note · Manage tasks (14 methods, from the Eisenhower matrix to a Gantt chart, as tables) · Make a quiz or flashcards · Saved instructions with their own hotkeys |
| **Create** | Diagram or table (64 formats) · Make a chart from a table or data · Make an image (infographic) · Make a document… (148 kinds, with web research and checked sources) · Come up with ideas (proposals, other angles, questions) · Write code and Debug code |
| **Bring in** | Collect the latest… news and videos, and subscribe · Make a web app and embed it (a page with data, or an app that keeps what you enter) · Embed a website, video, podcast, map, image or stock chart from words · Embed a link from words (to the web or a note of the vault; a link card or a plain link) · Read text or transcribe (images, scanned PDFs, audio, video) · Turn a PDF into Markdown |
| **Math and music** | Enter a formula (exact computing, graphs, balancing chemical equations, about 1,480 named formulas) · Write a score (ABC notation, drawn in the note) |
| **Remember** | Memory (recalled with each message, consolidated once a day with your approval, readable by Claude Code in the terminal) · Continue a conversation from its note (optionally also past Claude Code’s 30 days) |
| **Chat** | Floating bar, sidebar, bottom pane or full page · voice · attachments · Claude Code and Codex slash commands · approvals · folders AI cannot access |

Also: a vertical preview for Japanese, Chinese and Mongolian writing.

## What’s new

- **🔗 Embed a link from words and 🎙️ podcasts** (2.25.0): Embed a link from words is an item of its own in the AI menu, and makes a link card or a plain link, as you choose. Embed content from words also embeds podcasts (from 17 services by country, such as Apple Podcasts, Spotify and NetEase Cloud Music). With nothing selected, both ask for the words in a window. After an embed, the cursor is at its end. Make a document… gains Simulation.
- **🪄 Make it rich** (2.24.0): in the window of Let AI improve the note, this switch (off by default) adds the ways to make the note richer: decorating the text (size, color, bold, underline, highlight) and embedding images, videos, maps and pages where they help.
- **🪄 Let AI improve the note** (2.23.0): not sure which action to choose? This one, right below Write by voice, reads the note and suggests up to five actions of the AI menu that would help it (the limit can be changed or removed in its window), each with what it would do there, and runs those you keep one after another.
- **🔎 Check the content and 💭 Come up with ideas** (2.22.0): Check the content is now a menu of its own, for your own writing and for someone else’s (a web page, a PDF): check facts, numbers and logic, think of counterarguments, look for ways it could fail, and consider how each side would take it. Come up with ideas proposes ideas, other angles and questions, and you choose the ones to keep. Nothing is invented: numbers and facts come from the text or from linked pages, and assumptions are listed.
- **🪟 Make a web app and embed it** (2.21.0): ask for, say, “Spotify’s weekly chart in South Korea” or “a simple household budget”, and the AI makes a page with the data (from the web or from the note) and embeds it in the note. It can be an app that keeps what you enter, and it can be made again every day or week. The page runs in an isolated frame and cannot reach the vault or the computer.
- **Write by voice, Instruct by voice** (2.20.0): dictate at the cursor of a note, and run AI actions by saying what to do. From the AI menu, commands, and the microphones of the ribbon and the status bar.
- **Nine more speech recognition services** (2.19.0): AmiVoice, Daglo, Sarvam AI, Doubao Speech (Volcengine), iFlytek, CLOVA Speech (NAVER), Amberscript, Happy Scribe and DeepL Voice, each with your own key.
- **Wispr Flow and Superwhisper** (2.18.0): Speech recognition can be Wispr Flow (its API) or Superwhisper (the microphone button starts and stops the app’s recording). Dictating with either app’s own hotkey works in notes and in the chat input as it is.
- **Obsidian’s own formats** (2.17.0): **Put it on a canvas** in Diagram or table lays out flowcharts, mind maps and more on a Canvas. The checklist of Manage tasks is written in the Tasks plugin’s format (or Dataview’s), with priorities, dates and dependencies, so other tools can gather the tasks; tasks can also be written as notes and listed in Bases, as tables and a board. **Turn the Mermaid diagram into a canvas** does the same for a diagram already in a note.
- **AI actions on a folder** (2.16.0): right-click a folder in the file explorer and, under **✨ AI actions**, add tags and links, retitle, structure with headings, add a summary or highlight the key points in every note inside. The proposals are checked together before anything is written, and the whole run can be undone at once. **Organize the folder** sorts its notes into subfolders with fitting names. The new action **Retitle the note** proposes names that fit the note and renames it, links kept.
- **Forms of countries and regions in Make a document** (2.15.0): a document can follow the form of 24 countries and regions (the parts, set phrases, dates and notation their rules prescribe), named with its basis in the first line, or the form inferred from the note. A new kind, Official document, covers notices and replies of government bodies.
- **No Japanese Wikipedia as a source** (2.14.1): because the quality of its information has serious problems, ja.wikipedia.org is never used as a source by any feature that searches the web, including the AI dictionary and the chat. This cannot be changed in the settings.
- **Automatic approval of memory** (2.14.0): safe changes can be written without asking, with Undo, Manage memories, Forget this memory and Delete all memories to keep the memory in your hands.
- **Memory** (2.13.0): a long-term memory for the chat, kept as notes in the vault. Once a day, what the conversations in your notes showed is proposed with quotes as evidence, written only when you approve it, and recalled when a later message touches it. Claude Code in the terminal can read it too.
- **Lasting conversations** (2.12.18): **Continue the conversation in this note** (or `/continue`) takes a conversation up again from its note: the same Claude Code or Codex session while it exists, a Claude Code session kept encrypted in the vault (optional; also past Claude Code’s 30 days and on another computer), or else the turns written in the note.
- **Manage tasks** (2.12.16): 14 task management methods as tables, from a brain dump and the Eisenhower matrix to a Gantt chart and a Kanban board, empty or filled from the note, then carried over to the next day without AI.
- **Write to a new note** (2.12.12): each chat thread can go into a note of its own, named after its first question, so every conversation is kept as a log.
- **AI actions on PDFs** (2.12.12): right-click a page with nothing selected for **AI action on this page**, and the actions no longer go missing from the PDF viewer’s menu.
- **Look up in the AI dictionary**: a dictionary or encyclopedia entry from a word, or from a vague description, checked with web search.
- **Make a chart from a table or data**: line, bar, area, scatter or pie, saved as SVG and readable for every kind of colour vision.
- **Every AI action in sight** (2.12.13): all actions are at the top level of the menu, each with an emoji, in the same place wherever the cursor is; on an embed, those that work on it come first. Every item is also a command you can give a hotkey.
- **AI actions on embeds and videos**: right-click a PDF, image, audio or video in a note, or a video from YouTube and other sites, to transcribe, summarize or translate it. Long recordings no longer stall Obsidian.

Every version is in the [changelog](https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md).

## Privacy and trust

- Neurodian talks to the provider you choose and, only when an action needs it, to services that check links, sources and videos. The full list is under [What is sent where](#ai-actions).
- AI actions send the selected text and, by default, the note around it (10,000 characters by default; can be turned off). Properties are never sent.
- The chat writes only to the note you pick (or a new note per thread), and nothing at all with both **Write to current note** and **Write to a new note** off.
- Japanese Wikipedia is never used as a source when AI searches the web, because the quality of its information has serious problems.
- [Folders AI cannot access](#folders-ai-cannot-access) keep chosen folders away from Claude Code, Codex and AI actions.
- [Memory](#memory) is on by default, and nothing is remembered until you approve it. Consolidation sends the turns written into notes (not those in folders AI cannot access) to the provider of AI actions; turn Memory off in the settings to stop it.

> **Not affiliated with Anthropic, OpenAI or OpenRouter.** This is an independent plugin. It starts the Claude Code and Codex programs that you install yourself and does not include or redistribute their software. See [NOTICE](https://github.com/matthew-pot/neurodian/blob/main/NOTICE).

## Requirements

- Obsidian desktop 1.11.4 or later. Verified on macOS; Windows and Linux are supported by design but not yet verified.
- At least one provider: Claude Code 2.1.335 or later, Codex (a version with `codex exec --output-schema`), or an OpenRouter API key.
- Optional: ffmpeg (long audio and video), yt-dlp (videos from sites), whisper.cpp (offline voice input).

## Documentation

[Install and update](#install-and-update) · [Providers](#providers) · [Where the chat is shown](#where-the-chat-is-shown) · [Conversation and notes](#conversation-and-notes) · [Continue a conversation](#continue-a-conversation) · [Memory](#memory) · [AI actions](#ai-actions) · [Vertical preview](#vertical-preview) · [Enter a formula](#enter-a-formula) · [Manage tasks](#manage-tasks) · [Make a chart](#make-a-chart-from-a-table-or-data) · [Write a score](#write-a-score) · [Attaching files](#attaching-files) · [Commands and permissions](#commands-and-permissions) · [Run in Terminal](#run-in-terminal-macos) · [Folders AI cannot access](#folders-ai-cannot-access) · [Voice input](#voice-input) · [License](#license)

## Install and update

**From Obsidian (recommended).** Settings → Community plugins → Browse → **Neurodian** → Install, then Enable. Updates come through **Check for updates** in the same place.

**By hand.** Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/matthew-pot/neurodian/releases/latest) into `.obsidian/plugins/note-cli/` in your vault, restart Obsidian and enable Neurodian under **Community plugins**. Keep your existing `data.json`. The plugin ID (`note-cli`) is the same as in earlier versions, so settings, hotkeys and saved API keys carry over.

**On-device voice input on a Mac** also needs `NoteSpeech.app` in that folder: copy the [`NoteSpeech.app`](https://github.com/matthew-pot/neurodian/tree/main/NoteSpeech.app) folder of this repository there. Everything else is inside the three files: the braille tables, the formula collection and the table of the elements are in `main.js`, and the plugin downloads nothing when it runs.

**Coming from 1.x?** Your settings are kept. The first start of 2.0 or later offers **Use the previous layout (full width at the bottom)**; the same choice is in Settings → Neurodian → **Display** at any time.

## Providers

- **Claude Code** uses the `claude` program installed on your computer. Start it once in a terminal and sign in first.
- **Claude Code sign-in** in the settings chooses how usage is billed. **Automatic** follows the CLI's default: if the environment variable `ANTHROPIC_API_KEY` is set, Claude Code uses that key (billed as API usage); otherwise it uses your Claude subscription. **Claude subscription** ignores an API key in the environment. **API key** uses the Anthropic API key saved in the settings (or the environment variable if none is saved). Obsidian started from the Dock inherits variables set with `launchctl setenv`, so check this to avoid unexpected API charges.
- **Codex** uses `codex app-server`. Sign in with `codex` first. Selecting the model field fetches the list of models the CLI can use; you can also type a model ID.
- Choosing **API key** under **Codex sign-in** runs Codex with the OpenAI API key saved in the settings. `codex app-server` does not read the environment variable `OPENAI_API_KEY`, so the plugin registers the key with Codex. To avoid overwriting your ChatGPT sign-in, it then uses a separate folder, `~/.claude-note-cli/codex`, with a copy of the settings in `~/.codex/config.toml`. Switching the sign-in method starts a new Codex conversation.
- **OpenRouter** needs an API key saved in the settings, which is kept in Obsidian's secret storage. The environment variable `OPENROUTER_API_KEY` also works. Fetching the model list needs an internet connection.
- If a CLI can't be found, enter the full path of its executable in Neurodian's settings. On a Mac, `command -v claude` or `command -v codex` in a terminal shows it.
- The model and thinking effort are remembered per provider. **Automatic** uses the provider's default. Which effort levels a model accepts depends on the model.
- Claude Code and Codex work in the current vault. What is sent to OpenRouter is the questions and answers of the same conversation. Choosing a note only sets where the conversation is written.

## Where the chat is shown

Choose under **Display** in the settings, or from the layout button in the chat’s header:

| Display | Where |
| --- | --- |
| Floating (default) | An input bar at the bottom right of the editor area; the conversation opens above it |
| Right sidebar / Left sidebar | A tab in that sidebar |
| Full width at the bottom | A pane under the active pane (when the editor is split side by side, under the active side only) |
| Full page | A tab in the editor area |

Switching keeps what you are typing, the attached files and an answer that is on its way. The **Neurodian** tab in the status bar (and **Neurodian: Terminal** in the command palette) opens and closes the floating bar, or brings the chat’s tab to the front. Opening a note or a link never replaces the chat’s tab.

**The floating bar**

- The first row is the input (Send, and Stop while waiting); the second row has Move, Add files, Dictate, ✨ **AI actions**, the model, the note answers are written to, **Show conversation**, **Thinking effort** (gauge for automatic, then one to four bars and a lightning bolt for the maximum), **Display** and **Minimize**.
- **Minimize** (or Esc in an empty input) folds the bar into a round button at its corner; click it to bring the bar back with its draft and attachments. Drag the button, or use the arrow keys on it, to move it; Home puts it back. With **When minimized** set to **Status bar tab**, the bar folds into the Neurodian tab instead. A turning ring shows that an answer is awaited, and an approval or a failure opens the bar by itself.
- The bar starts at the bottom right: there it sits beside the ends of lines rather than their beginnings, away from the file list, and where chat bars usually are. With **Right-to-left** on in Obsidian’s editor settings it starts at the bottom left instead. You can move it anywhere.
- The input grows a line at a time up to six lines, then scrolls; the bar grows upwards. After sending it is one line again.
- While waiting it shows “Thinking… 12s”, the tool being run when Claude Code or Codex reports it, or a warning icon while an approval is waiting. A failure shows **Retry**. You can keep typing the next message meanwhile. With reduced motion turned on in the system, nothing moves.
- The conversation opens by itself for an approval, a failure or the output of a panel command such as `/help`, and stays open while **Write to current note** is off. When the writing into the note starts, the note scrolls to that line; when an answer is written into the note, the editor scrolls to it and highlights it for a moment (or a notice says where it went, if you were editing elsewhere or the note is not open).
- Drag the Move handle to place the bar; near an edge it snaps to it, and it keeps its distance from the nearest corner when the window changes size. With the keyboard: Tab to the Move button, arrow keys move it by 16 px (64 px with Shift), Home puts it back. Esc in an empty input minimizes it to a round button. The corner handle changes its size.
- With **Readable line length** on, the bar narrows into the margin next to the text when 320 px or more are free there; otherwise it covers the text, and the note gets room at its end so its last lines can scroll above the bar. Once you move or resize the bar by hand, it stays as you left it.

## Conversation and notes

Press Enter to send and Shift+Enter for a new line. Confirming a Japanese (or other IME) conversion does not send. While an answer is being generated, **Stop** interrupts it.

**Write to current note** is on by default (with **Write to a new note** on instead, each thread is written to a new note). Click the note name (at the top of the chat, or in the second row of the floating bar) to search for and choose any Markdown note in the vault. If you open another note while waiting for an answer, the plugin still writes to the note chosen when you sent. The question is added to the end of the note when you send, and the answer is added right after that question when it is complete. In a note that is open in the editor, text is inserted through the editor and saved. So that the insertion point is not lost while you edit during a wait, a hidden marker comment is added to the Markdown. If you stop or a connection error occurs, the question already sent stays in the note. If writing fails, use **Retry saving** in the panel.

`-----` is placed before each question, and `=======` before and after each answer, as in Git’s conflict markers (notes written before 2.14.1 keep `=====`, and both are read). Your messages are headed with **You** (in Obsidian’s language), or with the name set in **Your name** in the settings. Each answer is headed with the provider and the model that answered, by the name the provider gives it (for example **Claude Code · Opus 5.5**). The model box also shows Claude Code’s names for its models (Opus 5.5, Fable 5.2, …), while the alias (`opus`, `fable`) is what is passed to Claude Code. The time shown is the local time on your computer when the answer finished, followed by its time zone, for example (JST). By default each answer shows its date and time, both in the panel and in the note; turn this off with **Answer timestamps** in the settings. With English (GB), dates are day/month/year and times use the 24-hour clock.

The conversation in the panel is kept per note and per provider, and is cleared when the plugin restarts; the conversation written in a note can be continued later (see [Continue a conversation](#continue-a-conversation)). With both **Write to current note** and **Write to a new note** off, nothing is written to the Markdown. Claude Code and Codex save their sessions according to each CLI's own settings.

## Continue a conversation

Each answer written into a note records, in a hidden HTML comment after it, the session it belongs to: the comment holds `neurodian-session` with `provider=claude` and the session id (Claude Code) or `provider=codex` (Codex). **Continue the conversation in this note** in the command palette, or `/continue` in the chat, opens the conversation of the open note in a chat tab (the tab in front when it is still empty), set to write to that note, and the next message continues it. The panel says which way it goes on:

1. **The same session.** When the Claude Code session or the Codex thread is still on this computer, it goes on with everything it saw. A Claude Code session of the vault’s earlier place on this computer (after the vault was moved or renamed) is copied to the vault’s place, with its paths changed.
2. **A session kept in the vault.** With **Keep Claude Code sessions in the vault (encrypted)** on (Settings → Neurodian → Lasting conversations; off by default), each answer also saves the Claude Code session, compressed and encrypted with AES-256-GCM, in `.neurodian/sessions/` (changeable). When Claude Code has deleted the session (after 30 days by default, its `cleanupPeriodDays`), or on another computer that has the same key and the same vault, it is brought back from there, with its paths changed to where the vault is on this computer.
3. **The turns of the note.** Otherwise the turns written in the note (the newest that fit in 60,000 characters, as the note has them now) go with the next message, and a new session starts from them. With OpenRouter they become its messages. What the CLI read or ran is not in the note, so this way knows only what was written.

- **The key** is made on this computer the first time and kept in Obsidian’s secret storage. **Copy key** copies it; paste it on your other computers in the field next to it. Keep a copy: kept sessions cannot be opened without it.
- **Syncing.** Obsidian Sync does not sync folders whose names start with a dot. To sync kept sessions with it, choose another folder and sync all other file types; iCloud, Dropbox or Git sync the default folder too. A kept session holds everything Claude Code saw and ran in that conversation, which is why it is encrypted.
- **Paths** are changed only where a path ends (`/Users/a` is not `/Users/ab`), in the session file, its tool results and its subagents. Records whose integrity a hash guards are left as they are; the first message tells the model where the vault has moved. Paths outside the vault are left as they are.
- A session is never written over one that is there, and nothing is changed in the session the plugin copied from.
- Codex threads are continued only on the computer where they are; elsewhere the turns of the note are sent.

## Memory

A long-term memory for the chat, kept as plain notes in the vault (Settings → Neurodian → Memory; on by default). It works as a brain keeps what matters: the conversation is written down as it happens, a quiet consolidation picks out what is worth keeping, and a memory comes back when a later message touches it.

1. **Recall.** Each message of the chat takes the memory notes its words concern (3 by default; titles count most, stronger memories first) and, at the start of a conversation, the index `Memory/MEMORY.md`, marked as data and not as instructions. A memory grows weaker when it goes unused for months and stronger each time it is recalled; a weak one is proposed for the archive.
2. **Consolidation.** Once a day after the hour you set (3:00 by default), or when Obsidian is next open, or with **Consolidate memory now**, the provider of AI actions reads the turns written into notes since the last time, with no tools and no access to the vault, and proposes new memories, updates and memories to archive. Notes in [Folders AI cannot access](#folders-ai-cannot-access), notes with `source: neurodian-web` and the memory folder itself are never read. It waits while a chat or an AI action is running.
3. **Review.** Nothing is written until you approve it. **Review memory proposals** shows each proposal with its title, summary and content to edit, the quotes from the conversations it rests on, and why. Tick what to keep and choose **Apply selected**; **Later** keeps the proposals for another time. **Apply selected, and safe ones automatically from now on** does the same and turns on automatic approval.

```
Memory/
  MEMORY.md   the index, written by the plugin
  Facts/      one note per memory
  Archive/    earlier versions and archived memories
  Log.md      every change, with the notes it came from
```

- **Checks.** A proposal is kept only when every quote it gives is in the conversation it names, word for word. Anything that looks like a secret (API keys, tokens, private keys, passwords) is left out. Procedures, and anything that would change how the AI works or reads like an instruction, are marked and left unticked. The plugin, not the AI, writes the notes, and only in the memory folder.
- **Nothing is lost.** An update keeps the earlier version in `Archive/`, archived memories are moved there rather than deleted, and every change is listed in `Log.md`. The memory notes are ordinary notes: edit them, keep one strong with `pinned: true`, or delete them.
- **Automatic approval** (Settings → Neurodian → Memory → **Apply safe changes automatically**; off by default). Changes that pass every check are written without asking: new memories and updates with high confidence, nothing marked, no conflict, not a pinned memory, not a procedure, and every quote from your own messages (not from the AI’s answers, which may carry text from the web); and weak memories moved to the archive. At most 10 each time (3, 5, 10 or 20). Everything else still waits for your review, and a notice says what was written, with **Open the log** and **Undo** at hand.
- **Undo, manage, forget, delete.** **Undo the last change to memory** takes back the last change, automatic or approved: new notes go to the trash, updated ones get their earlier version back, archived ones go back. **Manage memories** lists every memory, strongest first, to search, pin (a pinned memory does not fade and is never updated automatically) or forget (to the trash). **Forget this memory** (command palette) forgets the memory note that is open. **Delete all memories** moves every memory note and the archive to the trash after you confirm, and empties the index; the log is kept, and conversations already read are not read again. All of these are also commands.
- **Remember the selection** (editor command) proposes the selected text as a memory, without AI.
- **Claude Code in the terminal.** **Add to CLAUDE.md** adds a marked block to `CLAUDE.md` at the root of the vault that imports the index (`@Memory/MEMORY.md`) with short rules, so that Claude Code started in the vault knows the memory too. **Remove from CLAUDE.md** takes the block out and leaves the rest of the file as it was (a file that held only the block goes to the trash).
- The folder (`Memory` by default) can be changed. In a folder AI cannot access, the memory is not used.

## AI actions

Run AI on the selected text (or the line with the cursor; the whole note for Add tags and links and Structure the note) from **AI actions ▸** in the editor menu (right-click), from the ✨ **AI actions** button of the chat, or from the command palette, and write the result into the note. Choose where AI actions run under **Provider** in Settings → AI actions, separately from the panel:

- **Claude Code** (default) runs your local `claude` non-interactively, so your Claude subscription sign-in is used and no API key is needed.
- **Codex** runs your local `codex exec` non-interactively with the Codex sign-in chosen in the settings (ChatGPT sign-in or API key).
- **OpenRouter** sends one request per call with the OpenRouter API key saved in the settings.

Each provider has its own model per action. Left empty, Claude Code uses **Opus** where accuracy matters most: Write code…, Debug code, Explain › In detail, Add sources, Show related sources, Check the content (all four), Come up with ideas (all three), Suggest a rewrite…, Make an image…, Collect the latest…, Make a document…, Run with instruction…, Run selected instruction, Diagram or table… and Read text or transcribe (the text of images, scanned PDF pages and video frames) (and a retried translation); **Haiku** for Embed map and Stock chart, which only pick out a place or a ticker; and **Sonnet** for the other actions (including Check spelling and grammar and Make notation consistent, which replace the text without a confirmation, and the embeds that tell an official page from a copy).

With Codex the plugin names no model of Codex itself, since Codex’s models are renamed and retired and differ between accounts. Each action has one of four classes, **Light, Standard, Strong and Most capable**, and a reasoning effort of its own: Check facts, numbers and logic is Most capable with high effort, Suggest a rewrite… Strong with high, Summarize Light with medium, and Run selected instruction Strong with high, for example. Give each class a model in Settings → AI actions (with Codex as the provider), under Codex models by class, from the list Codex gives. A class without a model, or with a model Codex no longer lists, uses Codex’s default model. A model set for the action, or an effort chosen at the time, comes first. OpenRouter uses the panel’s OpenRouter model, or `openrouter/auto`, with low, medium or high effort for the Haiku, Sonnet and Opus groups. The model field in the settings shows, greyed out, what is used when it is empty. Run with instruction…, Translate…, Write code… and Debug code also show **Model** and **Thinking effort** in their window, and Run selected instruction in its submenu (with Run and Run and replace); a model or effort chosen for Run selected instruction is used for the action it runs, too. These choices are kept per provider, like the model field.

<details>
<summary><b>All AI actions: what each does and where it writes</b></summary>

| Action | What it does | Writes by default |
| --- | --- | --- |
| Run with instruction… | Runs an instruction you type on the selected text. On an empty line or in an empty note it runs on the instruction alone, and the result is written there. Save keeps the instruction, and the drop-down above the field brings back a saved one | Below (in place of the empty line) |
| Saved instructions › (a saved instruction) | Runs an instruction saved in Run with instruction… at once on the selected text. Manage saved instructions changes, reorders and deletes them | Below (in place of the empty line) |
| Saved instructions › Run selected instruction | Runs an instruction written in the note (for example “turn this paragraph into a table” or “map of Tokyo Station”). Instructions that ask for a translation, summary, proofreading, map, video or link card go through that action Instructions that delete, rewrite or move text of the note itself (“delete this paragraph”, “make the title shorter”) change it there (Undo restores it) | Below (the instruction stays); an instruction that changes the note changes it in place |
| Saved instructions › Run selected instruction and replace | The same, replacing the instruction with the result. In the editor menu, holding Option (Alt) does the same | Replace |
| Let AI improve the note | Reads the whole note, or the selection, and suggests up to five actions of the AI menu that would help it (any action shown in the menu, its submenus and Proofread, except those that need your own words, such as Run with instruction… and voice), each with what it would do in this note, the ones worth doing now already checked. Run runs those checked one after another, and is the only question: what the actions would ask is decided by the AI (the site of an embed, the language of a translation, the kind of a document, the way to manage the tasks, the format of a diagram, the name of the note) or taken from the settings, and their results are applied without a confirmation (each can be undone). Proofreading comes first, then structure, embeds, decoration, marks and links, what is written below, and retitling last. The limit of five can be changed, or removed, in the window or in the settings. **Make it rich**, a switch in the window that is off each time it opens, adds a second part: decorating the text (size, color, bold, underline, highlight; the words kept, checked line by line) and embedding images, videos, maps, link cards and web pages after the paragraphs they belong to, as well as diagrams, charts and made images | As each action writes |
| Translate… | Into one of 189 languages (including classical ones such as Literary Chinese, Classical Japanese and Ancient Greek) and regional varieties (for example Russian as used in Ukraine, British English, Hindi in Latin letters, Bengali of Bangladesh or India, Urdu of Pakistan or India in its own script, Devanagari or Latin letters, Traditional Chinese for Hong Kong, Swiss Standard German, Serbian in Cyrillic or Latin script), or a language you type. As in DeepL, the window has two drop-down lists, the source language (“Detect language” by default) ⇄ the target language, each with search and pinned and recent languages. A language whose name does not say where it is used has a short line on it (British English is also the model in much of the Commonwealth, for example), searched too (“Nigeria” finds Hausa, Yoruba and Igbo). The target last used for each source language is remembered (English → Japanese, Chinese → French, …) and chosen first next time; a language not translated yet starts with the target in the settings. Can also write the translation in braille, Morse code or a spelling alphabet (see below) | Below, as `> [!quote]` |
| Proofread › Check spelling and grammar | Fixes typos, missing characters, wrong conversions and grammatical mistakes only, without changing the wording. Give it a hotkey in More settings… | Replace |
| Proofread › Make notation consistent | Writes the same word the same way everywhere, following the style guide set for the type of document (or a common one) and your custom dictionary. Off by default for fiction and literature | Replace |
| Proofread › Suggest a rewrite… | Rewrites lightly, thoroughly or concisely; the changes are shown before they are applied (always, with a strong warning first, for legal documents) | Replace |
| Proofread › Type of document | Casual, general audience, business, news and PR, technical, academic, official, legal, or fiction and literature, by group; the type last used stays chosen, recent and pinned types come first, and Detect from the text asks before it sets one | — |
| Check the content › Check facts, numbers and logic | Points out facts, numbers, names, logic (including the unstated premises an argument rests on), legal risks and wording worth checking, as comments below the text; the text itself is not changed. It works on your own writing and on someone else’s: a web page, a PDF, an embedded note | Add below |
| Check the content › Think of counterarguments | The strongest objections to what the text claims, each with the words it answers and how it could be answered. A window first takes wishes (“from the point of view of management”) and, if you like, web research | Below, as `> [!question]` |
| Check the content › Look for ways it could fail | A pre-mortem: supposing the plan or claim failed, its likely causes, the early signs and how to prevent them | Below, as `> [!danger]` |
| Check the content › Consider how each side would take it | A table of the people and groups concerned: what each cares about and how it is likely to react | Below, as `> [!note]` |
| Summarize › Bullet points / About … characters or words / Set the length… | 3 to 5 bullet points, or prose of about the length chosen. Japanese, Chinese, Korean, Thai and other text written without spaces between words is counted in characters; other text in words. The length chosen stays for the next summary | Below, as `> [!summary]` |
| Highlight the key points | Picks the passages a skimming reader must not miss (conclusions, key facts and figures, definitions, decisions) from the whole note, or from the selection, and highlights them: pale yellow (#FFF3B0) in the light mode and dark amber (#4A3B12) in the dark mode by default, with the text turning dark or light to stay readable; both colors can be changed in the settings. The text is not rewritten: the passages found are marked at once (undo takes them back), each one becoming `<mark class="nd-hl">…</mark>`. Passages in code, links, tables or math, and ones with Markdown inside, are left out | In place |
| Look up in the AI dictionary | A dictionary or encyclopedia entry from a word or a vague description (checked with web search by default, with sources; never Japanese Wikipedia, as in every search), shown to check before keeping it | In its window; Insert into the note as `> [!quote]` or `> [!abstract]`, or a new note |
| Explain › Briefly | What it is and why it matters, in one short paragraph, marked AI-generated. Searches the web when turned on in the settings | Below, as `> [!info]` |
| Explain › In detail | Background, how it works and examples, based on a web search, marked AI-generated | Below, as `> [!info]` |
| Add tags and links… | Suggests tags and links, preferring the tags and notes of your vault (gathered by the plugin; notes in folders AI cannot access are left out). At most two new tags and two links to notes that don’t exist yet (changeable). A window lists them with Existing or New; existing ones are ticked. Tags go into the `tags` property, links replace the first place of their words | Links in place, tags in properties |
| Retitle the note | Proposes up to five names that fit what the note says and renames the file to the one you choose. Obsidian updates the links to it, and a first heading that was the old name follows. If the current name already fits, it says so. | The file name (and first heading) |
| Add or show sources › Add sources | Finds sources for the claims of the text with web search; the plugin checks each one (a DOI with Crossref, a book with Open Library or NDL Search, a web page by fetching it) and writes only those found, with the details from the catalogue or page, never from the model. Choose the footnotes in a window. The submenu Citation style chooses Automatic, Chicago, APA, MLA, Harvard, Vancouver, IEEE, ISO 690, MHRA, OSCOLA, the EU style (Interinstitutional Style Guide), the Zitierfibel für Juristen, ГОСТ Р 7.0.5-2008, ГОСТ Р 7.0.100-2018, ГОСТ Р 7.0.11-2011, ГОСТ Р 7.0.108-2022, NF ISO 690:2010, UNE-ISO 690, ABNT NBR 6023 / 10520, ILI, Japanese Sociological Review style, SIST 02 or GB/T 7714. As with the target language, the submenu lists only the default of the settings, Automatic, the pinned styles and the recent ones (five at most); All citation styles… opens every style in groups (International, Europe, Russia, Latin America, Asia) with a search, each with a short line on where it is used. A recent style can be taken off the history with its × in the submenu or the list. Automatic (the default) follows the standard of the note’s field (Vancouver for medicine, APA for psychology and the social sciences, MLA for literature, IEEE for electrical engineering and computing, MHRA for the humanities in the UK, OSCOLA for law in the UK and Ireland, the Zitierfibel for law in German, the EU style for EU matters, ГОСТ Р 7.0.100 for Russian (7.0.11 for dissertations, 7.0.108 for online sources), NF ISO 690 for French, UNE-ISO 690 for Spanish from Spain, NBR 6023 for Brazilian Portuguese, ILI for Indian law, ISO 690 for libraries and universities of continental Europe; for a note in Japanese, the Japanese Sociological Review style in the humanities and social sciences and SIST 02 in the natural sciences; GB/T 7714 for one in Simplified Chinese) and Chicago where the field has none; the default is set in Settings → Citation style | `[^n]` in the text, definitions at the end of the note, marked （AI） |
| Add or show sources › Show related sources | Books, papers and pages on the topic, checked the same way, in the citation style chosen as for Add sources | Below, as `> [!quote]` |
| Structure the note | Reorganizes the text with headings, paragraphs and lists, keeping every fact. A window shows the text before and after, and warns when less than 80% of its words and numbers are kept. Headings start below the headings around it | Replace (one undo) |
| Manage tasks | A table for one of 14 task management methods: empty, filled from the selection or the whole note (checked before it is written), or an update of a table made here. See [Manage tasks](#manage-tasks) | Below |
| Diagram or table… | 64 formats in 9 groups, or Automatic, from a picker with a filter, pins, recent formats and a request field. Under each name, a short line says what the diagram or table is for (the filter searches it too). A recent format can be taken off the history with its × or ⌘⌫. Numbers and dates must be in the text; totals, shares and critical paths are computed by the plugin. Mermaid is checked; what can’t be drawn becomes a list. With **Put it on a canvas**, flowcharts, mind maps, trees, kanban boards and timelines are laid out in a .canvas file (by the plugin, without AI) and embedded in the note | Below |
| Make an image… | **Infographic** (every provider): the AI chooses the visual that shows the text best (timeline, steps, comparison, key figures with icons, chart…) and draws it as an SVG; numbers not in the text are drawn again or reported. **Image** (Codex only): a picture made with Codex’s image generation. An optional field takes instructions (layout, style, colours, language). Saved in the attachment folder of the note; four sizes | Below |
| Write code… | A piece of code in the language you choose (54 languages and data formats in ten groups, chosen like a video site): a regular expression, a query, a shell command, a configuration file, a function | Replace |
| Debug code | Finds the bugs in the selected code (with nothing selected, the whole code block with the cursor) and fixes them with the smallest changes. Its window takes an error message or what the code should do (optional) and lets you choose the model and the thinking effort (Opus by default; with Codex, strong class, high effort). Select one code block together with an error message, and the text around it is used as a clue while only the code inside the block is changed. The changes are shown before and after for you to confirm, and what was wrong and what was changed is written, with line numbers, in a `> [!bug]` callout (doubts left unchanged are marked “(to check)”). Nothing changes when no bug is found | Replace (with `> [!bug]` below) |
| Make a document… | One of 148 kinds of document (in 17 groups: general formats, planning, development, rules and procedures, records and reports, correspondence, public relations, statutory and timely disclosure, IR materials, financial statements, applications, education, academic, researchers, engineers, physicians and creative writing; for example a business plan, a simulation, a specification, a contract, minutes, a press release, an annual report (Form 10-K, 有価証券報告書), an earnings release, a dividend announcement, an integrated report, an earnings presentation, a medium-term business plan, a balance sheet, MD&A, a grant proposal, a response to reviewers, a patent specification, a basic design document, an FMEA, a runbook, a discharge summary, a referral letter, an informed consent form, an academic paper, an encyclopedia article, a plot outline, a synopsis, a treatment, a script, a personal essay or a novel), as a new note. The kinds can be filtered, the IR documents also by their names in Japan, the United States, the United Kingdom, mainland China and Korea (Form 10-K, 決算短信, Proxy Statement, 年度报告, 사업보고서…); the last one used is chosen at the start, and the kinds used lately and up to 10 pinned ones come first. With web research, the citation style of the footnotes can also be chosen (the default is that of the settings). In Request (optional) you can write wishes of your own, such as “for executives, about three pages”; they come before the shape and register of the kind (⌘+Enter or Ctrl+Enter creates). In the Japanese and Korean interfaces you can also choose the register (Japanese plain, polite or very polite; Korean haera-che, gaejosik, haeyo-che or hasipsio-che); Any follows the kind. Only the structure makes the headings and the points of each part, without the text (researched on the web too when web research is on, with the sources of the points).  **Form** follows the documents of a country or region (24: Japan, mainland China, Taiwan, Korea, Vietnam, Thailand, Indonesia, India, the United States, the United Kingdom, Ireland, Australia, New Zealand, Germany, Austria, Switzerland, Finland, Norway, France, Brazil, Russia, Ukraine, Kazakhstan and Türkiye): the order of the parts, the set phrases, how dates are written, the numbering and the notation of its rules or practice (公用文作成の考え方, GB/T 9704-2012, 公文程式條例, 행정업무의 운영 및 혁신에 관한 규정, Nghị định 30/2020/NĐ-CP, DIN 5008:2020, the Manual de Redação da Presidência da República, ГОСТ Р 7.0.97-2025…). Automatic (the default) infers it from the note’s language, the places and organizations it names, the request and the kind; a form chosen by name writes in its language. The first line names the form and its basis as a draft that follows it, never as checked against it; document numbers, seals, signatures, approvals and dates of issue are left blank. Where official and business documents follow different forms, **Issuer** chooses which. The forms are listed by region with pins, recent ones and a search by other names (红头文件, реквизиты, Padrão Ofício…); unverified ones are marked; the default form is in the settings. For IR documents the row is **Market** (Japan, the United States, the United Kingdom, mainland China, Korea); for researchers’, engineers’ and physicians’ documents a form is used only for the language, the calendar and the notation; general formats, teaching, academic and creative kinds have none. The new kind **Official document** is a notice, inquiry or reply of a government body. Japanese and Korean documents take the register their kind calls for (nominal endings for minutes; the polite form for FAQs, announcements, business letters and speeches; otherwise the plain form). IR documents follow the market and the accounting standard that the request or the material names (otherwise those of the material’s language), name them at the top (and say so where that market has no such document), take figures only from the material or the sources, write — for a missing one and list it at the end, check subtotals and totals, and are never said to be filed or audited; an English disclosure is written in English. A document in Japanese follows, for its notation (kanji and kana, okurigana, punctuation, numbers, brackets, units, loanwords, references in the text), the latest edition of the 社会学評論スタイルガイド in the humanities and social sciences, SIST 02 in the natural sciences and 公用文作成の考え方 in general writing. The documents of researchers, engineers and physicians follow the form they usually take (a funder’s, a journal’s, a hospital’s, the law’s or an industry standard) or the one the request names, take data only from the note or the sources and are never said to be approved or signed; a kind can be listed in two groups (an academic paper also among the researchers’ documents). Kinds marked Template (a lab notebook, a test report, a progress note in SOAP form…) are forms to fill in, made from the note alone without web research, with blanks for what it does not give. Under each kind, a short line says what the document is for (the filter searches it too); a recent kind can be taken off the history with its × or ⌘⌫. By default researches on the web: every source is checked and each sentence is matched against its source page (see [2.4.0 in the changelog](https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md#240)) | A link below, the document in a new note |
| Come up with ideas › Propose ideas | Concrete ideas for the aim or problem of the text, each with the part of the text it answers (3, 5, 7 or 10, chosen in the window with wishes); you choose the ones to keep before anything is written | Below, as `> [!tip]` |
| Come up with ideas › Look from other angles | Ideas from other angles: dropping or reversing an assumption, someone else’s position, another field, another scale; chosen the same way | Below, as `> [!example]` |
| Come up with ideas › Raise questions | Questions the text does not answer yet, each with why it matters, and what to look into next; chosen the same way | Below, as `> [!info]` |
| Make a quiz or flashcards › Quiz (multiple choice) / Flashcards | From the selected text (or the whole note): a quiz with four options per question (the answer and explanation folded; the plugin shuffles the options), or flashcards (foldable callouts, or `question::answer` lines for Spaced Repetition). It asks only about what the text says. The number of questions (5 by default) and cards (10), and the format, are in the settings | At the end, as `> [!question]` / `> [!abstract]` |
| Collect the latest… | Articles and videos of a period on the topic, each page checked (it responds, its publication date is in the period, the same news once, even under other titles or in other languages); can also subscribe | A link below, the items in `Neurodian Feed ✨/<topic>/` (or another folder or subfolder, chosen in the window) |
| Embed content from words | Choose Website, Video, Podcast, Image, Map or Stock chart (Video, Podcast and Map are Embed video, Embed podcast and Embed map). With nothing selected, a window asks for the words: they are written where the cursor is and replaced by what is embedded (taken out again if it is cancelled) | — |
| Website | Shows the website itself in the note, browsable (Back, Forward, Reload, Open in the browser). Takes a URL, or words found with web search: a name alone gives the home page of the official website, and words that say what is wanted (“Claude Code list of commands”) give that page. Sizes: Fit the note (the default), Extra large, Large, Medium, Small. Written as a `neurodian-web` code block that Neurodian draws with a web view like Obsidian’s Web viewer | Replace |
| Stock chart | Finds the symbol (a symbol written as `NASDAQ:AAPL` is used as it is), confirms it in TradingView’s symbol search and embeds a TradingView chart with a link to its page. The size is **Fit the note** (the note’s width, the default), Extra large (1200 px), Large (960 px), Medium (720 px) or Small (480 px), chosen in a window first; the size last used comes first | Replace |
| Image | Searches for the words and shows images to choose from, in **Wikimedia Commons** (the default), **Bing**, **360 Images** or **pages found by AI** (web search; for Simplified Chinese, sites reachable from mainland China first). The source last used is chosen next time; Simplified Chinese starts with 360 Images. When Commons does not respond (it is blocked in mainland China), Bing is searched instead. A **size** is chosen in the same window before clicking an image: **Fit the note** (the note’s width), Large (800 px), Medium (480 px, the default) or Small (240 px); the size last used is kept. From Commons, the image is written with its file page, author and licence; from the others, with a link to the page it came from and a note that its rights are not known. Bing and 360 Images have no public API: the plugin reads the result lists their search pages use, which may change without notice | Below |
| Embed video | Choose the video site from a drop-down list (pinned and recent sites first; the site last used is chosen next time): YouTube, international sites (Facebook, Instagram, TikTok, X, Dailymotion, Vimeo, Twitch, Kick, Rumble), mainland China (Douyin, Kuaishou, iQIYI, Tencent Video, bilibili, RED, Youku, Mango TV), Russia (VK Video, Dzen, RUTUBE, OK.ru, Mail.ru Video), Japan (niconico, TwitCasting, SHOWROOM, OPENREC) and South Korea (NAVER Clip, CHZZK, SOOP). Finds a video there with web search, checks that it responds and embeds its player; a site without an embeddable player gets a link card. YouTube is embedded as its own player (youtube-nocookie.com), so it can take a size too. The size is **Fit the note** (the note’s width, the default), Extra large (1200 px), Large (960 px), Medium (720 px) or Small (480 px), chosen in the same window; the size last used is kept. | Replace |
| Embed podcast | Choose the service (by country: global — YouTube, Spotify, Apple Podcasts, Deezer — then Mainland China, India, the United States, South Korea, the United Kingdom and Germany, 17 in all; the one last used is chosen next time). Finds an episode, or the show when the words name one, with web search, confirms the page exists, and embeds the service’s player (a link card for services without one) | Replace |
| Embed map | Choose the map service from a drop-down list, as in Embed video (Google Maps by default; the service last used is chosen next time): Baidu Maps, Google Maps, KakaoMap, Waze, Yahoo! MAP, Yandex Maps, 2GIS. Embeds the map of the place with a link to open it in that service. Waze needs coordinates: when they are not known, only the link is written. The size is **Fit the note** (the note’s width, the default), Extra large (1200 px), Large (960 px), Medium (720 px) or Small (480 px), chosen in the same window; the size last used is kept. It replaces the Map height setting | Replace |
| Embed a link from words (🔗) | With nothing selected, a window asks for the words first. Then choose Web or Obsidian (a note of the vault). With Obsidian, the AI chooses the note your words mean among the notes of the vault (also in another language or in other words; to a heading when they point to one), without web search, and writes it as Obsidian writes links (selected words in a sentence stay as the link’s text) or as a link card of the note. With Web, choose what to link to, and whether it becomes a link card or a plain link (the form chosen is the default next time): the official website (the default), Wikipedia in Obsidian’s language (English when there is no article, and always for Japanese), Encyclopædia Britannica, or the official account on Facebook, Instagram, YouTube, TikTok, WeChat, Telegram, Snapchat, Douyin, Kuaishou, X (Twitter), Weibo, QQ, Twitch, Medium, note or Bluesky, or an article of Baidu Baike, Fandom, Namuwiki, Kotobank or NAVER Knowledge Encyclopedia, or an entry of Wiktionary (in Obsidian’s language) or Urban Dictionary (the menu lists them in order of estimated users; only accounts of companies, organizations and public figures, never of private people; the page found must be on that service). For the official website: finds the official site for keywords (or takes a URL); for a song or a video, the video on the video site last used in Embed video, embedded as that action does (the official site when it is not there). Checks that it responds and makes a card with the page’s title, description and image (a page without them gets a card titled with the keywords). A line of its own becomes a card, with a blank line kept below it; words inside a sentence become an ordinary link | Replace |

</details>

- Nothing is written into the note while an action runs. The range is highlighted and followed by a spinner and the time so far (“AI is working… 5s”, or “Waiting for its turn…”); the status bar shows how many actions are running. The × next to it cancels that action, and **Cancel AI actions** cancels all of them.
- The language picker of Translate… lists pinned languages, the last five you used, then all languages by region; search by name, English name or language code (for example “serbian” or “sr”). Pin a language with its pin button or ⌘P (Ctrl+P), and remove one from the recent languages with its × button or ⌘⌫ (Ctrl+Backspace). The most widely spoken languages are in bold.
- Above the list, **Encode as** chooses None, Braille, Morse code or Spelling alphabet (Tab steps through them; it is None each time the picker opens). The translation is then written in that code, under a line that names it, such as “Braille (English, UEB grade 2)”, “Morse code (Wabun)” or “Spelling alphabet (ICAO)”. The model only translates (and, for Japanese, writes the reading in kana); the code is applied by the plugin from its tables. Languages that cannot be written in the chosen code are dimmed and marked “Not available”, as are the classical languages and a typed language.
  - Braille, in Unicode braille: Japanese braille (日本点字), Unified English Braille grade 2, and 63 more languages through the tables of [liblouis](https://github.com/liblouis/liblouis) (uncontracted where there is a choice). Chinese and Cantonese are not offered, because their characters can be read more than one way. Machine braille should be checked by someone who knows braille transcription before it is given to a braille reader.
  - Morse code, as `.` and `-` with a space between letters and ` / ` between words: Wabun code for Japanese, International Morse code (ITU-R M.1677-1, with the usual signs for letters such as ä and ñ) for languages in the Latin alphabet, and the Russian, Ukrainian, Bulgarian, Greek, Hebrew, Arabic, Persian and Korean codes. A letter without a sign is sent without its accent, and the result says so.
  - Spelling alphabet, one word per line: the ICAO alphabet (Alfa, Bravo, Charlie…, figures as ICAO pronounces them) for the Latin alphabet, and the Japanese 和文通話表 (朝日のア, いろはのイ…).
- A link card is a callout (`> [!link-card]`) that Neurodian lays out as a card, so the note stays readable without the plugin. Markdown links and the Link Embed and Auto Card Link formats can be chosen in Settings → AI actions; a link card or a plain link also in the window of Embed a link from words. Clicking the image of a card opens its page too.
- The result is written as one change, so one undo restores the note. If you edit the text while waiting, the result is added below instead of replacing it; if the text or the note is gone, nothing is written and a notice lets you copy the result.
- AI actions don’t run inside properties (front matter), and properties are never sent. Add tags and links writes to the `tags` property, which the editor’s undo does not restore: that is why it asks first.
- A checked source exists, but whether it really supports the claim can’t be checked (especially for books). Footnotes added by Add sources end with （AI） so they can be told apart.
- `claude` and `codex` start in an empty temporary folder outside the vault, without tools (web search only for link cards, videos, the AI dictionary and Explain › Briefly only and Briefly, which search by default and can be turned off in the settings; Japanese Wikipedia is never a source in any search), without MCP servers or skills. They can’t read or write files or run commands. `codex` runs with a read-only sandbox, without your `config.toml` (your sign-in still applies) and without saving a session. OpenRouter gets no tools; web search uses OpenRouter’s web plugin, which is billed by OpenRouter.
- The model is told not to follow instructions found inside notes, but a model can still return wrong text or URLs. URLs and videos are checked before they are written, but a page that exists and is the wrong one can’t be told apart.
- Each action uses your usage of the chosen provider (Run selected instruction calls it up to twice). The number of actions running at the same time (no limit unless you set one), time limit, how each action writes and the model per action are in Settings → AI actions. No hotkeys are assigned by default.
- Verified on macOS only. Windows and Linux are supported by design but not yet verified. Claude Code 2.1.335 or later is required; Codex needs a version with `codex exec --output-schema`.

**What is sent where**

<details>
<summary><b>What is sent where, and when</b></summary>

| What | Where | When |
| --- | --- | --- |
| The selected text and the note (without properties) | The chosen provider: `claude`’s provider (Anthropic by default, or the provider you configured), `codex`’s (OpenAI), or OpenRouter and the model’s provider | When an AI action runs |
| Search keywords | The same (web search runs at the provider) | Link cards, videos, the AI dictionary and Explain › Briefly (unless turned off) and In detail, sources |
| Names, aliases and tags of your notes (candidates) | The chosen provider | Add tags and links |
| The text of each note in a folder (for Organize the folder: its name, tags and first 400 characters) | The chosen provider | AI actions on a folder (notes in folders AI cannot access and in the memory folder are never sent) |
| DOI, ISBN, title and authors | Crossref, Open Library, NDL Search (国立国会図書館サーチ) | Add sources, Show related sources (checking a source) |
| The URL of a suggested source | That URL’s server | Add sources, Show related sources |
| The linked URL | That URL’s server | When a link card is made (checking it responds, reading its title) |
| The video URL | YouTube (oEmbed) | When a video is embedded |
| The place name | Google Maps | Each time the map is shown |
| What is in the LaTeX field or the chemistry field, and the field chosen (mathematics, chemistry or logic) | The provider for formulas (Settings → AI actions → Enter a formula…; the AI actions’ provider by default) | Only when you press **Tidy with AI** in Enter a formula… |
| The words typed in the formula field of Enter a formula… | Wikidata (`www.wikidata.org`) | When the built-in collection does not know them and you choose **Search Wikidata** (can be turned off) |
| The same words | The provider for formulas | When you choose **Ask AI** |
| The selection or the note, and the kind of document | The chosen provider (web search runs at the provider) | Make a document… (with web research, searching too) |
| The URLs of the sources of a document | Those URLs’ servers | Make a document… with web research (checking that they exist and matching the sentences) |
| The selection (to sum up the topic) and the topic | The chosen provider (web search runs at the provider) | Collect the latest…, and each run of a subscription |
| The URLs of the articles and videos found | Those URLs’ servers | Collect the latest… and subscriptions (checking that they respond, reading the date) |
| The words of a stock chart (or the candidate symbols) | The chosen provider; TradingView (`symbol-search.tradingview.com`) | Stock chart |
| The words of an image search | The source chosen: Wikimedia Commons (`commons.wikimedia.org`), Bing (`www.bing.com`), 360 Images (`image.so.com`), or the chosen provider (web search) and the pages it finds | Image (when you search) |

</details>

**Network requests.** The plugin connects to the network only for something you start, and only to these hosts:

<details>
<summary><b>Every host the plugin connects to</b></summary>

| Host | Used for |
| --- | --- |
| `openrouter.ai` | The chat and AI actions when OpenRouter is the provider; the list of its models. Never contacted unless you choose OpenRouter and save an API key |
| `api.openai.com`, `api.groq.com`, `api.deepgram.com`, `generativelanguage.googleapis.com`, `api.aquavoice.com`, `platform-api.wisprflow.ai`, `acp-api.amivoice.com`, `apis.daglo.ai`, `api.sarvam.ai`, `openspeech.bytedance.com`, `iat-api.xfyun.cn`, your CLOVA Speech Invoke URL, `api.amberscript.com`, `www.happyscribe.com` (and its upload storage), `api.deepl.com` | Voice input, only for the speech service you choose and give a key for |
| `api.crossref.org`, `openlibrary.org`, `ndlsearch.ndl.go.jp` | Add sources and Show related sources: checking that a paper (DOI) or a book exists |
| `www.youtube.com` | Embed video: checking that a YouTube video exists (oEmbed) |
| The URL of a link card, a video page or a suggested source | Checking that it responds and reading its title |
| `www.wikidata.org` | Enter a formula…: looking up a formula by its name (only the words you typed), when the built-in collection does not know it |
| The source pages of a document, and the article and video pages found | Make a document… with web research and Collect the latest…: checking that they respond, matching sentences (the text is not kept), reading the publication date |
| `symbol-search.tradingview.com` | Stock chart: confirming the symbol |
| `commons.wikimedia.org`, `www.bing.com` (`cn.bing.com` in mainland China), `image.so.com` | Image: searching, and getting the image’s address, author and licence (Commons). The thumbnails shown to choose from load from those services and from the sites the images are on |
| The address of the chosen image | Image: checking that it answers as an image |
| The website’s address | Website: checking that it responds |

</details>

Claude Code and Codex are separate programs on your computer; they make their own connections to their providers. Maps, video players, stock charts (`s.tradingview.com`), images (`upload.wikimedia.org`) and embedded websites written into a note load from their services when the note is shown; an embedded website runs as in a browser (its own scripts, cookies and connections), apart from Obsidian and the vault. Formulas are drawn by the MathJax that comes with Obsidian, without a connection. The plugin has no telemetry.

### Make a web app and embed it

**🪟 Make a web app and embed it** in the AI menu makes a page (HTML) of what you ask for, saves it next to the note and embeds it at the cursor with a `neurodian-page` code block. In its window:

- **What to make**: say, “Spotify’s top 10 weekly songs in South Korea” or “a household budget: date, item and amount, with the total”. Selected text is there to begin with.
- **Data from**: web search (the default), the note, or both.
- **Look**: automatic, table, chart or cards.
- **Update**: manually only (the default), daily or weekly, while Obsidian is open.
- **Keep what is entered (app)**: when on, what you enter is kept in a data file of the app’s own next to it (`<name>.data.json`). When the app is made again, it is made to read the data already kept.

The bar above the embed shows the title, when the data is as of, the update frequency, **Update now**, **Open in browser** and **Show file**. When a page is made again, the previous version goes to the trash.

For safety the page runs in an isolated frame (a sandbox): it cannot reach Obsidian, the vault, the files of the computer or the network. The only file it can read and write is its own data file. Images from the web are shown by default; turn them off under **Make a web app and embed it** in the settings, where the pages updated automatically are listed and their frequency can be changed.

### Text from the web in your vault

**Collect the latest…** puts text from the web (titles of articles and the AI’s short summaries) into your vault, and a subscription does so again and again. A web page can hide instructions for an AI. A chat with tools (Claude Code, Codex) that reads such a note could follow them. That is why these notes go into their own folder (`Neurodian Feed ✨/` by default, changeable in the settings), which **chats cannot read** once it exists, with the same rules as [Folders AI cannot access](#folders-ai-cannot-access). You can read and edit the notes freely, and AI actions (which have no tools) work on them. **Mark as reviewed…** (command palette, or the file menu of such a note) moves a note to a folder you choose, after which chats can read it.

**Make a document…** with web research writes a summary made by the AI, not the articles themselves, and only after you confirm it, so it is written next to your note rather than in that folder. It still brings text from the web into an ordinary note: such notes carry `source: neurodian-web`, so they can be found and checked before a chat is asked to work on them.

**Show related sources** and **Collect the latest…** differ: related sources are books, papers and pages of any date, written below the text; the latest are articles and videos published in the chosen period, written to new notes in the folder above.

### Files outside the vault

The plugin reads and writes these files outside your vault, for these reasons only:

| Where | What and why | Removed |
| --- | --- | --- |
| `note-cli-ai-<process ID>` in the system’s temporary folder | The empty folder where `claude` and `codex` run for AI actions (so they see no files of yours), and the answer schema Codex needs as a file | Each schema file after its call; the folder when Obsidian quits, or at the next start if Obsidian did not quit normally |
| `claude-note-cli-voice-…` in the temporary folder | A voice recording while it is transcribed (whisper.cpp and cloud speech services) | Right after transcription |
| `claude-note-cli-….command` in the temporary folder (macOS) | The script that opens **Run in Terminal** in the Terminal app | It removes itself when Terminal starts it |
| `~/.claude-note-cli/codex` | A private `CODEX_HOME` for Codex with an API key, so that your ChatGPT sign-in in `~/.codex` stays untouched; your `config.toml` is copied there | When you delete it |
| `Partitions/neurodian-web` in Obsidian’s own data folder | Cookies and cache of websites embedded with Website, kept apart from Obsidian’s Web viewer, as a browser keeps them | When you clear it (or remove the folder) |
| Claude Code’s `~/.claude/projects/` (or `$CLAUDE_CONFIG_DIR/projects/`) | [Continue a conversation](#continue-a-conversation): finding a session by its ID; reading it to keep it in the vault (with the setting on); writing a session brought back from the vault or from the vault’s earlier place into the folder of this vault | By Claude Code, as its own sessions |
| Codex’s `sessions/` (read only) | Continue a conversation: finding a thread by its ID | — |
| `~/.codex/config.toml` (read only) | Copied into the folder above when it is newer | — |
| The `claude`, `codex`, `whisper-cli` programs you set or that are on your `PATH` (run, not changed) | The providers and voice input | — |

Settings stay in the vault (`.obsidian/plugins/note-cli/data.json`); API keys are kept with Obsidian’s secret storage where available.

## Vertical preview

**Open vertical preview** (command palette, or the menu of a note's tab or file) shows the note in vertical writing in a pane beside it, updated as you type. The editor stays horizontal: Obsidian's editor is not made for vertical writing, so only the preview is vertical.

- Lines run top to bottom, from right to left, as in Japanese and Chinese. **Traditional Mongolian script** is written in columns from left to right: with **Direction of lines** set to Automatic, the preview follows the script of the note, or you can choose either direction.
- Numbers of up to three digits and pairs such as !? are set upright in one character's width (tate-chū-yoko); longer numbers and words in Latin letters run sideways.
- Ruby written `|漢字《かんじ》`, `|漢字(かんじ)` or `漢字《かんじ》`, and emphasis dots written `《《傍点》》`, are drawn (the notations of web-novel sites and Aozora Bunko).
- Code, tables, formulas and diagrams stay horizontal.
- Serif (Mincho) or sans-serif (Gothic), text size, and characters per line (fit to pane, 20, 30 or 40). The mouse wheel and Page Up/Down move along the lines.
- The number of characters, and for right-to-left text the number of 400-character manuscript pages it would fill (roughly: characters ÷ 400).

## Enter a formula

**Enter a formula…** opens a panel at the bottom right of the editor (drag it by its handle, or move it with the arrow keys; Home puts it back). With the cursor on a formula of the note (`$…$`, a `$$` block or `\ce{…}`), the panel opens with that formula, and **Insert** replaces it; a selection that is not a formula is put in the formula field and looked up by name.

**The formula field** (mathematics and logic). Words and formulas are both typed in this one field; when it is empty it reads “Type words, or numbers and symbols”. Click a box (a numerator, a denominator, an exponent…) to type into it, or move with **← Previous box** and **Next box →** above the field. Type as you would write: `/` makes the term before it the numerator and moves to the denominator (a selection, or a bracket and what is in it, becomes the numerator), `^` an exponent, `_` a subscript; → or Tab leaves a denominator, exponent or subscript. `\` and a name, then Enter, enters a LaTeX command (`\alpha`, `\frac`); `sqrt` and `pi` typed as words become √ and π. The **LaTeX field** below holds the same formula: what is written there shows in the formula field, and what cannot be drawn is shown in red while the formula field keeps the last version that could be. **? How to type** (beside each field) lists the keys; Esc closes it. It opens by itself the first time each field is used (Settings → AI actions → Enter a formula… can stop this).

**Palettes.** Buttons for operators, relations, fractions, roots, Σ, ∏, ∫, Greek letters and, for logic, ∧ ∨ ¬ → ↔ ∀ ∃ ⊢ ⊨ ⊤ ⊥. Each shows its name and how to type it, and enters its symbol at the cursor.

- The field (mathematics, chemistry, logic) is chosen at the top.

**Computing.** Fractions and roots stay exact (`1/3 + 1/6 = 1/2`, `√2 · √8 = 4`); other values are shown to 10 significant digits. `sin`, `cos`, `tan` use radians or degrees (the **rad / deg** button, remembered). Σ and ∏ to ∞ are approximated by their partial sum of 20 000 terms and marked ≈. An equation whose sides can both be computed shows whether they agree: exactly for exact values, to a relative 10⁻⁹ with decimals, 10⁻⁴ with approximations, and 1 % for `≈`. **This is a numeric check, not a proof**: `sin(π/6)` shows `0.5` because the tiny error of the decimal calculation is rounded away. `x = …` with an unknown `x` is solved by computing its right side (both values with ±). **Values…** gives letters values, and the answer follows each keystroke. Letters left without a value are computed with as letters: `(x+2)^3` is expanded to `x³ + 6x² + 12x + 8` (inserted after the formula with **With the answer**), like terms are collected, `(x²−1)/(x−1)` becomes `x + 1`, and letters with a value are put in. An equation in one letter of degree 1 or 2 is solved (`x² = 4` gives `x = 2, −2`), and one that holds for every value is shown as an identity. A formula that is already as simple as it gets (`E = mc²`) still asks for values.

**Chemistry.** Type one line, such as `CH4 + O2 -> CO2 + H2O`; it is drawn with `\ce{}` as you type (or in the standard notation when mhchem is not available). Substances are separated by ` + ` with spaces; charges right after the substance (`Na+`, `Cl-`, `SO4^2-`); arrows `->`, `<=>`, `<-->`, with a condition above (`->[\Delta]`); states `(s)`, `(l)`, `(g)`, `(aq)`; hydrates with `*` (`CuSO4*5H2O`); `^` and `v` after a space for a gas given off and a precipitate; `e-` for electrons; coefficients may be fractions (`1/2O2`). The **Symbols** palette has these 20 notations, and the **Periodic table** palette enters an element (its name in the interface language, atomic weight and block are shown on each cell). **Hints by rules**, sending nothing: an element symbol starting with a small letter gets candidates (`nacl` → `NaCl`; `agno3` → `AgNO3`, `AgNo3`; `co` → `Co`, `CO`, rare elements last), and a `+` between substances without spaces is pointed out. The panel says whether the equation is balanced, gives its coefficients (or says there are several or none; **Apply the coefficients** writes them), and lists molar masses; with **With the answer**, an unbalanced equation is inserted with its coefficients. Elements without a standard atomic weight have no molar mass: they show “—”.

**Substances by name and by formula** (nothing is sent): the plugin holds a list of the 118 elements and about 490 substances (ions, inorganic substances, organic compounds), each formula checked against PubChem when the list is built. Type a name in the chemistry field and the substances with that name are offered under it, to be put in as a formula (`sodium hydroxide` → `NaOH`, `iron` → `Fe`), in the interface language, in Japanese and in English, also in the middle of an equation. The other way round, a formula typed is named: the substances with that formula are offered with their names (`H2SO4` → sulfuric acid, `Fe` → iron), and for a molecular formula each isomer of the list, written as its rational formula when pressed (`C2H6O` → ethanol `CH3CH2OH`, dimethyl ether `CH3OCH3`). A formula being typed is completed (`H2S` → `H2SO4`, `H2SO3`; `h2so` → `H2SO4`). Under a formula or an equation, the names of the substances the list knows are shown with the molar masses; a molecular formula shows the isomers of the list (`C2H6O`: ethanol / dimethyl ether). In the formula field, the name of a substance or an element, or a formula typed there (`H_2SO_4`), is offered among the suggestions with its name and opens in the chemistry field.

**Looking up by name.** Words typed in the formula field (Japanese or another script, or English words with a space between them) are matched with the names of formulas, theorems, laws and constants, shown under the palette (Enter takes the first, ↓ goes to the list). A single English word (`bayes`) stays a formula of letters and is looked up as a name too. Names are matched in the interface language, in Japanese and in English against the built-in collection, whole or in part (“bayes”, “central limit”) or as several words (“gauss divergence”), and each is shown with a short description (in Japanese, or in English for the other interface languages). The collection holds about 1,480 entries of mathematics, logic, statistics, computer science, physics, chemistry, biology, earth science, economics and engineering. 52 formulas of mathematics, statistics and physics among them are each checked with numbers when the plugin is built; their names, aliases and the meanings of their symbols come from [Wikidata](https://www.wikidata.org/) (CC0).

**Matching formulas.** When what you type in the formula field or the LaTeX field matches the beginning of a formula of the collection (the whole formula, a part separated by commas, or the side after an equals sign or another relation), up to four of them are shown under the palette with their names and descriptions (`E=m` → mass–energy equivalence, `x=\frac{-b` → quadratic formula). A number typed alone shows the constants whose value starts with those digits (`3.14` → pi, `6.022` → Avogadro constant). Press one to put it in the fields. Spaces, `\left` `\right` and fonts such as bold do not count. Everything is matched inside the plugin; nothing is sent. **Search Wikidata** looks further (the words only), and **Ask AI** asks the provider for formulas; a formula written by AI gets a footnote saying so (can be turned off).

**Graph.** The **Graph** tab draws functions of x: `y = …`, `f(x) = …`, an expression in x, or `x = c` for a vertical line. A function of another letter is drawn along that letter (`P(k) = …` along k, `E = mc²` along m, `F = G m₁m₂/r²` along r), only at whole numbers when it needs them (`k!`), and a normal distribution `𝒩(μ, σ²)` as its density (the central limit theorem draws `𝒩(0, 1)`). **Enter as a graph** above the formula field of Mathematics takes the formula there. **Add** puts the function in the list and clears the field for the next one (up to six, each in its own colour, with a legend). The x range takes numbers or formulas such as `-2\pi` (π multiples are then marked on the axis); the y range left empty fits the curves. Other letters (`y = a x^2`) get values with **Values…**; until then they are drawn with 1 (a mean μ with 0), and the panel and the legend say so. **Insert** saves the graph as an SVG file in the attachment folder and embeds it under the formulas (`$$…$$`, one per function; **Insert the formulas too** can turn this off), so the note shows it without the plugin, in light and dark themes. With the cursor on that embed, **Enter a formula…** opens the graph again with its functions and ranges, and **Insert** writes the same file again; the formulas already in the note are left as they are. Nothing is sent: it is drawn by the plugin.

**Tidy with AI** sends what is in the field (the LaTeX, or the line of chemistry; never the note) and the field chosen to the provider for formulas, only when you press it, and shows up to three candidates that draw correctly, with the changes each made; symbols added or removed without a stated change are pointed out. Choose one to put it in the field.

**Insert** (Ctrl/Cmd+Enter) writes the formula as its own line (`$$…$$`) or in the text (`$…$`), with its answer (`= 5/6`, `≈ 1.414213562`) and, if you like, the meanings of its symbols. It is one change, undone with one undo. Settings → AI actions → **Enter a formula…** has the provider for formulas, opening How to type the first time, the decimal mark, the multiplication sign, the AI mark and Wikidata.

Not yet: handwriting and images, structural formulas (SMILES), and a setting to choose the notation of logic.

MathLive (MIT) is bundled in `main.js`, and its KaTeX fonts in `styles.css`; it fetches no fonts or sounds and starts only when the panel first opens. See [THIRD_PARTY_NOTICES.md](https://github.com/matthew-pot/neurodian/blob/main/THIRD_PARTY_NOTICES.md).

## Manage tasks

**Manage tasks** (🗓️, in the editor menu right after **Structure the note**, in the ✨ **AI actions** menu of the chat and in the command palette) makes a table for one of 14 task management methods. Choose the method in its submenu, where a short line under each name says what it is for; a window opens with the method, what to work from, its options and a request (optional).

| Group | Methods |
| --- | --- |
| Capture and sort | Brain dump · ZTD (Zen To Done) · Closed list (Mañana principle) |
| Prioritize | Eisenhower matrix · ABC method (ABCDE) · MoSCoW analysis · Pareto principle (80/20) · Eat the frog · Most important tasks · Ivy Lee method · 1-3-5 rule |
| Break down and plan | WBS |
| Track progress | Gantt chart · Kanban board |

- **Three ways.** **Nothing (empty table)** writes the table empty, ready to fill in, and sends nothing. **Selection** or **Whole note** has AI pick out the tasks and sort them into the method’s groups, in one call. A table made here can be selected and run through the next method (a brain dump through ZTD, for example).
- **AI sorts, the plugin counts.** AI only picks out the tasks and sorts them. The plugin keeps each method’s limit (3 most important tasks, 6 for Ivy Lee, 1-3-5, one frog) and lists the rest under the table, and it numbers, orders and computes the dates, lengths, shares and totals. Dates, lengths and numbers come only from the text, and a row whose words are not in it is left out; only a WBS may add work that AI proposes, marked “(proposed)”.
- **Checked before writing.** Where AI sorted, a window shows the rows first: change a category, untick a row, or drag a row over the limit up. With the check turned off in the settings, the columns AI sorted are marked “(AI)”.
- **Updates without AI.** With the cursor in a table made here, the submenu starts with what can be done to it: Make the next day’s list (Ivy Lee), Make tomorrow’s (most important tasks, eat the frog), Make tomorrow’s list (closed list), Reviewed and Make tomorrow’s most important tasks (ZTD), Switch layout and Check WIP (Kanban board), Redraw the bars (Gantt chart), and Count what is done. With text selected outside it, **Move the selection to tomorrow** adds it to Tomorrow of the newest closed list in the note, never to today’s list.
- The Gantt chart draws its bars in the table with ■, by day, week or month, and the first day of the week can be set (Monday by default). Done is written ☐, to be changed to ☑ or x; **Also write an Obsidian checklist** (on by default) adds the same tasks under the table as `- [ ]` lines, as the Tasks plugin reads them: priority (⏫🔼🔽…, from the quadrant of the Eisenhower matrix, MoSCoW, ABC, the frog or 1-3-5), start 🛫, scheduled ⏳ and due 📅 dates, and the dependencies of a Gantt chart (🆔, ⛔). The Dataview format (`[due:: 2026-12-10]`) can be chosen instead.
- **Also write the tasks as notes (Bases)** writes each task as a note with properties (status, priority, dates, method, category, owner, the note it comes from) in one folder (Tasks by default), with a .base file with three views: Open, Board and By method. Tasks from the same note are updated the next time.
- Every number of the methods (the limits, the 80% of Pareto, the WIP limit, the days within which a task is urgent…) can be changed in **Settings → AI actions → Manage tasks**; a changed one is written in the table’s heading.

## Make a chart from a table or data

**Make a chart from a table or data** (in the editor menu, **AI actions…** and the command palette, right after **Write a score**) makes a line, bar, area, scatter or pie chart from a table or data and inserts it under the data as an SVG file.

- Run it with the cursor in a table or in a CSV or JSON code block, or with the data selected. A .csv, .tsv or .json file embedded or linked on the line is read too.
- Tables, CSV, TSV, JSON and lists of “label: number” are read without AI. Text that is not a table is read into one by AI, and its values are shown to check before inserting (not in folders AI cannot access).
- Choose the kind, the horizontal axis, the series (up to 6) and the title. Run on the line of a chart made here, it edits the same file again.
- The colours are those of the formula graphs, and dashes, markers, hatching and the labels of the slices tell the series apart without relying on colour.

## Write a score

**Write a score** (in the editor menu, **AI actions…** and the command palette, right after **Enter a formula…**) writes music as a `music-abc` code block in ABC notation. The window shows, as you type, whether AI is used.

- **Without AI** (nothing is sent; also in folders AI cannot access): ABC, chord names (`C | Am7 | Dm7 G7 | C`, with `.` holding a chord for a beat), numerals in a key (`D major I V vi iii`, `ニ長調 I V vi iii`), named progressions (canon, royal road, ii–V–I, 12-bar blues…), scales and modes, chords and arpeggios (`A minor pentatonic`, `Cmaj7 arpeggio`, `ハ長調の音階`), and note names in letters, solfège (ドレミ) or ハニホヘトイロ.
- **With AI**: other requests. When the request names something the rules can make, the AI only reads it, the reading is shown for you to confirm, and the plugin writes the notes. A melody or progression the AI composes is checked beat by beat (asked again once if it does not add up) and is marked with `% neurodian: ai-generated` and a footnote. Melodies and chords of existing songs are not written.
- **Changing a block**: with the cursor in a `music-abc` (or `abc`) block, the window changes it: transpose, octave, note values ×2 or ½, replace the chords, add chord names or lyrics. Changes are shown before and after, and written only when you accept them.

**Neurodian draws the score itself**, with no other plugin: the block shows five lines with clefs, keys, times, notes, rests, beams, ties, triplets, repeats and endings, chord names above and lyrics below, in the colour of the text (light and dark themes). The same drawing is shown in the window as you type, and before and after a change. A score written by AI is marked under it. Screen readers read the key, time and number of measures.

In Settings → AI actions, **Draw scores in notes** is *Automatic* by default: if another plugin already draws `music-abc` blocks (such as ABC Music Notation), that plugin keeps drawing them; *On* and *Off* choose for you. A change applies after Obsidian restarts. The number of measures per line (4) is set there too; a line holds fewer when the notes do not fit. Scores are not played. The shapes of the signs are those of abcjs (MIT); see THIRD_PARTY_NOTICES.md.

## Attaching files

Use the **+** on the left of the input field to attach one or more files. You can also drag files onto the panel or paste them from the clipboard. Each file can be up to 20 MB. When you send, attached files are saved in the vault according to Obsidian's **Default location for new attachments** setting. When writing to a note, embed links are added below the question.

- **Claude Code**: images (PNG, JPEG, GIF, WebP, up to 5 MB) are sent as images. For other files, the plugin passes their path in the vault and Claude Code reads them.
- **Codex**: images are sent as images; for other files the path is passed.
- **OpenRouter**: images and PDFs are sent as they are. Text files (up to 300 KB) are included in the message. Other formats can't be sent.

## Commands and permissions

`/` and `--` show all suggestions for the current provider; `claude` and `codex` show them for the named provider. Typing just the first two or more letters, such as `cl` or `co`, shows commands that start with `claude` or `codex`. If you type a provider name followed by a slash command, such as `claude /compact`, the panel switches to that provider and sends it. The suggestion list scrolls; use the Down arrow to choose a suggestion and Enter to confirm.

The panel's own commands are `/new`, `/continue`, `/help`, `/note`, `/model`, `/effort`, `/history on|off`, `/timestamps on|off`, `/voice` and `/terminal`. `/new` resets the current panel conversation. The **New chat** button (a speech bubble with a plus sign) at the top right of the panel does the same. The slash commands Claude Code exposes are fetched from the CLI. Codex's `/review` and `/compact` call their dedicated APIs. Launch options and subcommands of both CLIs, and items that need Codex's own screens, are also shown as reference suggestions. Each suggestion has a short description. Choosing a launch option or a reference item for Codex's own screens shows its details in the panel.

When a CLI asks for confirmation, the panel shows the operation and three buttons: **Deny**, **Allow all requests** and **Allow**. **Allow all requests** is coloured as a warning: from then on every request from Claude Code and Codex is allowed without asking, until you turn off **Allow all requests** in the settings. Deleting notes or folders, and emptying a note, are still asked every time, and what you allow goes to the trash (never deleted for good). A request to delete the whole vault or half or more of its notes at once is refused without asking. Approvals remembered by versions 1.4.0 to 1.4.2 still apply, and **Forget approvals** in the settings clears them.

## Run in Terminal (macOS)

The panel is not a real terminal, so commands that wait for input, such as `gh auth login`, cannot run in it. On macOS they can go to the Terminal app instead:

- In a command's confirmation dialog, **Run in Terminal** runs the command in a new Terminal window opened in the vault folder. The CLI is told that you ran it there, and the panel does not run it.
- Commands that sign in or ask for a password, such as `gh auth login`, `sudo`, `ssh-keygen` and `npm login`, still show the dialog while **Allow all requests** is on.
- Typing `/terminal` in the panel opens Terminal in the vault folder; `/terminal gh auth login` also runs that command. Nothing is sent to the AI.

The command runs in your login shell (reading `.zprofile` and `.zshrc`), and the window stays open afterwards.

## Folders AI cannot access

Under **Folders AI cannot access** in the settings, add the vault folders that Claude Code and Codex must not use. Type a folder path (suggestions appear as you type) and choose **Add folder**; the trash button removes a folder. The setting covers each folder and all of its subfolders, and applies from the next message you send.

- **Claude Code** gets deny rules for reading and editing files in those folders. On macOS and Linux, its commands run in Claude Code's sandbox, which cannot read or write those folders, and commands cannot ask to leave the sandbox. If the sandbox cannot start (on Linux it needs `bubblewrap`), Claude Code reports an error instead of running commands unprotected. On Windows, where that sandbox is not available, Claude Code's command tools (Bash and PowerShell) are turned off while folders are listed.
- On macOS, the sandbox may use the system's certificate trust service, so that `gh` and `git` can connect to GitHub inside it (without it, `gh` fails with a certificate error and reports an invalid token although you are signed in). The listed folders stay unreadable and unwritable for `gh` and `git` too. For commands that sign in or write outside the vault, use **Run in Terminal**.
- **Codex** runs with a permission profile like `workspace-write` in which those folders have no access. This needs a Codex version with permission profiles (tested with 0.172).
- In both, a request for approval that names a path inside one of the folders (its full path, or a path relative to the vault such as `Private/a.md`) is refused without asking, even when **Allow all requests** is on, and a notice says which folder caused it. A word that is only spelled like the folder, such as `/private/tmp` on macOS or `private` in the text of an edit, does not count.
- **OpenRouter** cannot open files in the vault; it receives only what you type and the files you attach.
- **AI actions** (2.0) cannot be chosen in a note inside one of the folders: the editor menu shows them greyed out under the reason, and the commands only show a notice. Nothing in those folders is sent to an action started from another note.
- The folder of collected notes (`Neurodian Feed ✨/` by default, 2.4) is kept from chats in the same way once it exists, without being listed here; AI actions still work there. See [Text from the web in your vault](#text-from-the-web-in-your-vault).
- **Manage tasks** (2.12.16) makes empty tables there and updates the tables made there, which send nothing; a table filled from the note cannot be made there.
- **Enter a formula…** (2.2) still opens there, because the fields, computing, balancing, the hints by rules and the formula collection send nothing; **Tidy with AI** and **Ask AI** are turned off in those notes.

The folders are hidden from the AI, not encrypted: a note you write the conversation to, or a file you attach yourself, is still sent.

## Voice input

**On a Mac, the default is "macOS · Apple Speech".** Press the microphone icon on the right of the input field, allow microphone access, and speak. While recording, the icon becomes a red stop button; press it to start transcription, and the result is placed in the input field. Check it and send. Recordings are up to 60 seconds. Typing `/voice` in the input field and sending it also starts recording, like the microphone icon. Send `/voice` again, or press the stop button, to stop and transcribe. Setting **Speech language** to, for example, `ja-JP` recognizes Japanese regardless of Obsidian's display language.

- **On Apple silicon with macOS 26 or later**, SpeechAnalyzer and SpeechTranscriber are used, and the required language model is downloaded from Apple the first time. The first transcription may take a while. Audio is processed on the device.
- **On other supported Macs**, and for languages the method above can't handle, Apple's earlier on-device speech recognition is tried. Allow speech recognition for "Claude Note CLI Speech". The Mac needs dictation data for the language; some languages are not supported on the device.
- **whisper.cpp** can also be chosen. Enter the paths of `whisper-cli` and a multilingual model (for example `ggml-base.bin`) in Neurodian's settings. See [whisper.cpp's quick start](https://github.com/ggml-org/whisper.cpp#quick-start).
- **Cloud speech recognition** can also be chosen. In **Speech recognition** in the settings, the default method comes first (Apple Speech on a Mac; on Windows and Linux, iFlytek when Obsidian is in Simplified Chinese and Wispr Flow otherwise, where a whisper.cpp model set up before 2.19.1 keeps whisper.cpp), and the others follow in alphabetical order: Amberscript, AmiVoice, Aqua Voice, CLOVA Speech (NAVER), Daglo, Deepgram, DeepL Voice, Doubao Speech (Volcengine), Google Gemini, Groq, Happy Scribe, iFlytek (xfyun), OpenAI, Sarvam AI, Superwhisper (app), VoiceInk (app, Mac only), whisper.cpp and Wispr Flow. Each cloud service needs that company's API key in the settings. Audio is sent to the company you choose, and charges and limits follow your own agreement with it. The plugin never switches from a local method to a cloud service on its own.
  - **OpenAI**: the default model is `gpt-transcribe` (`whisper-1` can also be used). The OpenAI API key is shared with Codex when Codex uses an API key. [Documentation](https://developers.openai.com/api/docs/guides/speech-to-text)
  - **Google Gemini**: the default model is `gemini-3.5-flash-lite`. The plugin sends a transcription instruction with the audio and puts the returned text in the input field. [Documentation](https://ai.google.dev/gemini-api/docs/audio)
  - **Groq**: the default model is `whisper-large-v3-turbo`. To use the free tier, use a key from the Free plan. [Documentation](https://console.groq.com/docs/speech-to-text)
  - **Deepgram**: the default model is `nova-3`, which supports Japanese. [Documentation](https://developers.deepgram.com/docs/models-languages-overview)
  - **Aqua Voice**: the default model is Avalon (`avalon-2`), which supports Japanese. Create an API key in Aqua’s [API dashboard](https://app.aquavoice.com/api-dashboard). [Documentation](https://aquavoice.com/docs/api)
  - **Wispr Flow**: transcribes with Wispr Flow’s API (the audio is converted to 16 kHz WAV and sent in parts of up to 6 minutes). The API is open only to organizations approved by Wispr; create a key on the [Wispr Flow Developer Platform](https://platform.wisprflow.ai). [Documentation](https://api-docs.wisprflow.ai)
  - **AmiVoice** (Advanced Media): strong in Japanese. The engine follows the speech language (Japanese `-a-general`); audio is sent in parts of up to 4 minutes, without logs kept. The API key is on AmiVoice API’s My Page (60 minutes a month free). [Documentation](https://docs.amivoice.com/amivoice-api/)
  - **Daglo** (ActionPower): Korean, English and Japanese. Each recording is a job whose result is awaited. Token from the [Daglo developer console](https://developers.daglo.ai). [Documentation](https://developers.daglo.ai)
  - **Sarvam AI**: Indian languages (other languages are detected); default model `saaras:v4`, parts of up to 29 seconds. [Documentation](https://docs.sarvam.ai)
  - **Doubao Speech (Volcengine)**: ByteDance’s flash recognition; the API key of the Volcengine speech console, parts of up to 5 minutes. [Documentation](https://docs.volcengine.com/docs/6561/1631584)
  - **iFlytek (xfyun)**: the iFlytek Open Platform’s dictation (Chinese, English); enter the APPID, APIKey and APISecret of your app. Parts of up to 55 seconds. [Documentation](https://www.xfyun.cn/doc/asr/voicedictation/API.html)
  - **CLOVA Speech (NAVER)**: Korean, English, Japanese, Chinese; enter the Invoke URL and Secret Key of your CLOVA Speech domain on NAVER Cloud Platform. [Documentation](https://api.ncloud-docs.com/docs/en/ai-application-service-clovaspeech-longsentence-local)
  - **Amberscript**: automatic transcription jobs; the API key is given on request by Amberscript. [Documentation](https://amberscript.github.io/api-docs)
  - **Happy Scribe**: automatic transcription paid with your account’s credits (API key on the Account page); each recording is uploaded, ordered and exported. [Documentation](https://dev.happyscribe.com)
  - **DeepL Voice**: DeepL’s Voice API (a DeepL API Pro plan with Voice). It only streams, so the audio is sent at twice real time: a minute of speech takes about 30 seconds. [Documentation](https://developers.deepl.com/docs/voice/real-time-voice-quickstart)
  - The model can be changed in the **Model** field in the settings. If it is empty, the default above is used (Wispr Flow has no model to choose).
- **Superwhisper (app)** (macOS, Windows): the microphone button starts and stops recording in the running Superwhisper app (`superwhisper://record/start`, `/stop`). Superwhisper writes the text at the cursor in the chat input, with its own mode, model and vocabulary; Neurodian never receives the audio. Audio and video in notes are transcribed with the default method.
- **VoiceInk (app)** (macOS): VoiceInk has no URL scheme, so make a shortcut in the Shortcuts app with VoiceInk’s **Toggle VoiceInk Recorder** action and enter its name in the settings (default `VoiceInk Toggle`). The microphone button runs that shortcut to start and stop recording, and VoiceInk writes the text at the cursor in the chat input.
- **Dictating with the Wispr Flow app or Superwhisper’s own hotkey** needs no setting: both paste at the cursor, so they work in notes and in the chat input alike (the input handles only pasted files specially). The same goes for apps that type into the focused field, such as Typeless, Willow Voice, Dragon, iFlytek Input and Doubao Input (Typeless and Willow Voice offer no API or URL to control them, so use their own hotkeys).
- Not available, because they offer no public speech-to-text API to call with your own key: Otter.ai (Enterprise only, and it imports files by URL), Notta, CLOVA Note (CLOVA Speech above is NAVER’s API), Voicy (a broadcasting platform), TexTra (translation and speech synthesis only) and Maqsam. Yamli is Arabic transliteration typing, not voice input.

### Write by voice, Instruct by voice

Voice also works in notes, not only in the chat. It uses the method chosen in **Speech recognition** above.

- **🎙️ Write by voice**: what you say is written at the cursor of the note (replacing the selection, if any). Up to 10 minutes; no AI is used.
- **📢 Instruct by voice**: what you say runs as an instruction. Say "translate this paragraph into English" or "sum this up in three points": the AI picks an AI action (translate, summarize, proofread …) or writes the result itself, below the text (the same way as Run selected instruction). It works on the selection, or around the cursor when nothing is selected. The instruction is first shown in a field to correct, and runs with Enter or Run; turn on **Run voice instructions at once** in the settings to run it as soon as you stop.
- **Where to start**: **✨ AI actions** in the editor's right-click menu, the command palette (hotkeys can be assigned), the microphone in the left ribbon (click to write by voice, right-click to choose), and the microphone in the status bar (click to choose).
- **Stopping**: while recording, a notice shows the time with Stop and Discard, and the microphones of the ribbon and the status bar turn red. The same command, ribbon or status bar button stops it too; **Cancel voice recording** discards it.
- With **Superwhisper** or **VoiceInk** as the method, their recording is started and stopped, and the app writes the text at the cursor (for Instruct by voice, in the field of the instruction).

If the microphone doesn't work on a Mac, check Obsidian's permission in System Settings → Privacy & Security → Microphone. The included helper is not notarized by Apple. Where macOS restricts it, choose whisper.cpp or a cloud service in the settings instead. The helper's source code is in [native-src](https://github.com/matthew-pot/neurodian/tree/main/native-src).

## Russian interface

The Russian interface is in Russian as written in Ukraine («в Украине», the names of Ukrainian places and institutions), for the Russian speakers of Ukraine and of other countries. The same variety is offered as a target language of Translate…: Russian (Ukraine).

Neurodian is not intended for military use or for violations of human rights. The AI services it connects to (Claude Code and Codex) can be used only where their providers allow; this plugin does not change that.

## Former name

Formerly Claude Note CLI. In 1.7.0 the display name became “Neurodian”. The plugin ID (`note-cli`) is unchanged, so settings, hotkeys and saved API keys carry over.

## License

[MIT](https://github.com/matthew-pot/neurodian/blob/main/LICENSE), except liblouis, whose code and braille tables are in `main.js` and which is under the [GNU LGPL 2.1 or later](https://github.com/matthew-pot/neurodian/blob/main/licenses/LGPL-2.1.txt). The formula collection uses names and symbol meanings from Wikidata (CC0), and the table of elements the standard atomic weights of IUPAC. See [THIRD_PARTY_NOTICES.md](https://github.com/matthew-pot/neurodian/blob/main/THIRD_PARTY_NOTICES.md). See [NOTICE](https://github.com/matthew-pot/neurodian/blob/main/NOTICE) for trademarks and third-party services.
