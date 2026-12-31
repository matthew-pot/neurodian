# Changelog

All notable changes to Neurodian (formerly Claude Note CLI). The plugin ID is `note-cli`. For the current documentation, see the [README](README.md).

## 2.84.2

- **A note no longer turns blank when AI writes in it while you type in Japanese, Chinese or another language with an input method.** The text was never lost, only not drawn: a table in the replaced text could cover the whole note. This could happen above all with **Let AI improve the note**, which writes several times. A result now waits until the word being typed is confirmed, and a note left in that state is drawn again by itself.

## 2.84.1

- The settings row **Add a speech recognition service** is no longer stretched to a very tall one. Its fields left no room for its description; they are now below it. The same goes for **Add an API gateway**.

## 2.84.0

- **Set how two notes relate: parent, child, previous, next or similar.** In the Note Atlas side panel, **Add a relation** asks for the other note (those already linked come first) and shows the five kinds as sentences; press 1 to 5 or click. The command **Add a relation to another note** does the same. It works without AI, and with Note Atlas off.
  - A relation is kept as a link in a property of one of the two notes: `parent`, `previous` or `similar`. The other note shows it from its own side. The window says which note is written before you choose. Relations typed in the properties by hand are shown too, and the names of the properties can be changed in the settings.
  - What would make a circle, a second relation between the same two notes, and **Similar** between a note and one above it are not offered, with the reason. × takes a relation out of the properties.
- **Suggest relations with AI.** For the note open, or for the links of the whole vault (20 pairs at a time, the newest first), AI proposes a kind for linked notes that have no relation yet, with a short reason. The relations you have set go along as examples. Each pair is judged twice, the second time the other way round; when the two differ, no kind is filled in.
  - Nothing is ticked at first, and only what you tick is written. **AI is often wrong here**: in a small trial (18 pairs, one person) it agreed with the person on 10 of the 16 pairs it judged alike both times.
  - It runs only when you ask, and a window says first which service the notes go to. Notes in folders AI cannot access, and notes with what looks like a secret, are not sent. In the search of the whole vault, notes with more than 20 links are left out, and what you did not tick is not proposed again.
- The side panel now opens with Note Atlas off as well, to show these relations. The relations found by AI are listed apart, under **Relations found by AI**.

## 2.83.1

- **Note Atlas: a relation you took off with × no longer comes back.** **Find related notes** could judge the pair again and write its result over your choice. The same could happen if you took a relation off while AI was working on it. A relation that has already come back has to be taken off once more.

## 2.83.0

- **Move the images and files embedded in a note, by dragging or with the arrow keys.** In editing view, drag an image itself; for audio, video, PDFs, notes and the rest, drag the grip shown at the left when the pointer is on them. A line shows where it will go. Until now, dragging an image inserted a link, and other embeds could not be dragged.
  - Click the image or the grip to outline it, then press ↑ or ↓ to move it past the paragraph before or after; Esc ends it. Alt+↑ and Alt+↓ (⌥ on a Mac) work with the cursor on the embed. There are also the commands **Move the embedded file up** and **Move the embedded file down**.
  - It never goes into a table, a callout or code. Between two items of a list it is indented, so that the list stays one list. One undo takes a move back. The file itself stays where it is in the vault.
  - Embeds inside a table or a callout are not covered. Dropped in another note, it still inserts a link, and dropped on the chat, it is attached.
  - Turn it off with **Move embedded files in a note** in the settings.

## 2.82.0

- **Note Atlas is no longer shown in the status bar by default.** Its progress appeared at the bottom right while there were notes to read. To show it again, turn on **Show in the status bar** under Note Atlas in the settings; it changes at once. The progress, and an error if there was one, are always in the settings under **State of Note Atlas**, and the side panel opens from the command palette. Note Atlas itself works as before.

## 2.81.1

- **Make an image… with OpenRouter: the default image model is now `google/gemini-3.1-flash-lite-image`.** Google shuts down the previous one, `google/gemini-2.5-flash-image`, on March 15, 2027. If you typed a model in the window yourself, it is kept: if it is the previous one, change it or empty the field before then.
- The example of a Codex model in the settings is a current one (`openai/gpt-5.6-sol`).

## 2.81.0

- **Clean up works on the files you have not put in a folder.** **🧹 Clean up files** looks for the empty and the unneeded among the files at the top of the vault. It is in the menu of any note there (in the file explorer or on its tab), in that of the empty space of the file explorer, and in the command palette.
- **Clean up takes files that are not notes: PDFs, images, canvases…** Those at the top of the vault, and those selected in the file explorer, by dragging or otherwise. On a folder it is still for notes alone.
  - Files with nothing in them, and canvases with nothing on them, are found without AI. Of the others, only the name is sent to AI, and those it judges unneeded are never ticked at first.
  - As before, only what you tick goes to the trash; what notes link to and what is open is marked, and what changed meanwhile is kept.

## 2.80.0

- **Sort the files you have not put in a folder yet.** **📂 Sort files into folders** runs Organize the folder on the files at the top of the vault. AI proposes which of the folders at the top, or which new ones, each belongs in; only those you check are moved, and one undo puts them all back. Files already in a folder are left alone.
  - It is under ✨ AI actions in the menu of any note at the top of the vault (in the file explorer or on its tab), and in the command palette. A right-click on the empty space of the file explorer, which offered it as Organize the folder, now shows it under this name.
- **It works on a selection with files that are not notes.** With only PDFs, images, canvases or bases selected in the file explorer, by dragging or otherwise, ✨ AI actions was missing, and among notes those files were left out. Files of any kind selected in the same place can now be sorted into folders. Of a file that is not a note, only the name is sent to AI. The other actions are still for notes alone.
- **Fix: Organize the folder could send AI the names of folders it cannot access, the memory folder and hidden folders, and propose moving notes there.** They are no longer sent or proposed.
- **Fix: undoing Organize the folder or Move to a suitable folder left the folder it had made, empty, and said that 1 note had been edited since.** The empty folder is now removed, and the count is right.

## 2.79.0

- **Choose the format of dates.** **Date format**, under the notes in the settings, writes dates as American (12/22/2026), British (22/12/2026), day first with dots (22.12.2026), dots and spaces (22. 12. 2026) or hyphens (22-12-2026), or ISO 8601 (2026-12-22), whatever Obsidian’s language. It applies to the date of each answer, to the dates in notes and windows, and to schedules (the period, the headings of the days and the axis of the Gantt chart). **Automatic**, the default, follows Obsidian’s language. Only dates change, not numbers, currencies or the first day of the week, and dates already written stay as they are.
- **Dates with the separator of the language.** With Obsidian in Belarusian, Bulgarian, Danish, Finnish, Georgian, Hebrew, Latvian, Norwegian, Polish, Romanian or Albanian, dates in digits are written with dots (22.12.2026), in Czech and Slovak with dots and spaces (22. 12. 2026), in Serbian with a dot after the year too (22. 12. 2026.), and in Dutch with hyphens (22-12-2026), not with slashes. German, Turkish, Russian and Ukrainian already had dots. The separators are those of the Unicode CLDR.
- **Fix: the headings of the days and the Gantt chart of a schedule put the month first in languages that write the day first.** They now follow the language: 22/12, 22.12, 22. 12., 22-12, or 12-22 where dates are ISO 8601.
- **Swedish, Lithuanian, Hungarian and Persian: dates as ISO 8601.** With Obsidian set to one of these languages, dates are written with the year first (2026-12-03, with the time 2026-12-03 15:05), as for Mongolian, not day first. The calendar is the Gregorian one. The dates of last use in the menu editor follow this too.
- **Fix: in Mongolian, schedules no longer take the week and the holidays of the United States by default.** The week starts on Monday and no country is chosen, until you choose. In the other languages without a translation, the country was “world”, which has no holidays: it is now none too.

## 2.78.0

- **AI actions in the Web viewer.** On a web page open in Obsidian’s Web viewer, right-click for **✨ AI action** (on the text selected) or **✨ AI action on this page** (on its article, or all its text when it has none). The commands and the ✨ button of the chat work there too, and so does Obsidian’s reader view of a page. A page cannot be written to: as for a PDF, the result goes below a quote with a link to the page, in a memo note of that page that opens beside it (in the folder for new notes). Your saved instructions can be run there; Run selected instruction cannot, since it would do what the page says. Nothing is offered in a text field, and a page is read only when you choose an action.
- **In reading view, a right-click works on what is under it.** With nothing selected, most actions (Run with instruction…, Translate, Summarize, Explain…) were greyed out unless the right-click was on an empty place. They now work on the paragraph, heading, table, callout or list item right-clicked, as on the line with the cursor in editing view.
- **In reading view, commands and the ✨ button work with nothing selected**, on the whole note. Actions that need a place in the note (a formula, a score, an embed) still ask for one.
- The actions on text selected in a PDF show their emoji too, and choosing an action again after cancelling its window no longer repeats the quote in the memo note.

## 2.77.0

- **Fix: Let AI improve the note now suggests Retitle and Add tags and links when they would help.** They were among its actions, but the AI saw only the text of the note: not its title, not its tags in the properties, and not which notes of the vault it could link to, so it had nothing to suggest them for. It is now told the title (and whether it is the name Obsidian gives a new note), the tags, and the notes of the vault the text names without linking to them, found without AI as Add tags and links finds them, with when to suggest each of the two.

## 2.76.0

- **Pinned items can be at the bottom of the menu.** The window of the pins has a new choice, "Where pinned items go": the top of the menu (as before, the default) or its bottom, after the other actions (and after More AI actions), just above Pin actions and Edit menu.
- **"Pin to the top" is now "Pin actions"**, since pins are no longer only at the top. The descriptions in Edit menu and in the settings say the same.

## 2.75.0

- **New AI action: 📜 Collect related documents.** Next to Collect the latest… in the menu (and in the command palette). Where Collect the latest… gathers news and videos of a period, it gathers papers, reports and white papers on the topic, of any date, and saves their PDFs in the vault. A window asks for the topic (summed up from the selection, and editable), the folder, the kinds (papers and reports, papers only, reports only), the number (5 by default) and whether to save the PDFs.
- **Each document is checked before it is written.** The AI only suggests documents found by web search; the plugin keeps one when its page or PDF responds and its title is the one suggested, read from the page’s citation data or, for a DOI, from Crossref. The same document found twice (another URL, its PDF, the same DOI) is written once. A file is saved as a PDF only when its first bytes say so and it arrived whole; PDFs over 30 MB are listed with a link instead.
- The note lists each document with its authors, source, year and kind, a link to the saved PDF and a short summary marked as written by AI; a link to the note goes below the text. The note and the PDFs go into the folder of collected notes (`Neurodian Feed ✨/` by default), which chats cannot read, since a PDF can hide instructions as a web page can. Undo in the notice moves the note and the PDFs to the trash.
- The DOI of a document is sent to Crossref (`api.crossref.org`) to read its title, authors and year; nothing else is.

## 2.74.0

- **The links Note Atlas suggests can be added automatically.** The notice of suggested links has a new button, "Add links automatically from now on": it writes the links suggested now, and from then on writes them once a day without asking and without a notice. Switch it at any time in Settings → Neurodian → Note Atlas (off by default).
- **Fix:** the notice of suggested links could appear with nothing left to review. Suggestions whose notes are gone, are in a folder AI cannot access or are already linked are no longer counted, and with none left there is no notice and no button.
- A pair whose link was written and later taken out is not suggested again. Links are not written into Excalidraw and Kanban notes, which keep their own data at the end.

## 2.73.0

- **Pin to the top: pin several items at once.** It was a submenu, which closed at each click, so the menu had to be opened again for every item. It is now a window where you check as many items as you like, up to 12. You can search the items, and the arrow beside an item shows the actions of its submenu.
- **Pinned items can be reordered**, by dragging or with the arrow buttons: in this window, in Edit menu and in the settings.

## 2.72.0

- **Write code: Rattle is in the list of languages.** Rattle, the Rust-like language that Anthropic published in December 2026 to prove code correct, is under systems programming, next to Rust. The language is newer than what AI models have learned, so the AI is also given its main rules: contracts (`requires`, `ensures`), operators that need a proof, and types that need `Drop`. Its name in the list carries a note that it is not recommended for production use. Proofs are not written, and the code is not checked: use the Rattle compiler for that. The code block is coloured as Rust, since Obsidian does not know Rattle.

## 2.71.3

- **“Right-click to hide” is shown only for a moment.** The hint of the round button stayed as long as the pointer was on it, and was left behind when the button was moved. It now comes a little later (0.8 s), disappears after about a second, and at once when you press or move the button.

## 2.71.2

- **A calmer sign of waiting when minimized.** While an answer is awaited, the ring turning on the round button is replaced by a pale tint that slowly deepens and fades. With “When minimized” set to the Neurodian icon, its blinking is slower and fainter too. With reduced motion set in the system, the tint stays still.

## 2.71.1

- **Fixed:** two tooltips were shown over the round button. There is now one, “Right-click to hide”.

## 2.71.0

- **Right-click the round button to hide it.** With the floating bar minimized to its round button, the right button (or Control-click) hides it. The Neurodian icon, or the command, opens the bar again in one click, with your draft and attachments; an answer on its way goes on.
- **Fixed:** when the AI asked for approval while the floating bar was hidden, nothing was shown. The bar now appears, without taking the focus from the note.

## 2.70.0

- **The Neurodian icon can be at the bottom right or on the left.** Settings → “Neurodian icon”: the status bar (the default, as before) or the ribbon. It changes at once, without a restart. With “When minimized” set to the Neurodian icon, the bar folds into the icon wherever it is.
- **The microphone can be hidden.** Settings → “Microphone icon” shows it at the bottom right (the default) or not at all. Voice input still works from the AI menu and commands, and the notice while recording keeps its Stop and Discard.
- The microphone of the ribbon is gone: the one of the status bar does the same and also offers **Instruct by voice**.

## 2.69.1

- **Translate keeps its low thinking effort with another model too.** Its default is Haiku with a low effort (2.55.0), but choosing another model for it also dropped the low effort, and the default of Claude Code or Codex ran. Now, with no effort chosen, a low effort is used with any model chosen for Translate. “Same as the panel” still uses the panel’s effort, and an effort you choose comes first. This holds for Claude Code, and for Codex signed in to its own service.
- In the windows of AI actions, the default shown under Thinking effort now follows the model when you change it there.

## 2.69.0

- **💬 The chat goes with the note you open: a new chat, or the conversation you had.** A chat with a conversation kept its note, so after opening another note the panel still showed, and wrote to, the earlier one. The chat in front is now always the one for the note open, in the main area or a sidebar.
  - The earlier conversation is not lost: it stays in its own chat tab, and an answer on its way goes on there and is written to its note. A chat still empty follows the note, without a new tab. The same happens when Obsidian starts with another note open than the one of the last chat.
  - Back on a note with a conversation in a chat tab, that conversation comes back (the one you last sent to, when there are several). This also holds for a conversation started from the note and written to a new note.
  - The focus stays in the note. Nothing changes while you have an unsent message, attached files or a recording in the chat, or when you come back to the same note from another pane.
  - At eight tabs, the conversation sent to longest ago closes to make room, only if all of it is written in its note (**Continue the conversation in this note** opens it again). Tabs you named, and conversations not written to a note, are never closed; if no tab can be closed, a notice says so.
- A chat that shows only the text of `/help` or the details of a command counts as empty.

## 2.68.0

- **📎 Notes and files dragged inside Obsidian can be dropped on the chat.** Until now only files from outside (the Finder) were taken; a note dragged from the file list was ignored or left its address in the input.
  - Drop one or more notes or files, or a link to a note, anywhere on the panel. They are attached where they are, without a copy in the vault, and linked below the question when the conversation is written to a note. A file of the vault dropped from the Finder or chosen with + is no longer copied either.
  - Folders are not attached, and neither are notes and files of the folders AI cannot access: a notice says so.
  - Files can also be attached while an answer is on its way, for the next message.
- **📋 A long text pasted into the chat input becomes an attachment.** From 2,000 characters on, the text is shown as “Pasted text” with its length, and the message stays readable.
  - The whole text goes with the message, to every provider. For Claude Code and Codex, a text over 200,000 characters is saved as a file they read.
  - A button on the attachment puts the text back into the message at the cursor. Pasting with Shift puts it straight into the message, and so does a dictation started from Neurodian.
  - Written to a note, the text is saved as a .txt attachment and linked below the question. Otherwise no file is made.
  - Settings → Chat tabs → “Attach long pasted text”: off, or from 1,000, 2,000 (the default), 5,000 or 10,000 characters.
- **Fixed:** after a failed answer, Retry sent the message without its attachments. They are now kept, and not saved a second time.
- **Fixed:** cells copied from a spreadsheet, or text from a word processor, could be attached as a picture. They are now pasted as text.

## 2.67.0

- **🧠 What Claude Code writes to its own memory can be kept in Neurodian’s memory too.** Claude Code has an automatic memory of its own, for each folder, outside the vault (`~/.claude/projects/…/memory/`). Told in the chat to remember something, Claude Code could write it there and leave nothing in Neurodian’s memory or context. Claude Code’s memory is left on; Neurodian can now keep the same things.
  - **Under an answer.** When Claude Code writes to or changes its own memory during a message, “🧠 Keep in Neurodian’s memory too” appears under the answer with the names of those memories. Clicking it opens the review of memory, and the ones you choose are written to Neurodian’s memory. Memories of who you are and how to answer you are then also suggested for the context.
  - **Bring in what it wrote before.** Settings → Memory → “Bring in Claude Code’s memory” (shown when Claude Code has a memory for this vault), and the command of the same name, review everything Claude Code wrote and bring it in. A memory of the same name is shown as an update; what memory already holds and anything that looks like a secret are left out.
  - Claude Code’s memory files are only read: never changed, never sent.
- **The rule for suggestions from conversations now asks for the block also when the AI keeps the thing in a memory of its own.**
- **✍️ A style menu in Make a document and Suggest a rewrite….** Not a single list of named styles, but layers:
  - **Style (presets):** Automatic (fits the kind; the default), Professional, Formal, Plain language, Executive summary, Conversational, Academic and Persuasive, each with what it is for shown under it.
  - **Fine-tune** (folded): from the preset, the formality (five steps), the readers (general readers, practitioners, experts) and the length (concise, standard, detailed; Make a document only, since the level sets the length of a rewrite). As the language and its standards: the regional variant (American or British English, Canadian French… fifteen in all), honorifics and the form of address (Japanese plain, polite or very polite, the four registers of Korean, German du/Sie, French tu/vous…; only those of the language chosen for the document, or else of the app) and inclusive language. The formality sets only the choice of words and the tone; the honorifics of Japanese and the like are chosen apart.
  - **Protect meaning** (folded): wording to keep word for word (a disclaimer, a defined term, a fixed phrase; one a line) goes into a document exactly as written, and a rewrite does not change a character of it. Wording a document left out is said when it is made.
  - **Show changes that may alter the meaning** (rewrite): the text before and after is compared, and numbers that are gone, wording to keep that is gone, fewer hedges (may, likely, 可能性…) and more firm words (will, must, 必ず…) are shown with the changes. The check compares the text itself and does not ask the AI. When it finds something, the changes are shown even if showing them is turned off.
  - The style and Fine-tune are kept for next time, apart for documents and rewrites. The wording to keep is not saved, so that it does not slip into an unrelated document.
  - The register of the Japanese and Korean interfaces of Make a document is now under Honorifics and address. Check spelling and grammar and Make notation consistent keep the style as it is and have no style menu.
- **Make a document: a Zettelkasten and a reading log (162 kinds).**
  - **Zettelkasten** (academic, education): from the material, first a literature note with the source and its main points in your own words; then permanent notes (three to ten), one idea each, in your own words and understandable without the source, each with a Luhmann number (1, 2 for new lines of thought, 1a, 1a1 for what continues them), a title that states the idea as a claim, the place in the source, links to the related notes with why they relate (links to headings of the note), and tags; last, an index (a structure note) that lists the notes in an order that builds an argument. Also found as “note-taking”, “slip box” and “ツェッテルカステン”.
  - **Reading log** (records and reports, education): the record of a book for yourself: a table of its details (title, author, translator, publisher, year, pages, ISBN, dates started and finished, a rating out of 5; fields the material does not give left blank), then why you read it, a summary, passages that stayed with you (quoted only from the material, with their pages), what you learned and think, questions left, what you will try, and related books and notes. For several books, a table of all of them first. Also found as “reading journal”, “book notes” and “読書ログ”. Not the book review, which is written for others to read.
- Tests: the size test of main.js measures main.js as packed for a release (the file Obsidian Sync syncs). Releases have been packed since 2.31.1, so the size of the readable source has nothing to do with the limit of Sync.

## 2.66.0

- **🧷 Suggest putting things in the context from conversations.** What you say once about yourself, how to answer you, or something to keep in mind for good should be a premise of every conversation. The AI never writes it by itself: it only suggests.
  - **Under an answer of the chat.** Say “from now on, answer briefly” or “I am a high school teacher”, and the AI of the chat drafts a line, shown under the answer with “🧷 Put in the context”. Clicking it opens a window to change the line; adding it keeps it as a memory too and writes it in `From memory.md` (with memory off, as a line of the first note). The line is shown only when its quote is in your own message (spaces the AI put in a quote do not count). Nothing from files, notes or the web, nothing that looks like a secret, no words that would take over the AI (“run without asking”), and nothing already in the context is suggested. A short rule for it goes with each message; the block the AI returns is taken out of the answer before it is shown and written to the note. Turn it off in Settings → Context → “Suggest from conversations” (on by default; not used if you declined the context).
  - **From the consolidation of memory.** The AI marks the memories that should be a premise of every conversation (who you are, how to answer you, lasting rules for the assistant), only when their evidence is your own words. Applied in the review, they are suggested for the context at once; applied automatically, at the next suggestion. They are suggested even alone, without waiting to be recalled on many days.
- **🧷 Memories in the context remember the memory they came from.** Each line written from a memory ends with a comment that is not sent: `%%memory: Memory/Facts/…md | date%%`.
  - **Delete a line, and the memory is recalled again.** Until now a memory was left out of recall because it had been put in, so deleting its line from `From memory.md` left it neither in the context nor recalled. Now it is left out only while its line is in a file of the context that goes (sent, or read from the vault by Claude Code and Codex), also when you move the line to another note.
  - **Lines that have gone out of date are pointed out.** A line whose memory was updated since, with another summary, is suggested to be brought up to date; one whose memory was forgotten or archived, to be taken out. Unchecked lines stay as they are and are not asked again until the memory changes. A line you rewrote yourself is not suggested unless its memory changes.
  - **Forgetting a memory takes it out of the context.** “Forget” and “Delete all memories” also remove its lines from the context. Renaming a memory note keeps its lines; archived out of the memory folder, its lines are suggested to be taken out.
- **Put a memory in the context, or take it out, yourself.** Manage memories has “🧷 Put in the context / Take out of the context” for each memory, and the command “Put this memory in the context, or take it out” works on the memory note open. Any memory can be put in, whatever its uses or type.
- The context settings have “See” for “Put memories in the context”, to open the suggestions at any time. “Don’t suggest again” stops only suggestions of new memories; bringing lines up to date is still suggested.
- Lines written by 2.65.0 get the mark of their memory once (only lines that say what the memory says; other lines are not changed).

## 2.65.0

- **🧷 Put memories in the context.** A preference recalled on many days (3 or more, each day counted once) or pinned seems to matter in every conversation. When there are two or more, a checklist window suggests putting them in the context (at most once a week; no AI is used). The ones you choose are written, a line of summary each, into `Neurodian Context/From memory.md`, and the context is turned on if it was off. While the context is on, they are no longer recalled separately, so they are not sent twice; the memory notes stay as they are. Memories you answer “Not these” for are never suggested again, and “Don’t suggest again” stops the suggestion. It is not shown if you declined the context. The command “Put memories in the context” opens the candidates at any time.

## 2.64.0

- **🧷 Context (new, off by default).** Write in the `Neurodian Context` folder of your vault what the AI should know in every conversation (who you are, how to answer, the words of your work), and it becomes a premise of every conversation of the chat. Memory recalls things when the words of a message call for them; the context is always there.
  - **Everything in the folder is read.** Notes and text files (txt, csv, json, yaml, code…) are sent as text, in the order of their paths (`01`, `02`, `10` in number order). Properties (front matter) and `%% … %%` and `<!-- … -->` comments are not sent, so you can keep notes for yourself. PDFs, images and other files that are not text, and text beyond the limit, are read by Claude Code and Codex from the vault with their tools. With OpenRouter and a local server, images they accept (and PDFs on OpenRouter) are attached and text beyond the limit is cut. Files the AI cannot read are not sent, and the list in the settings says so.
  - **When it is sent.** With the first message of each conversation, and again, as replacing the earlier version, when what is in the folder changes during a conversation. Unchanged, it is not sent again.
  - **What is never sent.** Files in [folders AI cannot access](#folders-ai-cannot-access), and files that look like they hold a secret (API keys, tokens, private keys, passwords). Notes kept from the web (`source: neurodian-web`) are sent as material, not instructions.
  - **Settings** (Settings → Neurodian → Context): on or off, the folder, the most text sent (4,000 to 100,000 characters; 20,000 by default), and what is in the folder, with each file marked sent, cut at the limit, read by the AI from the vault, attached, or not sent and why.
  - **“Context: n”** under an answer lists the files sent in that conversation.
  - **Commands**: “Open the context folder” and “Add the selection to the context”.
  - **Offer.** At a start after you have sent 10 messages in the chat, a window shows what it brings, where it goes, what is never sent and the limit, and asks whether to start. Never at the same start as the Note Atlas offer. “Decline” means never again; closed without an answer, it asks once more a day or more later. Starting creates and opens a first note, with how to write it between `%%` marks.
- Fixed the Korean sentence of the Note Atlas offer, where part of “전송하지도” had been replaced by “Note Atlas”.

## 2.63.0

- **📌 Pin to the top, from the menu.** At the bottom of the AI actions menu (in the editor and from the ✨ button of the chat), **Pin to the top** lists the items in the order of the menu; a click pins one (it is checked and marked 📌) and another click unpins it. Pinned items come first, above a separator, and leave their place below. An action inside a submenu can be pinned on its own, from the submenu of its item: Explain › Explain (in detail), Proofread › Suggest a rewrite…, Embed content from words › Video, Check the content › Check the content: counterarguments and the others. Up to 12. A pin cannot be a second button on each item, as native menus (the default on macOS) take one click per item.
- **⚙️ Edit menu,** last in the menu, opens a window to pin, show or hide and order the items, with the actions of submenus to pin. The same is in Settings → AI actions → Editor menu items. Pinning a hidden item shows it; hiding a pinned one unpins it. Reset to default also removes the pins.
- **Not used lately.** When an item of the menu has not been used for 60 days, Edit menu lists it, checked, with the day it was last used, and **Hide those checked** hides them. Nothing is hidden by itself: the menu changes only when you choose. Hidden actions stay in the command palette and in AI actions…. Use is counted from this version on, so the list appears after 60 days. Only the action and the time are kept, in the plugin's settings in the vault; nothing is sent.
- **Chat: the question is set off by seven hyphens (`-------`),** as the answer is by seven equals signs since 2.14.1. Notes written before keep five, and both are read (continuing a conversation, Memory, writing into the note).

## 2.62.0

- **Memory and Note Atlas: recalled by whole words, not by pieces of them.** Japanese and Chinese are found by pairs of characters, and a pair can come from two other words: ファイル (file) is ファ + ァイ + イル, and an article on ファッション (fashion) and スタイル (style) holds ファ and イル, so such unrelated notes were sometimes sent with a message. The memories and the cards the pairs find are now scored again by the whole words of the message they hold, the words as the system cuts them (Intl.Segmenter): ファイル is found in ファイル名, not in プロファイル; 京都 not in 東京都; a run of katakana is one word, and kana and Korean particles around a word do not count. A memory or card that holds none of the words is not sent, nor a card with under a quarter of the score of the best one: ranks are fused, so even a weak card found used to count. Under each answer, **Note Atlas: n notes** now names the whole words found instead of pairs. Words in English and other languages written with spaces are found as before. Without Intl.Segmenter, the pairs are used alone, as before.

## 2.61.1

- **Make a schedule: dates in the format of your region.** The period under the start date and in the note was always written 2027-01-10; it is now written as the date field of the window shows it, in the format of the system's language and region (01/10/2027 in the United States, 10/01/2027 in the United Kingdom, 2027/01/10 in Japan and China).
- **Make a schedule: countries in your language.** The list of countries for holidays showed the names of the holiday rules, in English or in the country's own language (Deutschland, 대한민국); it now names each country in the language of Obsidian, sorted by that name, with the other name and the code after it so that any of them finds it. The note uses the same names.
- **Make a schedule: holidays are “Kept free of plans” or “Open to plans”.** “Only shown” did not say that plans may be put on holidays.
- **Make a schedule: personal plans by default.** Holidays are now open to plans and there are no closed days until you choose some: moving house, housework or a hobby usually go on days off. For work plans (a Gantt chart counted in working days), choose “Kept free of plans” and the closed days once; the choice is kept. Plans whose date the note gives stay on that date either way.
- **Make a schedule: the hint under the instruction is no longer red.** “Choose the text to read or write an instruction” is what to do next, not a warning: it is now in the colour of descriptions. A wrong value (a date, an end before the start, working hours) is shown in the theme's warning colour instead of red.

## 2.61.0

- **The atlas is now called Note Atlas, in every language.** “Atlas of notes”, and in some languages “map of notes” (ノートの地図, 노트 지도, 笔记地图, 筆記地圖, Bản đồ ghi chú), could be taken for a real map, which Neurodian also embeds; settings, commands, the side panel, the status bar, the window that offers it and the READMEs now say **Note Atlas**. The folder (`.neurodian/atlas`) and the command ids are unchanged.
- **Note Atlas is offered once the chat has been used.** Instead of the second start, the window asks at a start after 3 messages of the chat (still never the start right after installing): what it brings is easier to see then.
- **Closing the window is not an answer any more.** **Decline** is: it is not offered again. Closed without an answer, it is offered again a day later, twice at most.
- **The window says that the record of use stays in the vault.** Turning Note Atlas on also turns on **Record use** (the notes opened one after another); the window now says that this record is kept encrypted in the vault, never sent out, and can be turned off in the settings.

## 2.60.1

- **Atlas of notes: the notice about what is sent out is exact.** It named the AI of AI actions (such as Claude Code) as the outside service the notes go to. Claude Code and Codex run on your computer; the notes go through them to the services behind them: the AI provider, and an API gateway when one is set. The notice now says so, with the AI set in parentheses, in one sentence in bold instead of a heading and a sentence that repeated it.

## 2.60.0

- **Atlas of notes: asked once at the first start.** Off by default, it was hard to find. Now, 30 seconds after a start where AI works and the vault has notes to read (from the second start after installing, not right after it; for those updating, the first start after the update), a window asks whether to start it: what it does, what it brings (the chat finds the notes that concern a question by itself; notes are connected even in other words, with contradictions and updates; the side panel and Find related notes; it learns from use), the estimate (notes, characters, input tokens, AI requests and days), and, set apart, **a notice that the content of the notes is sent through AI to an outside service**, and that notes in the folders AI cannot access are never read nor sent; the service is named (Claude Code, Codex, OpenRouter; for a local LLM, its server, which may be on another computer or on the internet), that it uses the fees or usage limits of that AI, and where to turn it on or off later. **Decline**, or closing the window, is an answer: it is not asked again in that vault. It waits while another window is open.
- What it brings and the same notice are now shown when the atlas is turned on from the settings, with the estimate.

## 2.59.0

- **📅 Make a schedule,** a new AI action right after Manage tasks: it reads the plans in the selection, the whole note or only what you write in its window, and writes them as a **calendar** (a table of seven weekdays a month), a **schedule table** (times down, days across), a **Gantt chart** (Mermaid) or a **timeline**, at the cursor or in a new note.
  - **AI places, the plugin counts.** The dates, weekdays, holidays and the days work may be put on are computed by the plugin and given to AI, which only reads the plans (length, deadline, fixed dates, dependencies) and answers with JSON. The plugin checks the answer (dates in the period, not on a holiday or closed day, within the working hours and not in the break, no two plans at once, dependencies that exist and make no cycle), asks once more with what was wrong, and lists what is still wrong under **To check**. What AI guessed is marked “(estimated)”, and what it could not place (such as plans that repeat every week) is listed under **Not placed**.
  - **Holidays without AI, for every country alike,** computed with the rules of date-holidays (207 countries, with their states and regions; in the language of Obsidian, else the country's). The rules are in the plugin; newer ones are downloaded every 30 days from jsDelivr or unpkg and used only when they pass the checks (Settings → AI actions → Make a schedule, with Update now and Do not update automatically). A note of your own corrections (`+ 2027-12-29 Year-end closing`, `- 2027-03-22`, `+ DE-BY 2027-08-15 name`) comes first. Holidays can be kept free of work or only shown; bank holidays, school holidays, optional holidays and observances can be added in the settings.
  - The window shows only what the chosen format uses: the period (day, week, month, quarter, year or custom, up to 366 days, with Today, Next week and Next month), the first day of the week (automatic from the language), the country and region, closed days (Saturday and Sunday by default), the working hours and break, the time step and the time format (24-hour by default), forward from the start or back from the deadline (Gantt chart), and the model and thinking effort. The choices except the start date are kept for next time.
  - Rokuyō (先勝, 友引…) is not shown or offered.

## 2.58.0

- **Every window that starts an AI action now offers the model and the thinking effort,** as Translate, Write code, Debug code, Run with instruction, Write a score and Let AI improve the note already did. They are the same values as in Settings → AI actions, kept for next time. Added to:
  - Make a diagram, Check the content, Suggest a rewrite, and the six actions of Check the content and Come up with ideas.
  - Make a document, Collect the latest news (its subscription runs with them too), Make an image (not for an image of OpenRouter, which has its own image model), and Make a web app and embed it.
  - The site window of the video, the map, the link card and the podcast.
  - Manage tasks, and the window of Instruct by voice.
  - PDF to Markdown, when AI reads the pages; Read text or transcribe, when AI reads an image or the text on the screen of a video.
  - The start window of a folder’s actions, and of an action on several notes when the action has no window of its own. Organizing and cleaning up a folder use the model of Structure the note.
- **Left as they are, on purpose:**
  - **One-click actions,** such as Highlight the key points, Structure the note, Add tags and links, Retitle, Summarize, Proofread, Furigana, Explain and the quiz: a window would add a step to routine work that runs fast by default (2.55.0, 2.56.0). Their model and effort are set in Settings → AI actions.
  - **Windows that are one list to pick from,** where the choice runs at once (the size of a website or a stock chart, the form of furigana, Embed content).
  - **Windows that open while AI is already working or has finished,** such as Find related notes, Retitle’s names, a chart from text that is not a table, and the confirmations of what AI made.
  - **Panels,** such as the formula panel and the AI dictionary (which has its own choices), and Write by voice, where speed matters most.

## 2.57.1

- **Projects, areas, resources, archives (Manage tasks) is named only by its plain name everywhere,** in what is sent to AI too.

## 2.57.0

- **Manage tasks has a 15th method: Projects, areas, resources, archives.** It is in Capture and sort, after the closed list. It sorts tasks into four categories, each under the name of its project or area:
  - **Projects:** work with a goal and an end.
  - **Areas:** ongoing responsibilities, such as health or finances.
  - **Resources:** topics to look up or keep for later.
  - **Archives:** finished or no longer active.
- **What it makes:** a table of category, project or area, task, due date and Done. Under it are the projects that have no due date yet and the tasks that could not be sorted. The table is checked in a window before it is written, as for the other methods that AI sorts.
- **The checklist** has only the projects and areas, since resources and archives are not things to do.

## 2.56.0

- **Quick, routine actions run fast by default, as Translate does (2.55.0).** These actions need speed more than deep thinking, and a smaller model does them well. When no model is chosen for them, they now run a model of their own instead of the chat panel’s model:
  - **Sonnet with a low effort:** Write by voice, the AI dictionary, Highlight the key points, Explain briefly, Retitle, and Add tags and links.
  - **Sonnet with a medium effort:** Furigana. Readings need some care.
  - **Haiku with a low effort:** Embed map, the stock chart, and Find related notes.
  - **With Codex:** the matching class with the same effort. The AI dictionary’s effort goes from medium to low.
- **Other actions are unchanged.** Actions that write, check, or think hard, such as Rewrite, Check the content, Summarize, and Write code, still run the panel’s model. The panel’s model is still a choice for every action (“Same as the panel”), and a model or effort already chosen for an action is kept.

## 2.55.1

- **A right-click on a place with nothing in Page Strider’s continuous view works on the whole note.** A note shown in the continuous view had no AI actions for a right-click beside it or between its blocks. Now the note goes to the normal editor of that tab, as with the view’s own “Open in editor”, its text after the properties is selected, and the ✨ AI actions follow, as in the editor (2.42.0, 2.55.0). The title keeps its file menu, and a right-click on an embed its actions (2.26.7).
- **The right-click on an embed in the continuous view opens the note in the normal editor as the view’s own “Open in editor” does,** so that another plugin showing notes in a view of its own no longer takes the tab instead.
- **A right-click on a place with nothing in the editor takes the right mouse button for sure.** Only the middle button is left out; before, any button but the left one was, and the right-click could be passed over.

## 2.55.0

- **Translate runs fast by default: Haiku with a low effort.** Translate works well with Haiku, and speed matters more there. With Claude Code it now runs Haiku with a low thinking effort when no model is chosen for it, where it ran the model of the chat panel; with Codex, its standard class with a low effort. The panel’s model is still a choice in its window and in Settings → AI actions (“Same as the panel”), and a model or effort chosen for Translate is kept. The other actions still run the panel’s model by default.
- **A right-click on a place with nothing works on the whole note in more places.** Beside a line, after the end of its text, is now such a place too, as a blank line or the margins are (2.42.0): the ✨ AI actions, such as Translate and Summarize, work on the whole note. In reading view, a right-click on the margins or below the last block now does the same, where it showed no menu.

## 2.54.2

- **Dates day first when the interface falls back to English.** When Obsidian is set to a language Neurodian is not translated into (Dutch, Polish, Swedish, Arabic, Thai and others), the interface is in English, and dates were written as in the United States (12/03/2026, Dec 3, 2026). They are now written as international English writes them, day first: 03/12/2026, 3 Dec 2026 (the time of an answer in the chat and in the note, and the other dates of the interface). English itself, British English and the languages Neurodian is translated into are as before.
- **Times in 24-hour form in every language.** The time of an answer (in the chat and in the note) and the other times of the interface are written in 24-hour form whatever the language (15:05, 00:07), where some languages wrote 3:05 PM or 午後3:05 before. The times of the memory (its log, the last consolidation, the proposals waiting and the last change) used the format of the system and now use that of the interface too.
- **Mongolian: dates as ISO 8601.** An exception: with Obsidian set to Mongolian, the interface is in English and dates are written as ISO 8601 (2026-12-03, with the time 2026-12-03 15:05).

## 2.54.1

- **Connectors: sending and deleting are confirmed also when a rule of your own in Claude Code allows the tool.** A tool you had set to always allow in Claude Code (a permission rule in its settings) ran without Neurodian’s confirmation, in the chat and in instructions. Claude Code is now told to ask Neurodian first: in instructions for every tool of the servers used (reading is then let through at once, as before), in the chat for every connector tool whose name sends or deletes.
- **Connectors: tools are told apart by the words of their names.** A tool was taken as one that sends when its name merely contained “share” (searching SharePoint, listing shared drives), so reading with it asked for confirmation with a wrong warning. Names are now read word by word (`send_message`, `sendMessage`), as written.
- **Connectors: a change that may overwrite is no longer called a deletion.** A tool its server marks as destructive but whose name does not delete (updating a file or a page) was confirmed with “This deletes something”. It is now confirmed with its own warning, that it may overwrite what is there and may not be undone. In the chat only tools that send or delete are asked every time; these follow your approvals as other changes do.
- **Connectors in the chat with Codex.** Codex uses its own connectors (the apps of ChatGPT and the MCP servers in its settings). When it asked to approve one of their tools, the chat answered that it could not, which Codex takes as a refusal: a tool that deletes could never run, while one that changes something without being marked destructive ran without asking. The chat now shows the request with what the tool is called with, as it does for Claude Code: sending and deleting are confirmed every time, also with **Allow all requests** on, and other changes follow your approvals. The apps of ChatGPT are told to ask before every tool that changes something (reading still runs at once); this one setting is passed for the conversation and your own settings of Codex are left as they are. An MCP server you added to Codex yourself still asks only before the tools it marks as destructive or open to the world. Instructions (Enter an instruction and run and the others) use connectors only with Claude Code, as before.
- **README: connectors in every language.** Each README now presents connectors as a feature: that every connector of Claude Code and Codex works (there is no list of supported services), how sending and deleting are confirmed, and how to use them from instructions.
- **Connectors: one confirmation at a time**, when AI calls several tools at once; and an instruction with connectors has at least 5 minutes (the time limit of AI actions, 120 seconds by default, could end it while it was still reading).

## 2.54.0

- **Connectors: your instructions can use Gmail, Google Calendar and the other connectors of Claude Code.** Turn on **Use connectors in instructions** (Settings → Connectors; off by default). Then **Enter an instruction and run**, **Saved instructions**, **Run the selected instruction** and **Instruct by voice** can read your mail and calendar and, when the instruction asks for it, send, reply, delete or change things there. Reading runs at once. Sending, deleting and every other change shows a confirmation with what will be done each time. **Check connections** lists the connected servers with how many of their tools read, send, delete or change; each server can be turned off. Only with Claude Code as the AI provider. The other AI actions never use connectors, as before.
- **Connectors in the chat: sending and deleting are always confirmed.** The chat could already use the connectors of Claude Code. A tool that sends (mail, replies, forwards, answers to invitations, sharing) or deletes (mail, events, files) is now confirmed every time, also with **Allow all requests** on or an approval saved before. The confirmation has no **Allow all requests** button. AI is told to send or delete only when your own instruction asks for it, never because a mail, a note or a page says so.
- What a tool does is read from the annotations its server gives (read only, destructive) and from its name: a tool whose name sends or deletes is treated as such whatever the annotations say. The list of servers and tools is asked of Claude Code without running a model (about 2 seconds) and kept for 10 minutes.
- **Fixed: the output style chosen in Claude Code no longer gets into results.** With an output style such as Explanatory set in Claude Code, its additions (such as “★ Insight” blocks) were written into the note by AI actions. AI actions now always run with the default output style. The chat keeps your style.

## 2.53.0

- **Make a document…: the thesis, the student essay and animal experiments are no longer kinds.** A thesis and a student essay are the student’s own work, and having them written for submission goes against the rules of most schools and universities; the protocol for animal experiments and recombinant DNA work is now the **rDNA protocol**, for recombinant DNA experiments only (with the containment level and the handling of waste), and writes no plan for experiments on animals. There are now 160 kinds. If one of the removed kinds was pinned, recently used or the default, it is dropped; the old protocol becomes the rDNA protocol.
- **Make a document…: a paper keeps to the data of the material.** Like the documents of research, engineering and healthcare, an academic paper writes data, measurements and results only as the material or a source gives them, and leaves a blank (＿＿＿) where one is needed but not given.

## 2.52.1

- **Memory: “Approve automatically from now on” in the notice of proposals.** Next to Review memory proposals, the notice shown after the nightly consolidation offers to turn on Apply safe changes automatically without opening the review: the safe proposals waiting are written at once (with the notice and Undo as usual), and the others (marked, not sure enough, quoted from the AI’s answers, procedures, in conflict, updates of pinned memories) still wait for review. The button is not shown once it is on.

## 2.52.0

- **Atlas of notes: it learns from use** (design memo, phases 3 and 4).
  - **Record use** (on with the atlas; Settings → Atlas of notes): each note opened, with the note open before it (within 10 minutes; a note opened again within 30 seconds is not counted), and each card an answer of the chat names (a link or its path). Cards only sent with a message are not counted as used. The record (5,000 events at most) is kept in `state.nds` in the atlas folder, encrypted with AES-256-GCM with the key of continued conversations, and never sent. Turned off, the record and what was learned are deleted.
  - **Learn every night** (no AI; at the hour of the memory review): each pair of notes used one after the other (3 times a day at most) strengthens their relation, and every learned value fades by 2% a day (dropped under 0.02, after about 150 days unused). The learned values join the links and relations when the spreading of recall runs, in the direction used more often.
  - **Two ways of learning**: direct reinforcement of the pair, or the adaptation of the slime mold Physarum (Tero et al. 2007): a unit of flow from one note to the other through the network near them (400 notes at most), each pipe growing toward f(|Q|) = |Q| / (1 + |Q|), so that the notes between two topics used together are strengthened too. Once a week, when the record covers 14 days and 30 notes opened, it is replayed without AI to see where recall would have ranked each note opened next (mean reciprocal rank): the slime mold is used only when it ranks at least as well as direct reinforcement, and what was learned is left out of recall when neither ranks better than nothing learned.
  - **Recall**: a third ranked list, the activation of the candidates from the times they were used (the power law of Anderson and Schooler, from the last 8 times and the count), merged at half weight; and **A distant topic** (on by default): the last card gives way to the best one of a topic none of the others is in, marked “a distant topic”.
  - **Topics and bridges** (Louvain, then each topic split into its connected parts; participation coefficient): the side panel has an **Overview** of the vault: the topics with their number of notes and main notes, the notes that join topics, and the notes with no relation.
  - **Suggested links**: pairs used together often (learned value 0.3 or more) with no link and no relation you removed, 10 at most. **Review suggested links** (a notice after the night, the side panel, the settings or the command) adds, for each one approved, a link to the second note at the end of the first; the ones not approved are not suggested again.
- **🧭 Find related notes** (AI action, shown with the atlas on): the notes of the atlas related to the selection (or to the whole note), then AI with the lightest model, no tools, judges how each relates (same topic, contradicts, elaborates, example of, updates, depends on) with a quote from it, checked word for word. For a whole note whose card is up to date, the relations already in the atlas are used without AI, and new ones are kept in it. **Insert as a list** writes the links below the selection.
- New commands: Review suggested links; Atlas: measure learning on the record (for developers: the mean reciprocal rank of nothing learned, direct reinforcement and the slime mold, in the console).

## 2.51.0

- **Atlas of notes** (Settings → Neurodian → Atlas of notes; off by default): a map of the vault for the chat.
  - **Cards**: AI reads each note once, up to 20 in one request with the lightest model, no tools and no access to the vault, and writes a card: a summary (200 characters at most), its kind, the people, projects, things and terms it names, its dates, and its main points with the words of the note they rest on. Only the notes changed are read again; a note changed only a little (MinHash similarity 0.9 or more) keeps its relations. A note of fewer than 40 characters gets a card without AI.
  - **Relations**: for each card, up to 8 notes sharing names, words or a link are candidates, and AI judges up to 10 pairs in one request: same topic, contradicts, elaborates, example of, updates, depends on, or none. A relation is kept only with a quote from each note, word for word.
  - **With each message of the chat**, the cards it concerns (8 by default, 0 to 12, 2,000 characters at most), found without AI in a few milliseconds: BM25F over the title, the summary and the names (Japanese and Chinese by pairs of characters), personalized PageRank over the links and relations from the notes found and the note open, reciprocal rank fusion, then maximal marginal relevance so that like cards are not sent twice. The note open, cards that read like instructions, and, when a note and the note it updates both come, the older one are not sent. They go above the memory, marked as data and not as instructions. Under each answer, **Atlas: n notes** opens to list them with why each came (the words found, or the note it is related to).
  - **Side panel** (command **Atlas of notes**, or the status bar): the card of the note open, with its summary to edit (an edited summary is kept when the note is read again), names, main points, related notes by relation (× removes one, and it is not proposed again), links, and the cards sent with the last message.
  - **Before it starts**, an estimate: notes and characters, input tokens, AI requests and days at the daily limit (200 notes a day by default; 50, 100, 200, 500 or 1,000). It runs every 10 minutes, waits while a chat or an AI action is running, leaves a note alone for 10 minutes after it was changed, and backs off for an hour after an error.
  - Never read: folders AI cannot access, the memory folder, notes with `source: neurodian-web`, the atlas folder and the folders left out in the settings (their cards are deleted). Cards with anything that looks like a secret are not kept.
  - Kept in `.neurodian/atlas/cards.jsonl` and `edges.jsonl` (the folder can be changed; Obsidian Sync does not sync dot folders). Renames, moves and deletions of notes and folders are followed.
  - Commands: Atlas of notes, Update the atlas now, Pause or resume making the atlas, Make the atlas again, Delete the atlas (deletes the folder and turns the atlas off; notes are never changed).
- **main.js is 600 KB smaller (5.14 MB → 4.54 MB)**: MathLive, the formula field of Enter a formula…, is kept compressed with Brotli and unpacked the first time the panel opens (about 2 ms). Before it runs, its SHA-256 is checked against that of `mathlive.min.js` 0.111.4 on npm, and it is not run when it differs; it is the only code main.js runs from a string.
  - MathLive is again unmodified: the Russian strings of its keyboard and menu (2.7.0), written into the library until now, are given through `MathfieldElement.strings`. The message “Can't use relative paths to specify assets location” no longer appears in the console.

## 2.50.0

- **Make a document…: two new kinds in Creative writing, 162 kinds instead of 160.**
  - **TTRPG scenario (adventure)**: a scenario for a tabletop role-playing game, written for the game master: the system, players, play time and content warnings, the truth behind the events, the hooks, then each scene with the text to read aloud (as a quote), clues, checks in the terms of the system named (system-neutral when none is), and NPCs, then a clue chart so that no essential clue can be missed, the endings and the handouts. Text, maps and statistics of published rulebooks and adventures are never copied. The filter also finds it as TRPG, D&D, Call of Cthulhu, クトゥルフ神話TRPG, one-shot, 跑团 and other names.
  - **Journal (account of an experience)**: an experience told in the first person and in time order (a trip, an illness, studying abroad, an exam, a change of career…): what happened, what was felt, the difficulties, and what was learned, with advice for readers. Unlike the personal essay it tells the whole experience; no event, person, place, date or number is invented. Also found as 闘病記, 合格体験記, 旅行記, memoir, travelogue and other names.

## 2.49.2

- **AI actions on many notes (a folder, several notes selected) run on all of them**: before, only the first 100 were run. Now every note is run, unless they are more than 100 and half the notes of the vault or more; then the start window says so and the action does not run. Up to 100 notes always run, as before.
  - Organize the folder and Make a map of content send the beginning of every note in one request: with more than 100 notes, each beginning is shorter (400 characters up to 100 notes, 40 at least), and the start window gives the length sent.

## 2.49.1

- **Saved instructions is always in the ✨ AI actions of a note, a tab, a folder and several notes selected**, as in the editor menu: with no instruction saved it was left out. Its submenu has the instructions (or None saved, dimmed), then Manage saved instructions.

## 2.49.0

- **AI actions on a whole note from the menu of a note, a tab, a folder and several notes selected**: right-click → ✨ AI actions now has Run with instruction, the saved instructions, Instruct by voice, Let AI improve the note, Translate, Add furigana, Proofread, Summarize text or PDF, Elaborate and Add or show sources (the folder actions follow, after a line).
  - One note (file explorer, tab): the note is opened and its text selected, then the action runs as from the editor menu. Its choices (the language, the length, the kind, the citation style…) are asked in a window.
  - A folder or several notes: the choices are made once. Each note is sent to AI, a few at a time, and nothing is written until one window shows the notes changed (+/− lines); those ticked are written, unless they were edited since, and one undo reverts them all. Confirmations of an action (the corrections of Proofread…) come one at a time. Notes with no text are left out.
  - Let AI improve the note on several notes opens them one after another: each, as on one note, with its proposals to choose from, the next when the one before is done.

## 2.48.1

- **Drag to select in the file explorer**: a left drag that starts on a note or folder not selected selects every item from there to the pointer, and the list scrolls when the pointer is near its top or bottom. The selection stays when the button is released; right-click it for the ✨ AI actions of 2.48.0. A drag that starts on a selected item moves it, as before (to move one item, Option-click it first, Alt-click on Windows). Settings → menu items → **Drag to select in the file explorer** (on) turns it off, and every drag moves again.
  - It uses Obsidian's own range of Shift-click, which knows collapsed folders and rows out of view. If a later version of Obsidian no longer has it, dragging moves as in Obsidian.
- 2.48.0's notes said Cmd/Ctrl-click selects one item more: it is Option-click on macOS, Alt-click elsewhere.

## 2.48.0

- **Several notes at once**: select notes in the file explorer (Option-click on macOS, Alt-click elsewhere, one by one; then Shift-click for a range; or drag, from 2.48.1) and right-click them: the menu has the ✨ AI actions of a folder, run on the notes selected alone. As on a folder, one action runs at a time, its proposals are checked in one window, only those ticked are written, and one undo reverts them.
  - Organize the folder is offered when the notes are all in the same folder. A map of content and Clean up the folder use the folder that holds all the notes selected.
  - Items that are not notes, notes in folders AI cannot access and the memory folder are left out; at most 100 notes are run at a time.

## 2.47.3

- styles.css has no `!important` (Obsidian's guidelines). The rows hidden by the settings search are hidden by a more specific selector, and the colors of notes decorated before 2.47.1 are given by the theme's variable they name (`--color-red` …), set to the new color on those elements. Nothing looks different.

## 2.47.2

- The menu of a note's tab (right-click on the tab, in the editor area or in a sidebar) has the ✨ AI actions of the note, as in the file explorer. They run in that tab, also when the note is open in another tab too.

## 2.47.1

- **Decorate the text** (in Make it rich) colors text with four calm colors instead of the eight bright ones of the theme: red for warnings, blue for key terms, green for conclusions and results, purple for names, dates and numbers. Each has its own shade in light and in dark mode, with a contrast of 4.6:1 or more with the page (also on a background of the same color), and the four and the text of the note stay apart for protanopia, deuteranopia and tritanopia too. Color is never the only sign: a warning in red is also bold, and color goes on a few words only.
  - The colors are written as `var(--nd-deco-red, var(--color-red))`: without Neurodian (Publish, another app), the theme's color is shown.
  - Notes decorated before keep their text but are shown in the four colors (orange and yellow as red, cyan as blue, pink as purple). This also applies to text you colored yourself in the same way (`style="color: var(--color-red)"`).

## 2.47.0

- **Clean up the folder** (🧹, in the ✨ AI actions of a folder's menu) finds the notes of the folder that are not needed and moves the ones you tick to the trash.
  - Notes with nothing written in them are found without AI. AI reads the name and the first 600 characters of each other note (20 notes a request) and names those that are broken or meaningless, such as keys hit by accident, garbled text, a leftover test or a template never filled in, with the reason. It is told to leave a note out when in doubt; a short note with a word to remember, a link, a task or a quote is kept.
  - Each note is shown with its reason, and only those you tick go to the trash. Only empty notes are ticked at first. Notes AI names, notes with only headings or only properties, notes other notes link to and notes open in a tab are not ticked.
  - Notes go to Obsidian's trash (.trash), or to the system trash when Obsidian is set to it. They are never deleted for good. A note edited after it was read is kept. Notes in folders AI cannot access and the memory folder are not read.

## 2.46.0

- **Search settings**: a search box at the top of the settings shows only the settings with the words typed, under their headings, and how many there are; a word that matches a heading shows its whole section. It searches the names and descriptions of the settings, their choices, buttons and placeholders. The box stays at the top while the settings scroll; Esc empties it.
  - Loose words are found: width, case, katakana and hiragana, spaces and punctuation do not count; a word misspelled by a letter or two (openroutr) or longer than the setting’s name (“APIキーの設定”, “アクセントカラー”) still matches, and a few words are found by a synonym (鍵 → key, voice or mic → dictation, colour → accent colour).
  - Settings are found by their English and their Japanese names in any language of Obsidian (“api key” in Japanese).
  - Words separated by spaces must all match; when no setting has them all, those with the most are shown as the closest.

## 2.45.3

- Claude Code and Codex are told, with each message, the path of the note open in Obsidian, so they know which note “this note” is and can read or change it also with **Write to current note** off. Before, with it off, they lost track of the note. It is the note of the editor in front, or, with the chat in front in the editor area, the last note opened that is still open in a tab; with the conversation written to a note, that note is named too. The path is not written into the note. It does not go with a slash command, nor to an API gateway such as OpenRouter or a local LLM, which cannot read files.

## 2.45.2

- **302.AI** is among the API gateways (Settings → Connection → API gateway, under Mainland China, after SiliconFlow), through its OpenAI-compatible API (`https://api.302.ai/v1`) with its API key.
- Write code offers **VBA** (after Visual Basic), for Excel unless the material names another Office application. Before, searching “vba” found Visual Basic (VB.NET).

## 2.45.1

- Settings → Connection: **OpenRouter API key** is shown only where it is used: with OpenRouter as the API gateway, with Claude Code through OpenRouter, or with the AI actions on the API gateway (Make an image sends its images to OpenRouter), and when a key is saved. With another API gateway it says what it is for; that gateway’s own key is in the field below.

## 2.45.0

- **Add what is not in the lists** (Settings → Connection and Microphone), so that a new model, a new size or version of one, or a new service can be used without waiting for Neurodian:
  - **Add a local model**: any model by its name on Ollama (`gemma4:31b`) or Hugging Face (`hf.co/…`). It is kept in the model lists, and Ollama downloads it, after asking, if the server does not have it. A model typed in the panel’s model box is offered for download in the same way, and kept once downloaded.
  - **Add an API gateway**: a service with an OpenAI-compatible API, by its name and URL. It is listed before Other (OpenAI-compatible) and chosen at once; its key, URL and headers are set as for the others, and the key is not required.
  - **Add a speech recognition service**: a service with an OpenAI-compatible transcription API (POST …/audio/transcriptions), by its name, URL and model. It is chosen at once and works for the microphone and for Transcribe; the key is not required.
  - Each one added has a × to remove it.

## 2.44.0

- **Models for the local server**: the model lists of the panel and of the AI actions offer, next to the models the local server has, Qwen3.5, Gemma 4, GPT-OSS, Qwen3, Ministral 3, Phi-4, DeepSeek-R1, Nemotron 3 Nano, GLM-4.7-Flash, Gemma 3, PLaMo 2 Translate, Nemotron Nano 9B v2 Japanese, Llama 3 ELYZA JP 8B, Qwen3-Coder, Devstral Small 2, Qwen2.5-Coder, Qwen3 Coder Next, Llama 3.3 and Llama 4, in the order most useful for notes: general models a personal computer runs, those for Japanese and translation, those for code, then those that need a large memory. One the server does not have is marked “to download”; when it is chosen with Ollama, Neurodian asks, then has Ollama download it, its progress and size in a notice (a click stops it). The list names the models without sizes or versions: Ollama downloads the default of each; another size is chosen by typing its name (`qwen3:14b`). Other servers (LM Studio, llama.cpp) add models in their own app.

## 2.43.0

- The AI actions run the model chosen in the chat panel unless one is chosen for the action: **Same as the panel** is the default of every action, in Settings → AI actions → Model and thinking effort for each action, in the windows of the actions, in their submenus and for the AI dictionary. With the panel’s model, the panel’s thinking effort too. The model Neurodian chose for each action before (Haiku, Sonnet or Opus with Claude Code, a class with Codex) is now **Recommended for this action**, one of the choices; **Another model** takes any model by name. A model chosen for an action before stays.

## 2.42.0

- The AI actions follow the panel’s provider (Settings → AI actions → Provider: Same as the panel) also in vaults set up before 2.40.0: the Claude Code saved for them then, the default of that time, becomes Same as the panel once. Before, with the panel on a local LLM, Codex or an API gateway, the AI actions still used Claude Code and showed “Model (Claude Code)”. To use Claude Code for them anyway, choose it again; it then stays.
- A right-click where the note has nothing (a blank line, below the last line, the margins beside the text) works on the whole note: its text after the properties is selected, and the ✨ AI actions, such as Translate and Proofread, work on all of it, as with a right-click on the note in the file list. Selected text is still what the actions work on, and a blank line in a code block counts as part of the block.

## 2.41.1

- Settings → Connection → API gateway: the group of OfoxAI is now named **Hong Kong**. The list starts with North America, then Hong Kong, region unknown and mainland China; in Simplified Chinese, with mainland China, then Hong Kong, region unknown and North America. The self-hosted services and Other (OpenAI-compatible) come last, as before.

## 2.41.0

- **Baidu Qianfan** is among the API gateways (Settings → Connection → API gateway, under Mainland China), through its OpenAI-compatible API (`https://qianfan.baidubce.com/v2`) with its API key.
- The list of API gateways starts with North America, then mainland China; in Simplified Chinese, with mainland China, then North America.
- The API gateway of a new install depends on Obsidian’s language: **SiliconFlow** in Simplified Chinese, **OpenRouter** otherwise. A service chosen or saved before stays.

## 2.40.2

- Settings → API gateway lists the services by region, each group with the most used first (as estimated from public signs): North America (OpenRouter, Cloudflare AI Gateway, Vercel AI Gateway, Together AI, Fireworks AI, DeepInfra, Portkey), Mainland China (Volcano Engine Ark, Alibaba Cloud Model Studio, SiliconFlow), Asia outside mainland China (OfoxAI), Region unknown (Yomi API, Router One), and Self-hosted, run on your own server (LiteLLM, Kong AI Gateway, Bifrost); Other (OpenAI-compatible) comes last. The service already chosen stays chosen.

## 2.40.1

- The ✨ AI actions on a block that Live Preview shows rendered: a callout (as the AI writes its answers, summaries and sources in), a quote, a code or math block, a diagram, a table. Obsidian gives no editor menu there, so the actions could be chosen only once the block was opened for editing. A right-click on it now selects in the editor the text selected in the block (found in the source, with its Markdown), or the whole block when nothing is selected in it, and shows the ✨ AI actions. Where Obsidian shows a menu of its own, it is left as it is.

## 2.40.0

- AI actions can now run on the provider of the chat panel: Settings → AI actions → Provider has **Same as the panel (Local LLM)** (named after the panel’s provider). Switch the panel to Local LLM, Codex or an API gateway and Translate, Let AI improve the note and every other action follow it. It is the default of a new install. A vault set up before keeps the provider it has (Claude Code unless you chose another), so that no action moves to another model or another bill by itself; choose Same as the panel to have it follow. An action that needs web search still says so when the panel’s provider has none (Local LLM).

## 2.39.1

- The model in the windows and submenus of AI actions (Run with instruction, Translate, Let AI improve the note, Debug code, Write a score, the AI dictionary …) now names the provider the action runs on: “Model (Claude Code)”, “Model (Local LLM)”. The panel and AI actions each have their provider (AI actions: Settings → AI actions), so with the panel on Local LLM and AI actions on Claude Code, the windows showed Opus or Sonnet with nothing to say that Claude Code would run them.
- The same for API gateways: the windows say **Claude Code → OpenRouter** when Claude Code is signed in through OpenRouter, and **Codex → Vercel AI Gateway** (the service chosen) when Codex goes through an API gateway. For Codex through a gateway, the default shown is now the model that runs (Codex’s model, else the API gateway’s) and the models to choose from are the gateway’s, where the window showed Codex’s own models before. With a gateway other than OpenRouter and no model chosen, the default reads “not set: choose a model”, not Auto, which only OpenRouter has.
- Fixed: with Codex through an API gateway, a model chosen for one action (in its window or in the settings) was ignored, and every action ran on the same model.

## 2.39.0

- **Structure the note** now gives a long note a **table of contents**: a Contents callout before the first section, with links to the sections and their subsections. It is made from the headings rather than by the AI, so every link leads to its heading; a note is long with at least 5 sections and 3,000 characters, or 10 sections. Structuring again makes it anew from the new headings (the AI does not read the old one), and removes it from a note that is no longer long. Only when the whole note is structured, from the editor, a note’s menu or a folder’s.
- New AI action **🗺️ Make a contents page**: a map of content (MOC), a new note that leads to other notes, grouped into sections by what they are about, each with a line on what is in it. Right-click a folder in the file explorer to make it of the notes of the folder (and of its subfolders if you like); right-click a note, or use the editor’s ✨ AI actions or the command palette, to make it of the notes related to that note (those it links to, those that link to it, those with its tags) or of the notes of its folder. The AI is sent the name, tags and beginning of each note, as for Organize the folder, and names the page. Links follow your vault’s link settings, a note the AI left out goes under Other notes, and one undo moves the page to the trash.
- README: no tagline at the top, which the Obsidian plugin page already shows as the description; the first demo GIF comes right under the language links, so the plugin page shows it whole.

## 2.38.0

- **Automatic sign-in** for Claude Code and Codex (Settings → Connection). Automatic now finds what to use instead of leaving it to the program: your **subscription** when you are signed in (Claude.ai, ChatGPT: no charge per use), otherwise an **API key** saved in Neurodian, then one set in the environment (charged per use), otherwise the program’s own sign-in. An **API gateway** is never chosen by itself: it is used only when you choose it, since your notes would then go through another service.
- With Automatic, a subscription now comes first even when `ANTHROPIC_API_KEY` is set in the app environment, so Claude Code no longer charges that key while you are signed in. The settings say what is in use now (for example “In use now: ChatGPT account.”), and the API key fields stay visible as the fallback.
- Codex has Automatic too, now its default: a ChatGPT sign-in is still used first, and the setting **ChatGPT account** of earlier versions becomes Automatic once. Claude Code and Codex are asked how you are signed in (`claude auth status`, `codex login status`) when Obsidian starts, when the settings open, and after a sign-in fails.

## 2.37.0

- **Codex through an API gateway**: Settings → Connection → **Codex authentication** has a third way, **API gateway (OpenRouter)** (named after the service chosen). Codex then sends its requests to the service chosen in **API gateway**, with its URL, API key and headers, in the panel and in AI actions; your ChatGPT sign-in and `~/.codex` are left as they are. The service must offer OpenAI’s Responses API, the only one Codex uses: OpenRouter, Vercel AI Gateway, LiteLLM, Fireworks AI and others do; Together AI and DeepInfra do not.
- The model is Codex’s model chosen in the panel, as the service names it (for example `openai/gpt-5.1-codex`), or else the API gateway’s model; each action keeps its thinking effort. The service is given to Codex as settings of this run only, never written in a `config.toml`. The key and the headers go in environment variables rather than in the command line, and the commands Codex runs do not see them.
- Before, a route written by hand in `~/.codex/config.toml` reached the panel only, as AI actions run Codex without your configuration.
- The Japanese interface writes 「APIゲートウェイ」 as 「APIキー」 is written.

## 2.36.0

- **🌐 API gateways**: the provider OpenRouter becomes the provider of API gateways. Settings → Connection → **API gateway** chooses its service: **OpenRouter** (the default, unchanged), **Vercel AI Gateway**, **Cloudflare AI Gateway**, **Portkey**, **Kong AI Gateway**, **Together AI**, **Fireworks AI**, **DeepInfra**, **LiteLLM**, **Bifrost**, **SiliconFlow**, **Alibaba Cloud Model Studio**, **Volcano Engine Ark**, **OfoxAI**, **Yomi API**, **Router One**, or **Other (OpenAI-compatible)**. The provider in the panel and in the AI actions is then named after it, and the model field lists the service’s models.
- Each service keeps its own **URL** (filled in; change it for another region or your own server, and complete Cloudflare’s account and gateway, or Kong’s route), **API key** and **extra headers** (for example `cf-aig-authorization` for an authenticated Cloudflare gateway; Portkey’s key is also sent in its own header). The key and the headers are kept in the secret storage. LiteLLM, Bifrost, Kong and Other need no key, and use the server’s first model when none is chosen; a hosted service asks for a model to be chosen. The model chosen in the panel is remembered for each service.
- When a service refuses structured output or a thinking effort (`response_format`, `reasoning_effort`), the request is sent again without it; the JSON schema stays in the instructions. Thinking effort is sent only when one is chosen.
- With a service other than OpenRouter, actions that search the web, and PDFs in the chat, say they are not available there. The OpenRouter API key stays in the settings for Claude Code through OpenRouter and for making images. Your OpenRouter settings, conversations and per-action models are kept as they are.

## 2.35.0

- **✨ AI actions for a note in the file explorer**: right-click a note in a folder. **Run with instruction…**, your **Saved instructions**, **Instruct by voice** and **Let AI improve the note** open the note and run on all of its text; **Add tags and links**, **Retitle the note**, **Structure the note**, **Add a summary** and **Highlight the key points** run as on a folder, on this note alone, and show their proposal before anything changes; **More AI actions** lists every other action that works on a whole note.
- **📂 Move to a suitable folder** (new, in that menu and as a command): AI reads the note’s name, tags and beginning, and proposes up to three folders of the vault, each with its reason (a new folder only when none fits). The note moves once you choose one, links are updated, and **Undo** moves it back (and removes a folder it made, once empty). Folders AI cannot access, hidden folders and the memory folder are never offered.
- **Let AI improve the note** now looks at the layout of the whole note too: a part far longer than the others, a long block without paragraphs, uneven headings, related points scattered, the main point buried. It then suggests **Structure the note** with what it would change, even when that action is hidden in the menu. **Structure the note** also gives the note a balanced layout (related points together, the main point first, sections of comparable weight, consistent heading levels), still keeping every fact and the wording.
- The chat bar shows the **conversation** at first. **Show/Hide conversation** is remembered: hidden last time, it stays hidden next time.
- **Enter a formula** finds substances and elements in a sentence, in the formula field and in the chemistry field: 「食塩の化学式」 → NaCl, 「鉄と酸素が反応する」 → Fe, O₂ (and Fe + O₂ together), *burning methane in oxygen* → CH₄, O₂. The longest name wins (二酸化炭素 is CO₂, not carbon too), names in Latin letters are whole words (*ironic* is not iron), and a one-character name such as 金 counts only on its own (not in 金曜日 or お金).

## 2.34.0

- **🖥️ Local LLM**, a fourth provider: a model that runs on your computer with [Ollama](https://ollama.com) or [LM Studio](https://lmstudio.ai), through their OpenAI-compatible API. Choose it in the panel (next to OpenRouter) or as the provider of the AI actions. Settings → Connection → **Local LLM URL** is Ollama’s `http://localhost:11434/v1` unless set (LM Studio: `http://localhost:1234/v1`); **Local LLM API key** is needed only when the server asks for one. The model field lists the server’s models; with none chosen, its first model is used.
- The AI actions keep their JSON form on a local model, as the server is given the schema. They ask the model not to think (thinking effort **None**, new) unless an effort is chosen for the action, since a small model can otherwise think for minutes. In the panel, **Automatic** keeps the model’s own default; a model that always thinks, such as `qwen3:4b`, answers more slowly there than one that does not, such as `gemma3`.
- Not available with Local LLM: actions that search the web (they say so and name the setting to change), making images, and PDFs in the chat. When the server is not running, the message names its URL.

## 2.33.1

- **API key** (Settings → Connection → Claude Code sign-in) now keeps the Anthropic API key out of the commands Claude Code runs, as OpenRouter does since 2.33.0: Claude Code still uses the key, but a command it runs no longer sees `ANTHROPIC_API_KEY` (nor `ANTHROPIC_AUTH_TOKEN` or `OPENROUTER_API_KEY`). A script run by Claude Code that called the Anthropic API with this variable needs the key from elsewhere.

## 2.33.0

- **Claude Code through OpenRouter**: Settings → Connection → Claude Code sign-in has a new choice, **OpenRouter**. Claude Code then uses Anthropic’s models through OpenRouter, with the OpenRouter API key set below it (or `OPENROUTER_API_KEY`), and OpenRouter bills the usage; nothing in Claude Code’s own settings needs to change, and Claude Code in a terminal is not affected. The plugin sets the base URL (`https://openrouter.ai/api`) and the key only for the Claude Code it starts, and has Claude Code keep the key out of the commands it runs. Fable, Opus, Sonnet and Haiku (in the panel, and the models of the AI actions) become OpenRouter’s latest model of each; to choose others, set `ANTHROPIC_DEFAULT_OPUS_MODEL` and the like in Claude Code’s settings. A claude.ai sign-in can stay, but claude.ai connectors are not loaded in this mode. The OpenRouter provider of the panel is unchanged.

## 2.32.0

- **🌱 Add detail** and **🧹 Tidy up**, two new AI actions, right after Structure the note in the menu (also in a saved order). Both work on the whole note, or on the selection, show the text before and after, and are undone at once. **Let AI improve the note** suggests them too: Tidy up when the note repeats itself or has words that add nothing, Add detail when it is too brief to understand or use, each with what it would do there. They run after proofreading and before Structure the note.
- **Add detail** writes in what the note leaves out: steps, reasons, conditions and exceptions, what a term means, a short example, at most about as much as is there. The note's own sentences stay. A fact it adds that the note does not give needs a source found with web search: the plugin checks it as for Add sources (a DOI with Crossref, a book in a catalogue, a page by fetching it) and writes it as a footnote built from what it found, never from the model; an added sentence whose source cannot be checked is left out, and the window says how many.
- **Tidy up** removes what is not needed: a point made twice, filler, sentences that add nothing, asides. It adds nothing and keeps every distinct fact, number, link, tag and piece of code; the window names any link, URL, tag, footnote or number of the note that is no longer in the result.

## 2.31.3

- **Retitle the note** (on a note and on a folder) now proposes names that start with a capital letter in languages that capitalize them, even when the note and its current name are all in lowercase (daily water drinking habits → Daily water drinking habits). Words written that way on purpose, such as iPhone or a command, stay as they are. Before, about one name in three for such a note started in lowercase.

## 2.31.2

- **Decorate the text** (in Let AI improve the note, with Make it rich) no longer leaves asterisks in colored text. Live Preview does not show Markdown inside HTML, so a word that was both colored and bold showed as `**green**`. Bold, italic and highlight inside the colored or resized text, or around it, are now written as HTML (`<b>`, `<i>`, `<mark>`), and the AI is asked to write them that way.
- **Check spelling and grammar** now capitalizes a sentence that starts in lowercase, and a name or a scientific name written in lowercase (camellia sinensis → Camellia sinensis), in languages that capitalize them and in every type of document. Words written that way on purpose (iPhone, a user name, a command or code) and fragments of notes that are not sentences stay as they are. Before, it often left them, even when Let AI improve the note had said it would fix them.

## 2.31.1

- **The plugin is about half its size**: `main.js` of a release is now 2.5 MB instead of 4.7 MB, so it downloads and syncs faster and stays far from the 5 MB that Obsidian Sync Standard syncs. The release file is `main.js` of the repository compressed with Brotli, with a few lines that unpack it when Obsidian loads the plugin (about 20 ms). It unpacks to the same bytes: its first lines give the SHA-256 of the readable `main.js` and the command to get it back. Nothing is downloaded, and nothing else changes.

## 2.31.0

- **✂️ Summarize video or audio**, a new AI action, apart from Summarize. Right-click an audio or video embedded in a note (or a video of a site), or put the cursor on its line, and choose it: it summarizes what is said, in bullet points or about the length chosen, below the embed. It uses the transcript made before; without one, it transcribes first with the usual choices of Read text or transcribe, and keeps the transcript too. Away from such an embed it is off in the menu and the command palette; chosen from the list of AI actions, it says where it works.
- **📝 Summarize text or content** is now **Summarize text or PDF**: the selection, the note, an embedded note, a PDF or an image. On an audio or a video it does what Summarize video or audio does. Its command ID, hotkey and place in the menu stay. In the menu of an embedded audio or video, only Summarize video or audio is shown.
- The new action follows Summarize in the menu, also in a saved order. Let AI improve the note does not suggest it, as it needs the line of an embed.

## 2.30.1

- Make a document: the list of kinds reviewed, **160 kinds** instead of 149. New: **Email**, **Résumé or CV** (in Japanese, a 履歴書 and a 職務経歴書), **Cover letter (job application)**, **Privacy policy**, **Internal rules and work regulations**, **Daily or weekly report**, **Meeting agenda**, **Lesson plan or syllabus**, **Student essay or term paper**, **Thesis or dissertation**, **Screenplay or stage play** and **Character and world bible**, each with its own shape and register.
- Places: the questionnaire, FAQ, checklist and summary are general formats; the speech is correspondence; the video script is public relations; the letter of recommendation is an application (still listed under research too). A quotation is also listed under planning, a technical report and a patent specification under engineering, the specification and the academic kinds under engineering and research.
- Names: the groups of researchers, engineers and physicians are now **Research**, **Engineering and manufacturing** and **Healthcare**; Script is **Video script**, Cover letter **Cover letter (journal submission)**, and in Japanese 意見書 is ポジションペーパー（見解書） and the research progress report 研究進捗報告書.
- **English disclosure** is gone: choose English as the language of the document (2.28.0). Its other names find the disclosure it translates; a pinned English disclosure is dropped from the pins.
- The filter finds more names: NDA, PRD, RFC, Design Doc, Changelog, 決裁書, 取締役会議事録, 文献レビュー, 大量保有報告書, Schedule 13D/13G, 業績予想の修正 and others; an invoice, a purchase order, a job description, a handover note, a bug report, a social media post, a glossary, a briefing and a policy brief are found under the nearest kind until they have one of their own. The Strategic Report is found under the annual report only.

## 2.30.0

- Proofread › Type of document: **13 types** instead of 9. New: **Notes and journal** (memos, journals, to-do lists and bullet points, kept as notes rather than turned into sentences), **Advertising and marketing** (ad copy, landing pages, product descriptions; notation off by default, as for fiction), **Medical and pharmaceutical** and **Finance and disclosure** (numbers, units, doses, drug names, amounts and account titles kept exactly; the changes of a rewrite always shown, with a caution).
- **Automatic** now applies the safeguards of the type it judges: the type comes back with the result of Make notation consistent and Suggest a rewrite…, so a text judged legal gets the strong warning and the changes always shown (also with “confirm rewrites” off), medical and financial writing the changes always shown, news, academic, medical, financial and official writing their caution where the changes are shown, and fiction and marketing their notation left as it is. The style guide set for each type is used for the type judged (the one set for Automatic for the others). Before, Automatic used none of these.
- Each type shows a line on what it is for, in the window of types and in the list, and the search also finds a type by the documents it covers, in any language (契約書, minutes, paper, email…).
- The descriptions the AI is given say where a type ends: an academic essay is academic writing and a literary or personal essay fiction and literature; statutes, ordinances and administrative dispositions are legal (with 「法令における漢字使用等について」 as the Japanese guide for legislation), not official; General audience takes writing that fits no other type.

## 2.29.0

- AI actions run side by side, also on the same text: an action is no longer refused because another is working on that text. Each writes its result where its text is; when another has replaced that text meanwhile, the result goes below it.
- Translate…: a new target language, **Emoji** (in a new group, Other): the meaning written with emoji only, one line for each sentence.
- Voice input has a **Send** button: in the chat, Send while recording transcribes the recording into the input and sends it; the notice of Instruct by voice has Send, which runs the instruction as soon as it is transcribed, without the window to correct it.
- Fixed: Translate's **replace** (2.28.0) and the other actions that replace text added their result after the text instead, when the text had been selected by Obsidian or a plugin rather than by hand (the word Obsidian selects on a right-click, for example). The protection of 2.26.5 against typing over such a selection took the result for typing.

## 2.28.0

- Make a document…
  - Works in an empty note: the note's title (and the instructions) is the topic, and the document is written into the note itself instead of a new one. Without a selection, as before, the whole note is the material.
  - A new kind, **Research report**, first among the general formats: what was investigated, how, the findings, the analysis and the conclusion. Report (records and reports) stays, now described as the results of work or an activity.
  - **Language**: the document is written in the language of the note, or in one chosen from the list of Translate… (with search, pins and recent languages).
- Translate…
  - Text that mixes languages is translated. Before, one kana or hangul letter in an English text made it "Japanese" or "Korean", so it was "translated" into English unchanged and nothing was written; now the language most of the text is in decides, and every part not in the target language is translated.
  - **Original text**: replace it with the translation (the default) or keep it and write the translation below it, chosen in the window and remembered.
- Make an image…
  - Images other than infographics can also be made with **OpenRouter**: a model reads the text and writes what to draw, and OpenRouter's Image API makes the picture with the image model set in the window (google/gemini-2.5-flash-image by default).
  - The image is always embedded in the note. Before, when the text it was made from was deleted or changed while waiting, or the note was no longer open, the image was saved but not embedded; it now goes where the text last was.

## 2.27.1

- Let AI improve the note, with Make it rich: Make a chart from data is waited for while AI reads the data from text. Before, the next suggestion started after two seconds, so the chart window opened later and was not applied (or was inserted where the text had been before the next action changed it).
- Let AI improve the note: charts are suggested only for a note with numbers to plot, and diagrams and images only for a note with something to show as a picture, so that fewer suggestions end with nothing found.

## 2.27.0

- Enter a formula: substances and elements are found by name and by formula, from a built-in list (nothing is sent).
  - The list: the 118 elements and 493 substances (67 ions, 267 inorganic substances, 159 organic compounds), each a formula with its names in Japanese, in English and, where Wikidata has a label, in the other interface languages.
  - A name typed in the chemistry field becomes its formula: under the field, the substances with that name are offered (`水酸化ナトリウム` or `sodium hydroxide` → `NaOH`, `鉄` → `Fe`), also in the middle of an equation and after a coefficient.
  - A formula typed is named: under the field, the substances with that formula are offered with their names (`H2SO4` → sulfuric acid, `Fe` → iron, `Cu^2+` → copper(II) ion), for the substance at the cursor. A molecular formula offers each isomer of the list, and pressing one writes its rational formula (`C2H6O` → ethanol `CH3CH2OH`, dimethyl ether `CH3OCH3`).
  - A formula being typed is completed: `H2S` offers `H2SO4`, `H2SO3`…; small letters too (`h2so` → `H2SO4`).
  - Under a formula or an equation, the names of the substances the list knows are shown beside the molar masses. The atoms and the charge decide, not the order they are written in; a molecular formula shows the isomers of the list (`C2H6O`: ethanol / dimethyl ether), a rational formula the one it writes (`CH3CH2OH`).
  - In the formula field, the name of a substance or an element is offered among the suggestions and opens in the chemistry field; so are the substances of a formula typed there (`H_2SO_4` → sulfuric acid, `C_2H_6O` → ethanol, dimethyl ether).
  - How the list is checked: it is built by `tools/build-compounds.js`, which writes nothing unless every formula is read by the plugin and has the atoms, the charge and the molar mass that PubChem gives for its English name (488 of 493; the 5 PubChem has no matching entry for are marked in the list with the reason). Wikidata's chemical formula is compared too. Japanese names are written in the list after the nomenclature of the Chemical Society of Japan; they are not taken from Wikidata or Wikipedia.
- The Japanese names of the elements in the periodic table are now a list in the build, after the periodic table of the Chemical Society of Japan, instead of Wikidata's labels (the 118 names did not change).

## 2.26.8

- Enter a formula: the built-in collection of formulas, theorems, laws and constants was checked entry by entry, and about 100 entries were corrected.
  - Formulas: Kolmogorov's axioms (the events must be mutually exclusive), the Löwenheim–Skolem theorem (infinite cardinals), Gödel's second incompleteness theorem and the KKT conditions (missing conditions), Taylor's theorem (now the polynomial with its remainder), Hall's marriage theorem (a matching saturating one side, not a perfect matching), the mass-to-charge ratio in mass spectrometry (the elementary charge was missing), collision theory (the Avogadro constant was missing), the Bohr–Sommerfeld condition, the Sobolev embedding, the intermediate value theorem, the Euler–Maclaurin formula, the mean squared displacement, and others.
  - Values: the vacuum permittivity is now the CODATA 2022 value (8.8541878188 × 10⁻¹² F/m); the last digit of the Euler–Mascheroni constant was rounded wrongly.
  - Names that led to another formula were removed or the formula was added: Markov's inequality (it gave Chebyshev's), the Eyring equation (it gave Arrhenius's), Stokes shift (it gave the fluorescence quantum yield), Compton wavelength (it gave the reduced one, 2π times smaller), the shoelace formula (it gave only a triangle), the rearrangement inequality, the rule of sum and product, and others. The Japanese names of "curl of a gradient, divergence of a curl" were in the wrong order, and Aitken's theorem was misspelled in Japanese.
  - Descriptions that contradicted the formula or differed between Japanese and English: Menelaus's theorem, the Nyquist criterion, the laws of definite and multiple proportions, the outlier rule of the box plot, the Solow model, the consumption Euler equation, and others.
  - The acoustic Doppler effect now has one formula and one sign convention (positive from the source to the observer); before, the formula and its description used opposite conventions.
  - Names taken from Wikidata that meant something else were removed in every language (for example elastance for capacitance, negative pressure for pressure, the laws of Boyle and Charles for the ideal gas law in German, "volume" for specific volume in Chinese), and ε₀ in Coulomb's law is no longer explained as "Coulomb's constant".
  - The 23 formulas that had no description now have one (E = mc², Heron's formula, momentum, density, pressure, escape velocity and others).
  - Added: nuclear magneton, solar mass, net present value, price elasticity of demand, Stokes shift, the Drake equation, Euler's identity and Fermat's little theorem (with their formulas), and names that were not found before (Riemann zeta function, Ampère's law, Hubble constant, Kepler's and Newton's laws written with kanji numerals in Japanese, and others).
  - Japanese names were checked against JIS (Z 8000 on quantities and units, Z 8101-1 on statistical terms), the glossaries of academic societies, the Japanese Pharmacopoeia, the headwords of subject dictionaries and encyclopedias, and the course of study; about 110 entries changed. For the 52 formulas checked with numbers, the Japanese names and symbol meanings no longer come from Wikidata (which follows the Japanese Wikipedia) but from a list kept in the plugin. This removes meanings such as 隣辺 for a leg of a right triangle, 電流量 for electric current, 統計的尺度 for a parameter of a distribution, 持続時間 for time and 地球の重力 for the acceleration of gravity, and names such as 運量, フレクエンシー and 普遍重力.
  - Displayed Japanese names that were word-for-word translations now use the established term: 平角 (straight angle), 移出律 (exportation), レンズの公式 (thin lens formula), 化学の基本法則, 分離度 (chromatographic resolution), 速度論的同位体効果, 二項級数, リトルの公式, ランダウの記号, ガウス・ボンネ, パース and others. The law of pressure and temperature at constant volume is shown as ゲイ＝リュサックの法則（圧力と温度）, because in Japanese that name usually means Charles's law.
  - Entries can be found under the names that Japanese dictionaries and textbooks use: 相加平均, 熱伝導方程式, 総和規約, 正準集団, ギブズエネルギー, 光速度不変の原理, 中野＝西島＝ゲルマンの法則, クラメール・ラオの不等式, 最尤法, 最急降下法, ルベーグの収束定理, フィックの法則, 運動方程式 and others. Japanese aliases for which no use could be found were removed (帯余除法, タレスの切片定理, ピタゴラス定数, 和集合上界, z変換, 極値分布 for the Gumbel distribution, 発光効率 for luminous efficacy).
  - English names follow the article titles of the English Wikipedia (about 550 entries). They are written as the titles are, with capitals only for the first word and for proper names (Cauchy's Integral Formula → Cauchy's integral formula), and about 70 entries whose article has another title now show that title first (Newton–Raphson method → Newton's method, Heisenberg uncertainty principle → Uncertainty principle, Infinite square well → Particle in a box). The earlier names still find them.

## 2.26.7

- Right-click on a PDF, image, audio, video or note embedded in a note shown in Page Strider's continuous view: the tab switches to the normal editor of that note, and the menu with ✨ AI actions for that embed is shown there. Before, no AI actions were offered there.

## 2.26.6

- Fixed: when Let AI improve the note finished with a box written below the text (such as the result of Check the content), the cursor was left inside the box, so Live Preview showed it as raw Markdown. The cursor is now placed just before the box (or table).

## 2.26.5

- Fixed: pressing Enter (or typing) could replace most of a note. A selection that you did not make yourself (an AI action selects the text it works on, and Undo selects again what it brings back) is no longer replaced: what you type goes after it, and Delete or Backspace only clears it. A selection you make with the mouse or keyboard is replaced as usual.

## 2.26.4

- Fixed: when Let AI improve the note finished, the text it had worked on was left selected, so pressing Enter (or typing) next replaced most of the note. The selection is now cleared, with the cursor at the end of that text. If this happened to you, Undo (Cmd/Ctrl+Z) in the note brings the text back while the note is still open.

## 2.26.3

- Let AI improve the note: a link embedded from words goes to a note of the vault only when the AI chose the vault. When the AI named no target, or one that is not on the list, it goes to a website; before, it went to the default of Embed a link from words, which could be Obsidian (a note of the vault).

## 2.26.2

- Let AI improve the note: for a link embedded from words, the AI chooses between a note of the vault and a website (the official site, Wikipedia…) for each link. Before, with Obsidian (a note of the vault) chosen as the default in Embed a link from words, every such link was looked for in the vault, whatever the AI chose. The default you chose is kept as it is.

## 2.26.1

- Works with notes edited outside a Markdown view, such as in Page Strider’s continuous view: the AI actions’ commands run in that editor (before, they were unavailable there), and Let AI improve the note runs the chosen actions in the editor where the note is open instead of failing to find the note. With Page Strider 1.2.0, the AI menu is also in the menu of a right-click in the note being edited.

## 2.26.0

- **Embed a link from words** can link to a note of the vault: choose **Obsidian (a note of the vault)** instead of Web as what to link to (kept for next time). The notes that share words with yours come first, then the others, and the AI chooses the one your words mean, also in another language or in other words (Kyoto Trip for 京都旅行), and the section when they point to one. No web search is used. A plain link is written as Obsidian writes links (Settings → Files and links), and selected words in a sentence stay as its text (`[[Kyoto Trip|京都旅行]]`); a link card shows the note’s title, the beginning of its text and its folder.
- In the AI menu, Embed a link from words is now right above Embed content from words.

## 2.25.0

- Let AI improve the note: Opus is the default model (with Codex, its strong class). The window of the suggestions lets you choose the model and the thinking effort (kept for next time); changed, **Suggest again with these** makes the suggestions again with them.
- **Embed a link from words** (formerly Make link card, a kind of Embed content from words) is an item of its own in the AI menu, with 🔗, right below Embed content from words. Its window lets you choose a link card or a plain link; the form chosen is the default next time.
- With nothing selected, Embed content from words and Embed a link from words ask for the words in a window. They are written where the cursor is (on its line when it is empty, otherwise below it) and replaced by what is embedded; cancelled, they are taken out again.
- Embed content from words: new kind **Podcast**. An episode (or the show, when the words name one) is found with web search on the service you choose, confirmed to exist, and embedded. The services are listed by country, the global ones first (YouTube, Spotify, Apple Podcasts, Deezer), then Mainland China (QQ Music, Ximalaya, NetEase Cloud Music, Lizhi, Xiaoyuzhou), India (JioSaavn, Gaana, Kuku FM), the United States (iHeartRadio, NPR One), South Korea (Podbbang), the United Kingdom (BBC Sounds) and Germany (RTL+), each in order of estimated users and with its country beside it. Apple Podcasts, Spotify, Deezer, NetEase Cloud Music, iHeartRadio and YouTube get their own player; the others, which offer no player that can be embedded, a link card of the page.
- After an embed, the cursor is at the end of what was written, so that Enter starts a new line after it instead of breaking it.
- Link cards: the image links to the page too; in cards made before, clicking the image opens the page.
- Make a document…: new kind **Simulation** (the question, the model and its assumptions, the scenarios, the results, the sensitivity and the limitations).
- Proofread: the type of document is Automatic until you choose one; then the one last used is the default (also for settings saved with a type that no longer exists).

## 2.24.1

- Let AI improve the note: Run is the only question. The actions chosen no longer stop to ask anything: the AI chooses, when it reads the note, the site of an embed, the language of a translation, the kind of a document and the way to manage the tasks; the diagram action finds the format that fits best, Retitle takes the name it finds best, an image is the first found, and sizes and the rest are those of the settings. What each action would show for confirmation is applied (each change can be undone). The permission to run a command is still always asked.
- Let AI improve the note no longer suggests the AI dictionary or Enter a formula, which show their result or need your input in a window.
- Let AI improve the note waits for Retitle to find the names before the run ends.

## 2.24.0

- Let AI improve the note: the window has a new switch, **Make it rich** (off each time the window opens). Switched on, it also shows the ways the AI suggests to make the note richer: decorating the text (size, color, bold, underline, highlight, the words kept as they are, shown line by line before it is applied) and embedding images, videos, maps, link cards and web pages where the note names something they would help with, as well as diagrams, charts and made images. Each embed goes on a line of its own after the paragraph it belongs to, through its usual window; cancelled, nothing is left behind. The limit of suggestions applies to each part.
- Let AI improve the note no longer suggests Embed… or Write code, which would have replaced the whole note with their result.

## 2.23.2

- With only spaces or line breaks selected (a right-click can leave such a selection), the AI actions could not be chosen. Such a selection now counts as no selection: Let AI improve the note and the other actions on the whole note (Highlight, Structure, Tags and links …) work on the whole note, and the others on the line with the cursor.
- Let AI improve the note: an action that rewrites the whole note, such as Check spelling and grammar, no longer removes the line break at the end of the note.

## 2.23.1

- Let AI improve the note: Run no longer refuses when the note is not open in front. The actions chosen run on the note wherever it is: in its tab (loaded if Obsidian had not loaded it yet), or in a new tab when it was closed or another note was opened in its tab while the AI was reading it, and in editing view if it was in reading view.
- In reading view with nothing selected, the actions on the whole note (Let AI improve the note, Highlight, Structure, Tags and links, and the others) could not be chosen when text had been selected before in editing view. They can now, and work on the whole note.

## 2.23.0

- New AI action **🪄 Let AI improve the note**, right below Write by voice in the AI menu, for when you do not know which of the many actions to choose. The AI reads the note (or the selection) and suggests, from every action of your AI menu (those in its submenus and in Proofread included; not the ones that need your own words, such as Run with instruction… and voice), those that would help this note, most useful first, each with what it would do there; the ones worth doing now are already checked. **Run** runs those checked one after another, each as when chosen in the menu, with its own window and confirmation: proofreading first, then structure, marks and links, what is written below, and retitling last. Also a command, and in reading view on the whole note. The window shows five suggestions at most by default; the limit can be changed, or removed, right there or in Settings → AI actions (under Editor menu items), and the change shows more or fewer at once.

## 2.22.3

- Highlight the key points marks the passages it finds at once, without a window to choose them first. Undo takes them back.

## 2.22.2

- AI actions work in reading view. Whether chosen from ✨ AI actions in the right-click menu, the command palette, a hotkey or the ✨ button of the AI panel, they switch the note to editing view and run as if chosen there. Text selected in reading view is found in the note and selected, with its Markdown (bold, links and the like). Reading view has no cursor: with nothing selected, only the actions on the whole note can be chosen (Highlight, Structure, Tags and links, Retitle, Quiz and flashcards, the AI dictionary), not those on a line or at the cursor. Before, only some actions could be used on text selected in reading view, and they worked on a quote of it in the memo note.

## 2.22.1

- Check the content › Check facts, numbers and logic has a type of document of its own: Automatic at first, then the one last run. It no longer shows (or changes) the type chosen in Proofread.
- New point to check, **Legal risks** (on by default, and turned on once for saved settings): possible defamation, infringement of copyright, trademarks, portrait rights or privacy, disclosure of personal or confidential information, misleading claims about products and services, binding promises, and wording that may breach laws or regulations, with the kind of risk and the law concerned where it is clear.
- Its window: what it does is said first, under the title, and What to check is a small label over the switches instead of a heading in large type.

## 2.22.0

- **🔎 Check the content** is a menu of its own, right after Proofread: what it does is not proofreading, and the text checked may be someone else’s (a web page, a PDF, an embedded note, text selected in a PDF or in reading view, where it is now offered too). Check the content… of Proofread became its first item, **Check facts, numbers and logic** (its command ID and settings unchanged); logic now covers the unstated premises an argument rests on, and its corrections read well when the text cannot be edited. Three new actions follow, each with a window for wishes and, if you like, web research (off by default): **Think of counterarguments** (the strongest objections, with how they could be answered), **Look for ways it could fail** (a pre-mortem: causes, early signs, prevention) and **Consider how each side would take it** (a table of who cares about what and how they are likely to react).
- New menu **💭 Come up with ideas**, right after Make a document…: **Propose ideas**, **Look from other angles** and **Raise questions**. Choose how many (3, 5, 7 or 10) and add wishes in the window; the ones to keep are chosen before anything is written.
- None of them changes the text: the result is added below it, marked as AI’s. Numbers, names and facts come only from the text or from the pages found on the web (linked); estimates are given in words, and the assumptions an answer relies on are listed.

## 2.21.1

- Make a web app and embed it can be chosen in an empty note too (it was disabled when the note had no text).

## 2.21.0

- New AI action **🪟 Make a web app and embed it** (after Embed content from words): ask for a page (Spotify’s weekly chart in South Korea, a household budget…) and the AI makes it from a web search, the note or both, saves it next to the note and embeds it. It can be an app that keeps what you enter in a data file of its own, and it can be made again daily or weekly. The page runs in an isolated frame with no access to Obsidian, the vault, the computer or the network; it reads and writes only its own data file. The bar above it updates it now (the previous version goes to the trash), opens it in a browser or shows the file. Settings › Make a web app and embed it: images from the web (on by default) and the pages updated automatically.
- Proofread › Type of document: the new **Automatic (judged from the text)** is the default and first in the window; the type is judged from the text at each run and its conventions followed. Those who had the old default (General audience) get Automatic once; a type chosen afterwards is kept. Detect from the text, no longer needed, is gone from the window.

## 2.20.7

- Proofread › Type of document is a window instead of a long submenu: the groups (Everyday, Work, Professional and official, Creative) are small headings, and the types below them larger choices in two columns, the current one marked; one click (or the arrow keys and Enter) chooses. Detect from the text is there too.

## 2.20.6

- Add readings now puts readings over numbers in Arabic numerals too, as they are read in the sentence, together with the counter or unit after them (in kana: 2024年 にせんにじゅうよねん, 3人 さんにん, 1人 ひとり, 5万円 ごまんえん). In Latin letters, numbers get one in text of languages not written in the Latin alphabet.
- Readings were too small; they are a little larger (65% of the text instead of 50%, in reading view, Live Preview and the vertical preview).

## 2.20.5

- Collect the latest… and Subscribe to this topic… have a Folder field: pick the folder the notes are made in, or type a path; a folder or subfolder that is not there yet is made. Left empty, the notes go where they did (the topic’s folder in the feed folder). A subscription made from the window keeps the folder. A folder that AI has no access to cannot be chosen.

## 2.20.4

- In the menu of the mic (🎙️) in the status bar, 📢 Instruct by voice now comes before 🎙️ Write by voice, as in the AI menu.
- The mic's tooltip is now “Voice input”.

## 2.20.3

- In dark mode with themes such as Minimal, Neurodian in the status bar (and the mic and AI action items) was very dark and hard to read before the CLI was started. These items now use at least the muted text colour, and the normal one on hover, even when the theme draws the status bar in its faintest colour.
- The voice input mic (🎙️) in the status bar, pressed often, is larger (11px → 17px) with a larger area to press; Neurodian there has slightly larger text and icon too.

## 2.20.2

- **Deleting notes and emptying a note are always asked first, and what goes is kept in the trash**, however the instruction is given (typed, selected or spoken).
  - In the AI chat, every request from Claude Code or Codex to delete notes or folders is asked, even with Allow all requests on or an approval remembered before. When you allow it, the plugin moves them to the trash (Obsidian’s, or the system’s when Obsidian is set to it) instead of running the command; nothing is deleted for good. Claude Code asks even when your own settings allow the deletion command.
  - A request to delete the whole vault or half or more of its notes at once (“delete the notes in every folder”) is refused with no dialog. No setting lets it run.
  - Deletions whose files cannot be told (a script, `find -delete`, `xargs rm`, `git clean`, …) are not run, and the AI is told to delete in a way that can go to the trash.
  - A change in the chat that empties a note is asked every time too, and what it held is kept in the trash.
  - When Run selected instruction, 📢 Instruct by voice or 💬 Run with instruction would empty a note (or nearly), a window asks first, even with Run at once on, and what it held is kept in the trash.
- An instruction such as “delete everything” could delete only part when the AI gave overlapping passages; they are now one deletion.

## 2.20.1

- **Instructions can delete and rewrite text of the note.** Until now, Run selected instruction and 📢 Instruct by voice only added their result below, so an instruction such as “delete this paragraph” did nothing, and 💬 Run with instruction ended with an empty result. Now an instruction that deletes, rewrites, moves or fixes text of the note itself gets, from the AI, the passages to change and what replaces them, and they are changed in place, in one step that Undo (Ctrl/Cmd+Z) restores. A passage that is not found in the note is never guessed at: you are told.
- In the AI menu, 📢 Instruct by voice now comes before 🎙️ Write by voice (a menu order saved with 2.20.0 is changed once too).

## 2.20.0

- **Write by voice and Instruct by voice**: voice input beyond the chat.
  - **🎙️ Write by voice**: what you say is written at the cursor of the note (up to 10 minutes; no AI).
  - **📢 Instruct by voice**: what you say runs as an instruction; the AI picks an AI action (translate, summarize, proofread …) or writes the result itself, below the text. It works on the selection, or around the cursor. The instruction is shown to check before it runs, unless **Run voice instructions at once** is on in Settings → Voice input.
  - From the editor's AI menu, the command palette (hotkeys too), the microphone in the left ribbon and the one in the status bar. While recording, a notice shows the time with Stop and Discard, and the microphones turn red.
  - They use the method of **Speech recognition**; with Superwhisper or VoiceInk, the app's recording is started and stopped.

## 2.19.1

- **VoiceInk (app, macOS).** Make a shortcut in the Shortcuts app with VoiceInk’s **Toggle VoiceInk Recorder** action and enter its name in the settings: the microphone button then starts and stops VoiceInk’s recording, and VoiceInk writes the text at the cursor in the chat input.
- **Typeless and Willow Voice** offer no API or URL to control them, but they type at the cursor, so their own hotkeys work in notes and in the chat input as they are. The voice input settings now say so.
- **The default speech recognition method** is Apple Speech on a Mac; on Windows and Linux it is iFlytek when Obsidian is in Simplified Chinese and Wispr Flow otherwise (a whisper.cpp model set up before keeps whisper.cpp).
- The methods in **Speech recognition** in the settings, and in the method choice for transcribing audio and video, list the default first and the others in alphabetical order.

## 2.19.0

- **Nine more speech recognition services.** Choose one in Settings → Neurodian → **Speech recognition** and enter its key. For the microphone in the chat and for transcribing audio and video in notes. The audio is converted to 16 kHz WAV and sent in parts to services with a short limit per request.
  - **AmiVoice**: Japanese uses `-a-general`; no logs kept; parts of up to 4 minutes.
  - **Daglo**: Korean, English, Japanese; sent as a job whose result is awaited.
  - **Sarvam AI**: Indian languages; `saaras:v4`; parts of up to 29 seconds.
  - **Doubao Speech (Volcengine)**: flash recognition; parts of up to 5 minutes.
  - **iFlytek (xfyun)**: Chinese, English; APPID, APIKey and APISecret; parts of up to 55 seconds.
  - **CLOVA Speech (NAVER)**: Korean, English, Japanese, Chinese; Invoke URL and Secret Key.
  - **Amberscript**, **Happy Scribe**: sent as jobs whose results are awaited.
  - **DeepL Voice**: streaming only, so the audio is sent at twice real time.
- Apps that type at the cursor, such as Dragon, iFlytek Input and Doubao Input, still need no setting in notes and in the chat input. Otter.ai, Notta, CLOVA Note, Voicy, TexTra and Maqsam have no public speech-to-text API to call with your own key, and Yamli is not voice input, so they are not supported (noted in the README).
- The README’s note on session records no longer shows the HTML comment syntax itself, which the plugin scorecard read as placeholder text.

## 2.18.0

- **Wispr Flow and Superwhisper for voice input.**
  - **Wispr Flow**: with **Wispr Flow** in Settings → Neurodian → **Speech recognition**, Wispr Flow’s API transcribes; the audio is converted to 16 kHz WAV and sent in parts of up to 6 minutes. For the microphone in the chat and for transcribing audio and video in notes. The API is open only to organizations approved by Wispr; keys are made at platform.wisprflow.ai.
  - **Superwhisper (app)** (macOS, Windows): with **Superwhisper (app)**, the microphone button starts and stops recording in the running Superwhisper app. Superwhisper writes the text at the cursor in the chat input, with its own mode, model and vocabulary; Neurodian never receives the audio. Audio and video in notes are transcribed with the default method.
  - Dictating with either app’s own hotkey still needs no setting and works in notes and in the chat input (checked: the input handles only pasted files specially).

## 2.17.0

- **Output in Obsidian’s own formats.**
  - 🧩 **Canvas**: the window of Diagram or table has **Put it on a canvas**. Flowcharts (subgraphs as groups), mind maps, trees, WBS, org charts, relationship maps, kanban boards, timelines and the like are laid out in a .canvas file and embedded in the note. The plugin lays them out, without AI. Formats a canvas cannot show (tables, charts…) are written in the note as before; Automatic chooses among the formats a canvas shows. The command **Turn the Mermaid diagram into a canvas** does the same for a Mermaid diagram already in a note.
  - **Tasks plugin**: **Also write an Obsidian checklist** in Manage tasks is on by default and written as the Tasks plugin reads it: priority (⏫🔼🔽…, from the quadrant of the Eisenhower matrix, MoSCoW, ABC, the frog or 1-3-5), start 🛫, scheduled ⏳ (eat the frog, most important tasks, Ivy Lee) and due 📅 dates, and the dependencies of a Gantt chart (🆔, ⛔). The Dataview format (`[due:: …]`) can be chosen in the settings. The tasks of the tables can now be gathered by the Tasks plugin and Dataview. Settings already saved keep their choice.
  - **Bases**: with **Also write the tasks as notes (Bases)**, each task is also a note with properties (status, priority, due, start and scheduled dates, method, category, owner, the note it comes from) in one folder (Tasks by default), with a .base file with the views Open, Board (a column per status) and By method. Tasks from the same note update the same notes the next time.

## 2.16.0

- **AI actions on a folder.** Right-click a folder in the file explorer and choose under **✨ AI actions**; each item has the same emoji as in the editor menu.
  - 🏷️ Add tags and links, ✒️ Retitle the note, 🗄️ Structure the note, 📝 Add a summary and 🖍️ Highlight the key points run on each note of the folder (and of its subfolders with **Include subfolders**): up to 100 notes at a time, three at once, with a button to stop.
  - The proposals for all the notes are shown in one window, and only those ticked are written. A note whose structure keeps less than 80% of its words starts unticked. After the run, **Undo** in the notice puts back at once every note not edited since; a note edited during the run is left as it is.
  - 📂 Organize the folder sends the name, tags and first 400 characters of the notes right in the folder in one request and proposes subfolders with fitting names to sort them into, using those that exist where they fit. Only the notes ticked are moved (Obsidian updates the links); Undo also removes the folders it made, once empty.
  - Notes in folders AI cannot access and in the memory folder are never read.
- **New AI action: Retitle the note** (Organize, below Add tags and links). It proposes up to five names that fit what the note says and renames the file to the one chosen; Obsidian updates the links, and a first heading that was the old name follows. Also from the command palette.

## 2.15.0

- **Form in Make a document** (様式): the document follows the form of a country or region, as its rules or practice prescribe: the parts and their order, the set phrases and courtesies, how dates are written (the Japanese era, the Minguo year, the Buddhist Era…), the numbering of items, the ending (以上, 끝., 特此通知…) and the notation. 24 countries and regions, by region: Japan, mainland China, Taiwan, Korea, Vietnam, Thailand, Indonesia, India, the United States, the United Kingdom, Ireland, Australia, New Zealand, Germany, Austria, Switzerland, Finland, Norway, France, Brazil, Russia, Ukraine, Kazakhstan and Türkiye. Each form names what it rests on and its edition (公用文作成の考え方, GB/T 9704-2012, 公文程式條例 and 文書處理手冊, 행정업무의 운영 및 혁신에 관한 규정, Nghị định 30/2020/NĐ-CP, ระเบียบสำนักนายกรัฐมนตรีว่าด้วยงานสารบรรณ, Peraturan ANRI Nomor 5 Tahun 2021, CSMOP, AR 25-50, DIN 5008:2020, ÖNORM A 1080, SN 010130, SFS 2487, NS 4133, NF Z 11-001, Manual de Redação da Presidência da República, ГОСТ Р 7.0.97-2025, ДСТУ 4163:2020, Resmî Yazışma Kurallarına Dair Yönetmelik…); NS 4133 and the business letters of mainland China are marked unverified.
  - **Automatic** (the default) infers the form from the request, the places and organizations in the note, its language and the kind. A form chosen by name writes in its language unless the request asks for another. **No form** keeps the shape of the kind alone. The default form is in Settings → Neurodian → Make a document.
  - The first line says that the document is a draft that follows the form and names its basis, never that it complies. Document numbers, seals, signatures, approvals and dates of issue are left blank.
  - Inside a country, the profile follows the kind (公用文 for an official document, 稟議 for a request for approval, a business letter otherwise); where official and business documents differ, **Issuer** (government body, company or organization, individual) chooses.
  - The list has pins (up to 10), recent forms and a search by country, standard or other names (红头文件, реквизиты, Padrão Ofício…). With web research and the citation style on Automatic, the style of the form is used (GB/T 7714 for mainland China, ГОСТ Р 7.0.100 for Russia…).
  - For statutory and timely disclosure, IR materials and financial statements the row is **Market** (Japan, the United States, the United Kingdom, mainland China, Korea). For the documents of researchers, engineers and physicians, the form of the institution or funder comes first and the regional form gives only the language, the calendar and the notation. Templates take only the order of the parts. General formats, teaching, academic and creative kinds have no form.
- **Official document**, a new kind of Make a document (under correspondence): a notice, an inquiry or a reply of a government body.

## 2.14.2

- **Aqua Voice for voice input**: in Settings → Neurodian → **Speech recognition**, **Aqua Voice** transcribes with its Avalon model (`avalon-2`), using an Aqua API key. It works for the microphone in the chat and for transcribing audio and video in notes, like the other cloud services. Audio is sent to Aqua, and charges follow your own agreement with it.

## 2.14.1

- **Japanese Wikipedia (ja.wikipedia.org) is no longer used as a source**, because the quality of its information has serious problems. This applies to every feature that searches the web: the AI dictionary, every AI action with web search, and the chat with Claude Code and Codex. It is always on and cannot be changed in the settings. AI is told not to use, open or cite it, Claude Code in the chat cannot open its pages, and links to it are taken out of what AI actions write (links already in your text stay). A link card to Wikipedia in Japanese links to the English article. Wikipedia in other languages and Wiktionary may still be used.
- **Answers in notes are set off by `=======`** (seven `=`, as in Git’s conflict markers) instead of `=====`. Notes written before keep `=====`, and both are read by Lasting conversations and Memory.

## 2.14.0

- **Memory can approve safe changes automatically** (Settings → Neurodian → Memory → **Apply safe changes automatically**; off by default), or **Apply selected, and safe ones automatically from now on** next to **Apply selected** in the review window. Only changes that pass every check are written without asking: new memories and updates with high confidence, nothing marked, no conflict, not a pinned memory, not a procedure, and every quote from the user’s own messages (not from the AI’s answers, which may carry text from the web); and weak memories moved to the archive. At most 10 each time (3, 5, 10 or 20). Everything else still waits for review, and a notice says what was written, with **Open the log** and **Undo**.
- **Keeping the memory in your hands**, in Settings → Neurodian → Memory and as commands:
  - **Undo the last change to memory**: the last change, automatic or approved, is taken back (new notes to the trash, updated ones to their earlier version, archived ones back to where they were).
  - **Manage memories**: every memory, strongest first, to search, pin (a pinned memory does not fade and is never updated automatically) or forget (to the trash).
  - **Forget this memory**: the open memory note goes to the trash.
  - **Delete all memories**: after you confirm, every memory note and the archive go to the trash and the index is emptied; the log is kept, and conversations already read are not read again.

## 2.13.2

- **Memory is on by default**, since nothing is remembered until you approve it. It is also turned on where 2.13.0 or 2.13.1 kept it off; once you turn it off with its switch (Settings → Neurodian → Memory), it stays off. Until something is approved, nothing is added to messages and no folder is made.

## 2.13.1

- The German interface of Memory and Lasting conversations addresses you formally (Sie), as the rest of the German interface does.

## 2.13.0

- **Memory: a long-term memory for the chat, kept as notes in the vault** (Settings → Neurodian → Memory; off by default). It works in three steps, as a brain keeps what matters:
  - **Recall.** Each message of the chat takes the memory notes its words concern (3 by default; titles count most, stronger memories first) and, at the start of a conversation, the index `Memory/MEMORY.md`, marked as data and not as instructions. A memory grows weaker when it goes unused for months and stronger each time it is recalled.
  - **Consolidation.** Once a day after the hour you set (3:00 by default), or when Obsidian is next open, or with **Consolidate memory now**, the provider of AI actions reads the turns written into notes since the last time, with no tools and no access to the vault, and proposes new memories, updates and memories to archive. Notes in Folders AI cannot access, notes with `source: neurodian-web` and the memory folder are never read.
  - **Review.** Nothing is written until you approve it. **Review memory proposals** shows each proposal to edit, with the quotes from the conversations it rests on and why.
  - A proposal is kept only when every quote it gives is in the conversation it names, word for word. Anything that looks like a secret is left out. Procedures, and anything that would change how the AI works or reads like an instruction, are marked and left unticked. The plugin, not the AI, writes the notes, and only in the memory folder. An update keeps the earlier version in `Memory/Archive/`, archived memories are moved there, and every change is listed in `Memory/Log.md`.
  - **Remember the selection** (editor command) proposes selected text as a memory without AI. **Add to CLAUDE.md** adds a marked block to `CLAUDE.md` at the root of the vault that imports the index, so that Claude Code started in the vault knows the memory too; **Remove from CLAUDE.md** takes it out again.

## 2.12.18

- **Lasting conversations: continue a conversation from its note.** Each answer the chat writes into a note now records, in a hidden comment after it, the Claude Code session or Codex thread it belongs to (`<!-- neurodian-session provider=claude id=… -->`). **Continue the conversation in this note** (command palette) or `/continue` in the chat takes the conversation of the open note up again in a chat tab, even after Obsidian or the computer has restarted and when its tab is long closed:
  - the CLI session itself when it is still on this computer, with everything it saw. A Claude Code session of the vault’s earlier place on this computer (a vault moved or renamed) is copied to the vault’s place, with its paths changed;
  - with **Keep Claude Code sessions in the vault (encrypted)** on (Settings → Neurodian → Lasting conversations; off by default), each answer also keeps the Claude Code session, compressed and encrypted with AES-256-GCM, in `.neurodian/sessions/` (changeable). A session Claude Code has deleted (after 30 days by default), or one made on another computer that has the same key, is brought back from there, with its paths changed to where the vault is on this computer. The key is made on this computer and kept in Obsidian’s secret storage; **Copy key** and a field for a key from another computer are in the same place;
  - otherwise the turns written in the note (the newest that fit in 60,000 characters) go with the next message, and a new session starts from them; with OpenRouter they become its messages.
  - The panel says which of these it is. Paths are changed only where a path ends, in the session file, its tool results and its subagents; records whose integrity a hash guards are left as they are. A session is never written over one that is there.

## 2.12.17

- **Diagram or table… has a new format, Schedule**, right after Table: “Lay out plans by date and time, in time order.” One row per event with its date, time, what happens, and the place, the people and notes when the text gives them; columns that would stay empty are left out. Dates and times are copied as the text writes them (nothing is written when one is not in the text), and the plugin puts the rows in time order. 64 formats now.

## 2.12.16

- **New AI action: 🗓️ Manage tasks**, right after Structure the note in the AI actions menu (a menu order saved in the settings gets it there too), in the ✨ AI actions menu of the chat and in the command palette (Manage tasks, and one command for each method). It makes a table for one of 14 task management methods, in four groups: Capture and sort (Brain dump, ZTD (Zen To Done), Closed list (Mañana principle)), Prioritize (Eisenhower matrix, ABC method (ABCDE), MoSCoW analysis, Pareto principle (80/20), Eat the frog, Most important tasks, Ivy Lee method, 1-3-5 rule), Break down and plan (WBS) and Track progress (Gantt chart, Kanban board). Under each name in the submenu, a short line says what the method is for.
  - **Empty table**: sends nothing, and also works in folders AI cannot access.
  - **From the selection or the whole note**: AI picks out the tasks and sorts them into the method’s groups, in one call. The plugin keeps each method’s limit and lists the rest under the table, and it numbers, orders and computes dates, lengths, shares and totals; dates, lengths and numbers come only from the text, and rows whose words are not in it are left out. Where AI sorted, a window shows the rows to change, untick or drag before writing (it can be turned off; the sorted columns are then marked “(AI)”).
  - **Updates without AI** of a table made here, at the top of the submenu with the cursor in it: Make the next day’s list, Make tomorrow’s, Make tomorrow’s list, Reviewed, Make tomorrow’s most important tasks, Switch layout, Check WIP, Redraw the bars, and Count what is done. **Move the selection to tomorrow** adds selected text to Tomorrow of the newest closed list in the note, never to today’s list.
  - The Gantt chart draws its bars in the table, by day, week or month; the first day of the week can be set. Every number of the methods can be changed in Settings → AI actions → Manage tasks, and a changed one is written in the table’s heading. **Also write an Obsidian checklist** adds the tasks as `- [ ]` lines.
  - **Run selected instruction** sends an instruction that names one of the methods (“make this an Ivy Lee list”) to Manage tasks.
- **Diagram or table…**: the six formats that a method also makes (checklist, Gantt chart, Kanban, Eisenhower matrix, WBS, Pareto chart) say so under their names.

## 2.12.15

- **Look up in the AI dictionary shows related words and concepts, each with a short note, and a click looks one up.** Under the entry, by kind: synonyms, similar words and antonyms for a word, and related concepts. They are kept too when the entry is inserted into the note, saved as a note or copied.
- **The AI dictionary gives example sentences.** Below each sense of a dictionary entry, 1 to 3 example sentences, each on a line of its own, with the word in bold (for a foreign word, with its translation). Asked what a word means, it always writes a dictionary entry.
- **Add readings (ruby): Hiragana is now Kana, the default when Obsidian is in Japanese, and works for other languages too.**
  - Kana: Japanese kanji and Korean get their reading in hiragana; Chinese gets its pinyin in katakana (你好 ニーハオ); Thai, Russian, Arabic and the other scripts get their pronunciation in katakana. Before, Kana gave readings to Japanese only.
  - Latin is as before (Chinese in pinyin).
  - When Obsidian is in Japanese, Kana is the default; a setting still on Latin, the default before, is set to Kana once, and Latin chosen again is kept.

## 2.12.14

- **Look up in the AI dictionary shows a turning mark and the time since the start while it looks up** (“1:15 elapsed”, every second), as the other AI actions do; checking with web search can take a minute.
- **The AI actions menu, in a new order:** Make a document and Use OCR or speech recognition are right above Structure the note, and Make a chart from a table or data is right below Enter a formula. A menu order saved in the settings gets the same change once, where those items are still as in the old default order; items you moved stay where you put them.
- **Debug code has 🛠️ before its name** in the menu (it was 🐞).

## 2.12.13

- **The AI actions menu keeps every action at the top level, and More AI actions is gone.** Since 2.12.9 the menu put first the actions that fit where the cursor is and moved the others into More AI actions, so with nothing selected Translate, Proofread, Summarize, Explain and the AI dictionary were in the submenu (though they work on the line with the cursor), while Make a quiz or flashcards was at the top.
  - Every action is now at the top level, in the order set in the settings and in the same place wherever the cursor is (in a code block, with nothing selected, with text selected). Make a quiz or flashcards is the last item.
  - Only on an embed do the actions that work on it come first, with the others in More AI actions, as before. **Show first the actions that fit** now applies to that alone.
- **Each item of the menu starts with an emoji** (💬 Run with instruction, 🌐 Translate, ✏️ Proofread, 📝 Summarize, 📖 AI dictionary, 💡 Explain, 🗄️ Structure, 📄 Make a document, ✍️ Use OCR or speech recognition, ▶️ Embed, 📡 Collect the latest news, ❔ Make a quiz or flashcards, and so on), to find it at a glance, also in the native menus of macOS, which show no icons. The items in the submenu of a group (Explain, Add or show sources, Use OCR or speech recognition) have none of their own.
- **Import content is now Use OCR or speech recognition** (PDF to Markdown, and Read text or transcribe).

## 2.12.12

- **AI actions sometimes missing from the right-click menu of a PDF: fixed.**
  - The PDF viewer takes the right-click and shows its menu a moment later. When that menu was late, or did not come, the AI actions were not shown. They now wait for it, and after 0.7 seconds show a menu of their own (joining the PDF’s if it still comes).
  - With nothing selected, a right-click on a page of a PDF offers **AI action on this page**, on all the text of that page (a scanned page without text says so).
  - Text selected in a PDF or a note placed on a canvas works too.
  - The invisible control characters some PDFs put between words count as spaces.
- **Chat: Write to note is now Write to current note, with a Write to a new note switch below it** (off by default). When it is on, each chat thread gets a new note of its own (named after its first question) and all of that thread goes there; a new conversation makes the next note. Only one of the two switches is on at a time.

## 2.12.11

- **New: Look up in the AI dictionary.** Type a word, or only a vague description such as “the thing that makes the evening sky red”, and AI works out what is meant and writes the entry of the reference that fits it.
  - A word gets a dictionary entry (part of speech, senses with examples, etymology, synonyms…); a thing, person, place, event or idea an encyclopedia entry (a definition and short sections such as how it works and history). Other terms that may be meant are offered under Maybe, and choosing one looks it up.
  - By default it checks with web search and gives its sources. **Japanese Wikipedia is never a source** (it is left out of the search, and removed if it slips in). Wiktionary may be used, the Japanese one too.
  - The model, the effort and web search are chosen in the dictionary’s window (and in the settings); Sonnet with web search by default.
  - Keep the entry with Insert into the note (a callout after the paragraph of the selected words, or at the cursor), Save as a new note, or Copy.
  - Run with words selected, it looks them up at once (with the context of the note, the sentences around them tell which sense is meant). With nothing selected it opens its window, and from the command palette it works with no note open. Words selected in a PDF or in reading view can be looked up too.
- **Explain › Meaning only is now the AI dictionary**, and Explain has two levels, Briefly and In detail. Hotkeys and the place in the menu of Meaning only carry over to the AI dictionary.
- **Domain and range for the graphs of Enter a formula…**
  - The Domain and Range fields draw every function only within those bounds (one side may be left empty). The x and y fields are now the View range, what the graph shows.
  - For one function alone, write them after it: `y = x^2, 0 \le x \le 2`, `y = \sin x \{-1 \le y \le 0.5\}` or `y = \sqrt{x}\ (x > 1)`. Bounds may be expressions such as -2\pi or \frac{1}{2}; ≤ includes the end, < does not.
  - An end of the domain is a filled dot when it is included and an open one when it is not, and the key adds the interval, such as `x ∈ [0, 2)`.

## 2.12.10

- **New: Make a chart from a table or data.** With the cursor in a table, or with data selected, it makes a line, bar, area, scatter or pie chart and inserts it under the data as an SVG file.
  - A Markdown table, CSV or TSV (selected, or in a ```csv code block), JSON, a list of “label: number”, or a .csv, .tsv or .json file embedded or linked on the line is read **without AI**, so its values are exact and it works in folders AI cannot access. Numbers such as 1,234.5, 1.234,5, 12%, ¥1,200 and 3万 are read.
  - Text that is not a table (“January sales were 1.2 million, February…”) is **read into a table by AI**, which also suggests the kind of chart and a title. The values AI read are shown in a table to check before inserting; Insert with the table puts that table in the note too.
  - The kind fits the data (a line for months or years, bars to compare items, points for two measures), and the kind, the horizontal axis, the series and the title can be changed. Run on the line of a chart made here, it edits the same file again.
  - The colours are those of the formula graphs. For colour vision of every kind, colour is not the only cue: lines 4–6 are dashed, each series has a marker of its own, bars, areas and slices 4–6 are hatched, and each slice of a pie is labelled with its name and share.
- **Several formulas on one graph in Enter a formula…** Type them in the field separated by ; or a comma, as in `y = \sin x; y = \cos x`, and all are drawn on the same graph (a decimal comma, 1,5, and the comma of f(x, y) split nothing). Enter as a graph takes several formulas at once too. Add is now + Add a function.
- **The colours of the graphs start from the first line’s** (#2B6CB0 on a light note, #E6A15C on a dark one).
  - Easy on the eyes: the others keep about its lightness and chroma, with no harsh or glaring colour.
  - Readable: every colour has a contrast of 3:1 or more with the note, and at most 11:1 on a dark one.
  - Colour vision: lines 1–3 are solid and 4–6 dashed (in the key too), and the three lines drawn alike differ in colour for protanopia, deuteranopia and tritanopia as well.
  - The colours: light #2B6CB0, #7C2243, #A06802, #473988, #A466AD, #036E63; dark #E6A15C, #58E2EF, #649CE1, #DFB9FE, #DA86B7, #9ECF80.

## 2.12.9

- **Edits take the note’s context into account** (on by default). Almost every AI action is sent the note around the text, so that terms, names, tone and what comes before and after are taken into account; only the text itself is changed. Turn it off with Read the text in the context of the note in the settings; Note text sent as context sets how much is sent (10,000 characters by default; for a longer note, only the part around the text). Actions on the whole note, those that read an embed, a PDF or audio, and Run selected instruction (which already sends the note) do not get it.
- **The menu follows what is selected.** When it opens, it checks whether the cursor is in a code block, on an embed, with nothing selected or with text selected, and puts at the top level only the actions that fit; the others are in **More AI actions** at the end, so the menu is about half as long. Turn off Show first the actions that fit in the settings to list everything as before.
- **Every item of the menu is a command.** Explain (briefly, in detail), Add sources, Show related sources, Debug code, Add readings (ruby), Highlight the key points, Structure the note, Add tags and links…, Make a document…, Embed content from words, Make an image…, embedding a website, a stock chart or an image, and Quiz and Flashcards, which were only in the right-click menu, can now be run from the command palette and given hotkeys. Run a saved instruction chooses one of the saved instructions, and the first ten each have a command (Saved instruction 1: …).

## 2.12.8

- **The AI actions menu is reorganized.**
  - Look up meaning and Explain in detail are now **Explain**, with three levels: **Meaning only**, **Briefly** and **In detail**. Meaning only gives the definition alone in one or two sentences; Briefly, one short paragraph; In detail explains the background, how it works and examples from a web search, as before. Meaning only and Briefly search the web as the setting “Use web search in “Explain (meaning only, briefly)”” says (on by default).
  - Add sources and Show related sources are now one item, **Add or show sources** (each keeps its submenu of citation styles).
  - Turn a PDF into Markdown and Read text or transcribe are now the choices of **Import content**.
  - Embed content… is now **Embed content from words**.
  - Write a score or chords is now **Write a score**, since “chords” could be read as program code.
  - Run selected instruction is now **Saved instructions**: choosing a saved instruction runs it at once on the selected text (or the line with the cursor). Below them are Manage saved instructions and, as before, Run selected instruction and Run selected instruction and replace (the commands are unchanged).
  - **Run with instruction… can save instructions**: Save keeps the instruction typed, and the drop-down above the field puts a saved one in it. Manage saved instructions (in the menu, or Settings → AI actions) changes, reorders and deletes them.
  - **New: Make a quiz or flashcards.** From the selected text (or the whole note), it writes a **multiple-choice quiz** (four options; the answer and its explanation folded in a callout; the plugin shuffles the options so that the answer is not always in the same place) or **flashcards** (foldable callouts, or `question::answer` lines for the Spaced Repetition plugin) at the end of the note. The number of questions and cards and the format of flashcards are in Settings → AI actions → Quiz and flashcards.
  - **Play a mini game… is removed** in its place.
- **The graph line of Enter a formula…** is #2B6CB0 in light mode and #E6A15C in dark mode (the first line; saved SVG files follow the theme of the note too). The sixth line has a new colour, to stay apart from the first.

## 2.12.7

- **Long audio and video no longer stop Obsidian.** The audio used to be decoded whole inside Obsidian: hours of it (a 5½-hour stream, for example) took gigabytes, and Obsidian dimmed and stopped answering.
  - The audio is now converted outside Obsidian into a 16 kHz mono WAV file, read from disk about 10 minutes at a time. Obsidian holds one part at a time, whatever the length.
  - The conversion uses afconvert, part of macOS, and ffmpeg on Windows and Linux (also on macOS for what afconvert does not read, such as WebM). Install ffmpeg yourself (Windows: `winget install ffmpeg`, Linux: `sudo apt install ffmpeg`); installing yt-dlp with winget often installs it too.
  - Without ffmpeg, the audio is decoded inside Obsidian as before, up to 90 minutes: anything longer stops before Obsidian does, with how to install ffmpeg.
  - For audio and video files of the vault and for videos from sites alike. whisper.cpp reads the converted WAV directly.
- Temporary folders left by an Obsidian stopped while working are deleted at the next start.

## 2.12.6

- After choosing Read text or transcribe (or another action) on a video from a site, Run could stay disabled without saying why.
  - Run is always available. Without the first-time agreement, it says what is missing.
  - It works before the video has been looked up (yt-dlp takes about 10 seconds); the lookup is waited for before taking the audio.
- The form for a video from a site opens at once (about 1 second instead of 8): yt-dlp is found by its file, not by running it.
- Every wait shows the turning mark, what is being done and the time so far (getting ready, looking the video up, before taking the audio starts).
- The star of the "✨ AI actions" button over a video has the colour of the chat's star and fades in and out as slowly (still while pointed at; not at all when the system asks for less motion).

## 2.12.5

- Summarize is now named "Summarize text or content" (menus and command), as it also summarizes embedded PDFs, audio, video and videos from video sites, not only the text of a note. The same in every language.

## 2.12.4

- **AI actions on videos embedded from video sites**: hovering a video embedded in a note from YouTube or another site (an `<iframe>` or `![](URL)`) shows a "✨ AI actions" button at its top left, with Read text or transcribe, Summarize, Translate, Explain and more. A right-click on the video goes to its player, hence the button. The actions also work from the command palette with the cursor on the video's line.
  - The audio of the video is taken with [yt-dlp](https://github.com/yt-dlp/yt-dlp) into a temporary folder, transcribed with the speech engine chosen, and deleted. Install yt-dlp yourself (macOS: `brew install yt-dlp`, Windows: `winget install yt-dlp`). Besides YouTube, it works on the sites yt-dlp supports, such as Vimeo, bilibili and TikTok.
  - Summarize and the other actions make the transcript first (written where you choose) and read it. Their result is written below the video.
  - **Please note**: taking a video can be against the terms of its site (YouTube’s, for example) and against copyright. Check them, and use this **on your own responsibility**. The form says so every time, and asks for your agreement the first time.

## 2.12.3

- **Read text or transcribe on an embed by right-click**: the "✨ AI actions" menu of a PDF or a note embedded in a note now has Read text or transcribe.
  - A PDF: the text of the pages chosen, each under a link to its page (in a collapsed callout). Scanned pages without text are read from their picture by AI.
  - A note: every image, audio and video embedded in that note, read or transcribed one after another. Written below the embed right-clicked (each under a link to its file), at the end of the note held in the chat, or inside the embedded note below each embed. Each is written when it is done, so what was done before Stop stays. Files in folders AI cannot access are left out.
  - The same from the line of a PDF or note embed in the editor.
- In reading view, the menu of a right-click on an image (only "✨ AI actions") was at once hidden by Obsidian’s image menu: the item now joins Obsidian’s menu.
- Stop could do nothing while a scanned PDF page was being prepared (for example while the Obsidian window was hidden).

## 2.12.2

- **Add readings (ruby)**: a new AI action, below Translate. Choose Latin or Hiragana. Latin gives the words written in other scripts their reading in Latin letters (Japanese in Hepburn romaji, Chinese in pinyin with tone marks, Korean in the Revised Romanization, Russian, Arabic and others in their standard romanization); Hiragana gives the kanji their reading. Written as HTML ruby (`<ruby>漢字<rt>かんじ</rt></ruby>`): reading view and Live Preview show the reading in small letters above the word. The text itself is not changed, and code, formulas, links, URLs, tags and ruby already there get none.
- **AI actions on an embed by right-click**: right-click a note, PDF, image, audio or video embedded in a note, in editing or reading view, for ✨ AI actions on that embed (the result goes below it, wherever the cursor is). On an image in editing view they join Obsidian’s image menu.
- Text selected in an embedded PDF or note has AI actions in editing view too. Text selected in an embedded note is the text of that note, not of the note it is embedded in.
- Bengali (India) is no longer in bold among the target languages of Translate.

## 2.12.1

- Read text or transcribe is one of the AI actions: in the file menu of an image, audio or video file it is in ✨ AI actions too.
- Where Read text or transcribe writes is chosen in its form, the first of these being chosen: below the embed it was run on; at the end of the note Neurodian holds in the chat, with a link to the file (the note of a tab that no longer follows the note opened, once its conversation has started); below the embed in a note that embeds the file; a new transcript note.
- A transcript of audio or video written in a note is a marked callout, used again, like a transcript note, by the other AI actions on that file.
- Translate has a new target language, Ukrainian (Latin), romanized by the official Ukrainian transliteration (as in passports). The Ukrainian interface stays in Cyrillic.

## 2.12.0

- Neurodian now draws scores itself: `music-abc` blocks in notes, the preview in Write a score or chords, and the confirmation before a block is changed (before and after) are drawn as staff notation, without another plugin. Clefs, key and time signatures, beams, ties, tuplets, repeats and endings, chord names and lyrics are drawn; the colors follow the theme. No playback.
- A new setting, Draw scores in notes (Automatic, On, Off), in Settings → AI actions. Automatic leaves the blocks to another plugin that draws them, such as ABC Music Notation. A change applies after Obsidian restarts.
- The shapes of the music signs are those of abcjs (MIT); no code of abcjs is included.

## 2.11.3

- AI action on text selected in a PDF or a note in reading view could be missing from the right-click menu and the command palette, depending on the window that was active when the plugin loaded; fixed.
- “AI actions” in menus, commands and the settings always starts with ✨.

## 2.11.2

- Read text or transcribe now runs **Opus** by default (with Codex: Strong with high effort), for the text of images, scanned PDF pages and video frames. A model set in the settings is used as before.

## 2.11.1

- **AI actions on images, audio and video**: on the line of an image, audio or video embed, the actions that add text work. An image goes to the AI as it is, which reads what it shows and the text in it; audio and video are read through their transcript (made first, and kept as a note, when there is none). The result goes below the embed; the file is not changed. Read text or transcribe and Turn a PDF into Markdown can be chosen in the AI actions menu at any time; away from an embed, a file is chosen.
- **AI actions on text selected in a PDF or in a note in reading view**: select text in the PDF viewer or in reading view and choose **AI action** in the right-click menu, or the command AI actions on the selected text: Summarize, Translate, Look up meaning, Explain, Diagram or table, Check the content and the instructions work there. The selected text is quoted, with a link to its page or heading, in the file’s memo note (“<name> memo”, made the first time and opened beside the file), and the result is written below the quote. Neither the PDF nor the note is changed.
- The progress of Read text or transcribe and Turn a PDF into Markdown shows a turning mark and the time since the start, updated every second.
- The English README now has the changes of 2.11.0.

## 2.11.0

- **Chat tabs**: open the chat in several tabs, each with its own conversation, provider, model and note to write to, running side by side. Open one with **+** on the tab bar or the command New chat tab; double-click to rename, drag to reorder, middle-click or × to close (a running tab is stopped after a confirmation). Running, waiting for its turn, waiting for approval, unread and failed are shown by an icon and to screen readers, not by colour only. **Open in the editor area** (right-click a tab) opens the tab as a tab of Obsidian, also in a split or another window. Settings → Chat tabs sets how many tabs run at the same time, 1 to 8 (3 by default); more wait for their turn. The tabs and their Claude Code and Codex sessions are kept across restarts (the lines of the conversation are not). The commands Next / Previous chat tab, Close chat tab and Open chat tab in the editor area can be given hotkeys (none by default).
  - **Careful with the same note or file in several tabs**: when two tabs write their conversation into the same note, the answers alternate (you are told when you send). When a tab asks to change a file that another running tab was allowed to change in its turn, the approval says so. With **Allow all requests** on, every running tab changes files without asking: don’t let tabs change the same file in parallel. One tab at a time can use the microphone.
- **Notifications of the operating system** when a chat answer is done, waits for approval or failed; when an AI action wrote, waits for your confirmation or failed; and when subscriptions collected something new. Each kind can be turned off (subscriptions are off by default); notifications can also stay quiet while Obsidian is in front, and be silent. They name only the tab or action and the note, never the answer or your text, and those within 5 seconds are merged into one. Clicking one opens its tab or the note written. Checked on macOS; **not yet checked on Windows and Linux.**
- **Embedded notes as the target**: with the cursor on a line `![[Note]]` (also with `#Heading` or `^id`), AI actions read what the embed shows. Actions that replace text show the change to the embedded note as a diff before writing, with how many other notes embed or link it, and the notice afterwards can put it back. Actions that add text write below the embed.
- **Reading PDFs**: on the line of a PDF embed, Translate, Summarize, Look up meaning, Explain, Diagram or table, Make a document, Check the content, the instructions and more read the PDF. Choose the pages; the result goes below the embed or into a new note, with links to the pages. Pages without text (scans) are read by AI from pictures and marked as not checked. Long PDFs are read in parts and put together. Password-protected PDFs cannot be read.
- **Turn a PDF into Markdown** (an AI action, also in the file menu of a PDF) rebuilds a PDF as a new note. **Structure with AI** marks headings, paragraphs, lists, tables and formulas and is checked against the PDF’s text: parts that keep less than 95% of its words or have numbers the PDF does not have are, after you confirm, replaced with the text copied without AI. **Copy without AI** builds headings and paragraphs from the size of the type and the spacing, and works also in folders AI cannot access. Choose the page breaks (links, comments or none) and whether pictures of the pages are saved. The PDF is not changed and no note is overwritten.
- **Read text or transcribe** (an AI action, also in the file menu): **images** — the AI copies the text it sees (images are taken by Codex, by OpenRouter models that read images, and by Claude Code through stream-json). **Audio** is transcribed with the method of voice input, with no limit on the length: long audio is cut at quiet points and written with times `[m:ss]`. The length, the memory needed and where it is sent are shown before it starts; stopped part way, you choose whether to write what was done. **Video**: the speech, and optionally the text on the screen, read by AI from frames at an interval. The result goes below the embed it was run on, into the note Neurodian holds in the chat, into a note that embeds the file (below the embed), or into a new note (an existing transcript can be replaced), the first of these being chosen.
- **Default models**: Run with instruction…, Run selected instruction (and Run and replace) and Diagram or table… now run **Opus** by default (with Codex: Strong with high effort). The action Run selected instruction picks also runs with this model. A model set in the settings is used as before.
- Make a document…: the general formats (handout, slides, table) are now first in the list of kinds.
- AI actions’ notices and confirmations show the note written to and how much. The version shown by the plugin could differ from manifest.json; fixed.

## 2.4.8

- **Make an image…** (in the AI actions menu, after Diagram or table…): **Infographic**, with every provider: the AI chooses the visual that shows the text best (a timeline, steps, a comparison, key figures with icons, a chart…) and draws it as an SVG, cleaned of anything that runs or loads from outside; numbers that are not in the text are drawn again, or reported. **Image**, with Codex only: a picture made with Codex’s image generation. An optional field takes instructions (layout, style, colours, language). The image is saved where Obsidian puts the note’s attachments and embedded below the text, in one of four sizes.
- **Embed content… ▸ Shopping** is turned off: it is no longer offered, as its results were not good enough. Shopping already embedded in notes is plain Markdown and still shows as before.

## 2.4.7

- **Embed content… ▸ Website** with words: words that say what is wanted (for example “Claude Code list of commands”) now show that page, from the official documentation or help when there is one, instead of the home page of the official website. A name alone still shows the home page (not a profile or about page), and a page in the language of the words is preferred.

## 2.4.6

- **AI actions: a model for every action.** Actions without their own model used to run on Claude Code’s default model (Opus or Fable for many accounts, slow for short tasks). Now Explain in detail, Add sources, Show related sources, Structure the note, Diagram or table…, Write code… and Collect the latest… use Sonnet (Make a document… already did), and the other actions use Haiku. On Codex the same actions use its default model with medium reasoning effort, and the others with low effort. A model you set in the settings is kept. The model field shows, greyed out, what is used when it is empty (on Codex, the reasoning effort).
- **Codex thinking effort in the panel**: Low, Medium, High, Extra high and Maximum. Minimal, which current Codex models refuse, is gone; a saved Minimal goes back to the default.
- **Use Obsidian’s accent color**: the description no longer calls Neurodian’s colour orange.

## 2.4.5

- **`/reset`** in the panel works like `/clear` (it is sent as `/clear`) and is listed with the same description.
- **Write code…**: CSV, JSON, XML and YAML are shown in bold, like the languages most people use.

## 2.4.4

- **Embed content… ▸ Shopping**: finds the product in the selection with web search and shows the top results, each with its image, name, price and shop; you choose the one to embed, as with Image. The note gets the product’s image, a link to its page, the price with the date it was seen, and the shop. The shops follow Obsidian’s language (Amazon.co.jp, Rakuten, Yahoo! Shopping… in Japanese; Amazon, Walmart, eBay… in English; Amazon.co.uk, Argos… in British English; JD.com, Tmall, Taobao… in Simplified Chinese, and so on for each language). Choose one shop, or **Recommended shops**; or type any other website, by its name or its address, in **Another website**. A product page’s address in the search field shows that product. In Simplified Chinese only shops that open from mainland China are asked for, and those are shown first. The menu lists **Video, Image, Shopping** in this order.
- **Write code…**: a new group, **Data formats & serialization**, with JSON, CSV, XML, YAML, TOML, TSV, NDJSON, Protocol Buffers and Apache Parquet. Data formats are written as data (the data in the selection, or data with the structure it describes); Protocol Buffers as a `.proto` file; Apache Parquet, a binary format, as a Python program (pyarrow) that writes the file.
- Embedded websites: the style sheet no longer names the `webview` element (a warning in the community review).

## 2.4.3

- **Make link card**: words inside a sentence become an ordinary link, and the card is put on the line after the end of their paragraph. The words always get the link, also when the action is set to Add below. A new setting, **Link card for words in a sentence** (Settings → AI actions), can keep the link only, as before.
- **Write code…**: the list opens at the language chosen (Python by default), so pressing Enter keeps it. The languages most people use are in bold: Python, Java, C++, SQL, C#, JavaScript, TypeScript, C, ShellScript, Go, R, PHP and Kotlin.
- **Diagram colours**: the colours of diagrams (branches of a mind map, slices of a pie, series of a chart) no longer change with the theme. They use the Okabe–Ito palette of colour-universal design, easy to tell apart also for colour-blind readers, in light and dark mode. Settings → AI actions → **Diagram colours** can return to the theme’s colours. It applies to every Mermaid diagram in the vault while Neurodian is on.
- **The AI actions button** (✨ in the chat panel) fades very slowly in and out (one cycle in six seconds), so it is easy to find. It stays still while pointed at, and when the system is set to reduce motion.

## 2.4.2

- **Write code…**: 45 programming languages, chosen from a list like the video sites of Embed video (pinned, recent, then all; type to search), in nine groups with the group beside each language: hardware description (Verilog, VHDL); systems and low-level (C++, C, Go, Rust, Assembly); enterprise and general-purpose object-oriented (Java, C#, Visual Basic, Groovy, COBOL, Delphi, Smalltalk); web and scripting (JavaScript, Python, TypeScript, ShellScript, PHP, Ruby, Lua, Perl, PowerShell, HTML, CSS); mobile apps (Kotlin, Dart, Swift, Objective-C); scientific computing and data analysis (R, MATLAB, Julia, Fortran); databases and logic (SQL, Prolog, Datalog); functional and concurrent (Scala, Elixir, Haskell, Lisp, Erlang, OCaml); proof assistants (Lean, Rocq, Agda). The language last used is chosen next time.
- **Collect the latest…** tells each piece of news once. Besides nearly the same titles, the AI names the news each page reports, so pages with different titles, or in other languages, on the same news are found too; the other pages are listed under the first in “Other reports on the same story”. A subscription also leaves out news it has already collected, even at a new address. A notice says how many were left out.

## 2.4.1

- **Enter a formula…**: the boxes of the formula field (a numerator, a denominator, an exponent…) can be reached with the mouse: click one to type into it, or use **← Previous box** and **Next box →** above the field. Clicks in the field did nothing before. The field also starts again after the plugin is updated or turned off and on, without restarting Obsidian.
- **Embed content… ▸ Website**: shows the website itself in the note, browsable as in a browser, with Back, Forward, Reload and Open in the browser. Give a URL, or words (the AI finds the official website). Sizes: **Fit the note** (the default), Extra large (1200 px), Large (960 px), Medium (720 px) or Small (480 px); the height follows at 4:3. The note gets a small `neurodian-web` code block with the address and the size; Neurodian draws it with the same kind of web view as Obsidian’s Web viewer, so sites that refuse to be shown in a frame (most large sites) are shown too. Without Neurodian the block shows the address.
- **Embed content…** lists **Link, Website, Video, Image, Map, Stock chart**, in this order and with these names.
- **Image**: the default size is **Medium** (480 px).
- **AI actions at the same time**: no limit by default. A limit (1–50) can be set in Settings → AI actions; leaving it empty means no limit. The old default of 2 becomes no limit.
- The folder of collected notes is now **`Neurodian Feed ✨`** by default. Its name can be changed in Settings → AI actions → Collect the latest…; the folder is renamed with its notes, and stays kept from chats. A vault that already has a `Neurodian Feed` folder keeps using it.

## 2.4.0

- **Make a document…** (specification rev. F, 5.5): a report, a handout, slides, a comparison table, an FAQ or a video script and storyboard, made from the selection (or the note) as a **new note** in the same folder, with a link to it below the text. A window shows the kind, the note’s name and folder first.
  - **Research on the web to fill in** is **on by default** (can be changed in the settings and each time). The AI searches the web and gives a source for each sentence; the plugin checks that every source exists (as Add sources does) and **matches each sentence against its web page**: the numbers and names of the sentence must be on the page (a name in a script the page does not use, such as a Japanese name against an English page, is not counted; full-width and half-width, thousands separators, decimal commas, %, 万 and million are read alike). Sentences that cannot be matched get “(not matched)” in their footnote, or can be left out. Papers and books cannot be read, so they are “No matching”. A callout at the top of the note counts sources and sentences of each kind.
  - The page text is only used for matching; it is not written or kept. Matching shows that the numbers and names are on the page, **not that the page supports the sentence**. Pages drawn with JavaScript may not be readable.
  - Notes made with web research get the properties `source: neurodian-web` and `created`. They are in an ordinary folder: see [Text from the web in your vault](#text-from-the-web-in-your-vault).
  - The waiting text says what it is doing (researching, checking the sources, matching, writing); × stops it and nothing is written. **Undo** in the notice moves the note to the trash.
- **Collect the latest…** (8): articles and videos on the topic of the selection, **published in a period** (24 hours, 7 days or 30 days). The plugin reads each page’s publication date itself (`article:published_time`, JSON-LD `datePublished`, `<time>`); pages outside the period or without a date that can be checked are not written, and the notice says how many. The same URL (also with tracking parameters) is written once, and reports with nearly the same title become one item with “Other reports on the same story”.
  - The notes go into `Neurodian Feed/<topic>/` (one note per collection by default, or one per item), and a link to them is added below the text. **Chats cannot read this folder**; **Mark as reviewed…** moves a note out.
  - **Keep sending (subscribe)** in the same window, or **Subscribe to this topic…** in the command palette, collects new items regularly while Obsidian is open. Subscriptions are listed in the settings, where they can be changed, disabled or **unsubscribed** (the notes are kept). URLs collected just before are not sent again.
- **Embed content…**: **Stock chart** (a TradingView chart, after the symbol is confirmed in TradingView’s symbol search) and **Image** (search Wikimedia Commons, Bing, 360 Images or pages found by AI, and **choose the image yourself** from the results, at one of four sizes: Extra large, Large, Medium or Small; the author and licence, or the page it came from, are written below it. Where Commons does not respond, as in mainland China, Bing is searched instead).
- **Make link card**: Baidu Baike, Fandom, Namuwiki, Wiktionary, Urban Dictionary, Kotobank and NAVER Knowledge Encyclopedia.

## 2.3.0

- **Enter a formula…** no longer uses the mosaic (specification rev. E). See [Enter a formula](#enter-a-formula).
  - **Mathematics and logic** are typed in a **formula field** (MathLive): `/` makes a fraction of the term before it, `^` an exponent, `_` a subscript, and → or Tab leaves them. A **LaTeX field** below shows the same formula and can be edited; the two follow each other. The icon at its top right copies the LaTeX.
  - **Chemistry** is typed on one line, such as `2H2 + O2 -> 2H2O`, and drawn with `\ce{}` as you type. A palette of 20 symbols and a **periodic table** (118 elements, their names in the interface language, atomic weights, blocks in colour) help you type. Hints by rules point out lower-case element symbols (`nacl` → `NaCl`; `co` → `Co` or `CO`) and a `+` without spaces, without sending anything.
  - **Palettes** of symbols show each symbol’s name and how to type it. **? How to type** lists the keys of each field; it opens by itself the first time (can be turned off).
  - **Tidy with AI** replaces Restore with AI: it sends only what is in the field and the field chosen, and only when you press it.
  - MathLive and its fonts are in `main.js` and `styles.css`: nothing is downloaded. It starts only when the panel first opens.
- **Embed content…**: link cards for **Medium**, **note**, **Bluesky** and **Twitch**; the sites are listed by estimated number of users.
- The thinking-effort button sits right after the model it applies to.

## 2.2.2

- **New accent colour**: the accent is now a light blue, #7EC7D8 in dark mode and a deeper #237A8E in light mode (text on it keeps 4.5:1 or more). The text being processed by an AI action and its progress use the same colour instead of purple.
- **AI actions stand out in the floating bar**: the ✨ button is larger than the other buttons (34 px, icon 21 px) and drawn in the accent colour.

## 2.2.1

- Fixes for Obsidian’s automated review of 2.2.0: the plugin description is within the 250-character limit again, and the formula panel’s reduced-motion style no longer uses `!important`. Nothing else changes.

## 2.2.0

- **Enter a formula…** (in the editor menu, **AI actions…** and the command palette) opens a panel for formulas. Type on the **mosaic**, a grid of cells with one symbol each: a numerator above a row of `−`, its denominator below, an exponent one row up, a subscript one row down. The formula is drawn as you type, computed at once (exact fractions, roots, Σ and ∏, trigonometric functions in radians or degrees, ±), and **Insert** writes it as `$…$` or `$$…$$` with its answer. See [Enter a formula](#enter-a-formula).
  - **Chemistry**: chemical equations are drawn with `\ce{}` (or the standard notation when mhchem is not available), checked for balance, given their coefficients, and every substance gets its molar mass (IUPAC standard atomic weights). A periodic table helps you type.
  - **Words**: type the name of a formula or law in any of the interface languages (“quadratic formula”, “三平方の定理”, “Ohmsches Gesetz”). The built-in collection of 52 formulas answers first, without the network; then Wikidata, and last the AI (marked as such).
  - **Restore with AI** sends only the symbols of the mosaic and their positions, and shows up to three candidates with what each changed.
  - Computing, balancing and the collection send nothing and work in folders AI cannot access; restoring and asking AI do not.
- **Diagram or table…** now offers **63 formats in 9 groups** (tables and lists, flows, hierarchies, figures, time and planning, comparing and deciding, relations and causes, analysis frameworks, system design), from a picker:
  - **Automatic** is first: the AI chooses among the formats that fit the text (charts only when it has numbers, a Gantt chart only when it has dates or durations) and says which it chose. Then your **pinned** formats (up to 10, in the order you pin them; reorder them in the settings), the five **recently used**, and the nine groups.
  - **Filter** by name in the interface language or in English, or by another name (“Ishikawa”, “why tree”, “power interest grid”). Formats that neither Mermaid nor Markdown can draw (area chart, scatter plot, heat map, funnel…) are named with the format offered instead.
  - A **request** field (up to 200 characters, the last ten offered again) says how to make it: “ascending”, “horizontal”, “in English”. It cannot change the format; what could not be done is reported.
  - Charts, the Gantt chart, PERT, the decision tree and the weighted matrix are built by the plugin from data the AI returns, and **every number must be in the selected text** (dates and durations too, including “next Tuesday” or “3 days”): otherwise nothing is written. The plugin computes histogram classes, Pareto shares, the burndown ideal line, the PERT critical path, weighted totals and ranks, and expected values. Without numbers or dates these formats are refused before anything is sent.
  - Frameworks (SWOT, PEST, KPT, 3C, 5W1H, empathy map…) are written as Markdown tables.
  - Which formats this Obsidian can draw is checked once per Obsidian version (Obsidian 1.15 draws Mermaid with its own renderer, Pele, whose layout differs from GitHub’s). A format it cannot draw uses a replacement (a swimlane as a flowchart with lanes) or is hidden.
  - **Diagram or table…** can now be chosen by **Run selected instruction** too. **Name a format** is gone: type the name in the filter instead.
- **Braille tables are back in `main.js`**: the plugin no longer downloads anything at run time (Obsidian’s developer policies do not allow a plugin to fetch its own dependencies). A `braille-tables.json` downloaded by 2.0 or 2.1 is removed from the plugin folder, and **Delete braille tables** is gone from the settings.
- **Decimal mark and multiplication sign** (Settings → AI actions → Enter a formula…): automatic by interface language (`3,14` and `·` for German, French, Spanish and others), or chosen.
- The README now lists every external service with its purpose, and every file the plugin uses outside the vault (see [Files outside the vault](#files-outside-the-vault)).

## 2.1.7

- **AI actions from the chat**: a ✨ **AI actions** button in every display (in the floating bar’s second row; next to Add files in the sidebars, at the bottom and on the full page) opens the same actions as the editor menu, for the selected text (or the line with the cursor) of the note being edited. The note keeps its selection while you use the chat.
- The minimized floating bar is now a speech-bubble button (✨ is AI actions).

## 2.1.6

- After you drag the minimized round button, the floating bar opens where you put it (before, it opened where it was before). The button and the bar share one place: the corner nearest to it and the distance from that corner. In a narrow window the bar moves just enough to stay inside it.
- When the writing into the note starts (your message is written, before the answer comes), the note scrolls to that line, in the editor and in reading view. When the answer is written it scrolls to the answer as before. If you edit that note while waiting, it does not move.
- An AI action whose result is written where you cannot see it (you scrolled away while it ran) scrolls the editor just enough to show it.

## 2.1.5

- In **Diagram or table…**, the field under the list is now **Name a format**: type the form you want, such as a Gantt chart, a pie chart, a radar chart or a to-do list, and press Enter or **Create**. The AI makes it with Mermaid when Mermaid can draw it (checked before it is written), and otherwise as Markdown (a table, a checklist, a list). Nothing needs another plugin. (2.1.4 asked for a drawing program’s name instead.)

## 2.1.3

- **Diagram or table…** has two new choices, in this order: Mermaid diagram, Table, **Graph**, **Task management**, Bullet list.
  - **Graph** draws the figures in the text; the AI picks the kind (bar, line, pie, scatter, radar, Sankey or treemap). It uses only the numbers in the text; if there are none it says so.
  - **Task management** picks the view that fits the work in the text: checklist, kanban, Gantt chart, WBS, PERT chart, burndown chart or timeline. It does not invent dates, durations or progress.
  - Everything except the checklist is drawn with the Mermaid that comes with Obsidian, and is checked before it is written. If it cannot be drawn, a graph becomes a table of its figures and a task view becomes a checklist.
  - **Name a format** (the field under the list) makes any other form you type, such as a Gantt chart, a pie chart, a radar chart or a to-do list: with Mermaid when it can draw it, otherwise in Markdown. The last five are offered again.
- **The minimized floating bar can be moved**: drag the round button (or use the arrow keys; Home puts it back). The bar opens where you put the button. Or choose Settings → Neurodian → **When minimized** → **Status bar tab**: the bar then folds into the Neurodian tab at the bottom right (desktop only), which shows a dot for a kept draft and opens the bar again.

## 2.1.2

- **Make link card** asks what to link to: the **Official website** (as before), or, in order of estimated users, Facebook, Instagram, YouTube, TikTok, **Wikipedia** (in Obsidian’s language), WeChat, Telegram, Snapchat, Douyin, Kuaishou, X (Twitter), Weibo, QQ, Twitch, Medium, note, **Encyclopædia Britannica** or Bluesky (an official account on the social networks and blogs). The choice is remembered.
- **Embed…** is now **Embed content…**, first in its group. **Structure the note** comes first in its group, above Add tags and links.
- **Explain in detail** always searches the web.
- The floating bar has its own buttons for **thinking effort** (bars show the level: more bars, more thinking), **display** (floating, sidebars, bottom, full page) and **Minimize**, which folds the bar into a round button at its corner (the draft is kept; a dot shows there is one).
- Thinking effort levels are translated into every interface language.

## 2.1

- **New AI actions**: **Explain in detail**, **Add tags and links…**, **Add sources**, **Show related sources** and **Structure the note** (see [AI actions](#ai-actions)). Those that change more than the selected text first show what they will do: a list to tick for tags, links and footnotes, and the text before and after for Structure the note.
- **Embed content…** takes the place of Make link card, Embed video and Embed map in the editor menu: choose the kind after it. Their commands stay in the command palette.
- **Turn into code…** is now **Write code…**, for a piece of code: a regular expression, a query, a shell command, a configuration file or one function.
- **The editor menu can be arranged**: show, hide and reorder the actions and separators under Settings → AI actions → **Editor menu items**. Hidden actions stay in **AI actions…**.
- **Braille**: only the braille tables (data) were downloaded, as `braille-tables.json`; the code of liblouis was in `main.js`. (2.2.0 puts the tables back in `main.js`.)
- The new actions have no command of their own yet (their IDs will be fixed in a later version); use the editor menu or **AI actions…**.

## 2.0

- **AI actions come first.** Select text, choose **AI actions ▸** in the editor menu, and the checked result is written into the note. The AI never gets your vault: actions run without tools in an empty folder outside it, and what they return is checked (URLs respond, videos exist, diagrams draw) before anything is written.
- **The chat is a floating input bar** at the bottom right of the editor. Its conversation opens above it when you want it, and the chat can also be shown in the right or left sidebar, under the editor, or as a full page (see [Where the chat is shown](#where-the-chat-is-shown)).
- **Light mode**: the panel follows the colours of your Obsidian theme, with one accent colour (or Obsidian’s own, in the settings).
- **Folders AI cannot access** now apply to AI actions too.
- **Braille tables were downloaded when first used** (until 2.2.0, which puts them back in `main.js`).

**Coming from 1.x?** Your settings are kept. The first start of 2.0 shows a notice with **Use the previous layout (full width at the bottom)**; the same choice is in Settings → Neurodian → **Display** at any time.
