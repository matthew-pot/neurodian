# Neurodian 2.12.12

AI actions on the text of your notes, with Claude Code, Codex or OpenRouter: translate, proofread, summarize, the AI dictionary, explain (briefly or in detail), add tags, links and sources, structure a note, turn text into a diagram, a table or code, embed a link card, a video or a map, or run an instruction you wrote in the note. Results are checked before they are written, the AI never gets access to your vault, and your instructions stay in the note. A chat is at hand too, in a floating input bar, and can write the conversation into your notes.

**Run with instruction…** — select text, type what to do, and the result appears below it:

![A list of stops turned into a table with suggested times by Run with instruction](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-run-with-instruction.gif)

**Translate, Proofread, Summarize and Look up meaning**, one after another:

![Translate into French, Proofread, Summarize and Look up meaning run in turn on one note](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-3-ai-actions.gif)

The chat, writing a question and its answer into the note:

![A question sent from the chat and Claude Code's answer, both written into the note](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-chat-to-note.gif)

*In these recordings, some waiting time for the AI is sped up. They show version 1.x, where the chat was a panel at the bottom of the window; from 2.0 it is a floating input bar by default.*

For Obsidian desktop 1.11.4 or later. Open and close the chat with the **Neurodian** tab in the status bar, or with **Neurodian: Terminal** in the command palette.

A Japanese version of this document is in [README.ja.md](README.ja.md).

> **Not affiliated with Anthropic, OpenAI or OpenRouter.** This is an independent plugin. It starts the Claude Code and Codex programs that you install yourself and does not include or redistribute their software. See [NOTICE](NOTICE).

## What’s new in 2.12.12

- **AI actions sometimes missing from the right-click menu of a PDF: fixed.**
  - The PDF viewer takes the right-click and shows its menu a moment later. When that menu was late, or did not come, the AI actions were not shown. They now wait for it, and after 0.7 seconds show a menu of their own (joining the PDF’s if it still comes).
  - With nothing selected, a right-click on a page of a PDF offers **AI action on this page**, on all the text of that page (a scanned page without text says so).
  - Text selected in a PDF or a note placed on a canvas works too.
  - The invisible control characters some PDFs put between words count as spaces.
- **Chat: Write to note is now Write to current note, with a Write to a new note switch below it** (off by default). When it is on, each chat thread gets a new note of its own (named after its first question) and all of that thread goes there; a new conversation makes the next note. Only one of the two switches is on at a time.

## What’s new in 2.12.11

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

## What’s new in 2.12.10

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

## What’s new in 2.12.9

- **Edits take the note’s context into account** (on by default). Almost every AI action is sent the note around the text, so that terms, names, tone and what comes before and after are taken into account; only the text itself is changed. Turn it off with Read the text in the context of the note in the settings; Note text sent as context sets how much is sent (10,000 characters by default; for a longer note, only the part around the text). Actions on the whole note, those that read an embed, a PDF or audio, and Run selected instruction (which already sends the note) do not get it.
- **The menu follows what is selected.** When it opens, it checks whether the cursor is in a code block, on an embed, with nothing selected or with text selected, and puts at the top level only the actions that fit; the others are in **More AI actions** at the end, so the menu is about half as long. Turn off Show first the actions that fit in the settings to list everything as before.
- **Every item of the menu is a command.** Explain (briefly, in detail), Add sources, Show related sources, Debug code, Add readings (ruby), Highlight the key points, Structure the note, Add tags and links…, Make a document…, Embed content from words, Make an image…, embedding a website, a stock chart or an image, and Quiz and Flashcards, which were only in the right-click menu, can now be run from the command palette and given hotkeys. Run a saved instruction chooses one of the saved instructions, and the first ten each have a command (Saved instruction 1: …).

## What’s new in 2.12.8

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

## What’s new in 2.12.7

- **Long audio and video no longer stop Obsidian.** The audio used to be decoded whole inside Obsidian: hours of it (a 5½-hour stream, for example) took gigabytes, and Obsidian dimmed and stopped answering.
  - The audio is now converted outside Obsidian into a 16 kHz mono WAV file, read from disk about 10 minutes at a time. Obsidian holds one part at a time, whatever the length.
  - The conversion uses afconvert, part of macOS, and ffmpeg on Windows and Linux (also on macOS for what afconvert does not read, such as WebM). Install ffmpeg yourself (Windows: `winget install ffmpeg`, Linux: `sudo apt install ffmpeg`); installing yt-dlp with winget often installs it too.
  - Without ffmpeg, the audio is decoded inside Obsidian as before, up to 90 minutes: anything longer stops before Obsidian does, with how to install ffmpeg.
  - For audio and video files of the vault and for videos from sites alike. whisper.cpp reads the converted WAV directly.
- Temporary folders left by an Obsidian stopped while working are deleted at the next start.

## What’s new in 2.12.6

- After choosing Read text or transcribe (or another action) on a video from a site, Run could stay disabled without saying why.
  - Run is always available. Without the first-time agreement, it says what is missing.
  - It works before the video has been looked up (yt-dlp takes about 10 seconds); the lookup is waited for before taking the audio.
- The form for a video from a site opens at once (about 1 second instead of 8): yt-dlp is found by its file, not by running it.
- Every wait shows the turning mark, what is being done and the time so far (getting ready, looking the video up, before taking the audio starts).
- The star of the "✨ AI actions" button over a video has the colour of the chat's star and fades in and out as slowly (still while pointed at; not at all when the system asks for less motion).

## What’s new in 2.12.5

- Summarize is now named "Summarize text or content" (menus and command), as it also summarizes embedded PDFs, audio, video and videos from video sites, not only the text of a note. The same in every language.

## What’s new in 2.12.4

- **AI actions on videos embedded from video sites**: hovering a video embedded in a note from YouTube or another site (an `<iframe>` or `![](URL)`) shows a "✨ AI actions" button at its top left, with Read text or transcribe, Summarize, Translate, Explain and more. A right-click on the video goes to its player, hence the button. The actions also work from the command palette with the cursor on the video's line.
  - The audio of the video is taken with [yt-dlp](https://github.com/yt-dlp/yt-dlp) into a temporary folder, transcribed with the speech engine chosen, and deleted. Install yt-dlp yourself (macOS: `brew install yt-dlp`, Windows: `winget install yt-dlp`). Besides YouTube, it works on the sites yt-dlp supports, such as Vimeo, bilibili and TikTok.
  - Summarize and the other actions make the transcript first (written where you choose) and read it. Their result is written below the video.
  - **Please note**: taking a video can be against the terms of its site (YouTube’s, for example) and against copyright. Check them, and use this **on your own responsibility**. The form says so every time, and asks for your agreement the first time.

## What’s new in 2.12.3

- **Read text or transcribe on an embed by right-click**: the "✨ AI actions" menu of a PDF or a note embedded in a note now has Read text or transcribe.
  - A PDF: the text of the pages chosen, each under a link to its page (in a collapsed callout). Scanned pages without text are read from their picture by AI.
  - A note: every image, audio and video embedded in that note, read or transcribed one after another. Written below the embed right-clicked (each under a link to its file), at the end of the note held in the chat, or inside the embedded note below each embed. Each is written when it is done, so what was done before Stop stays. Files in folders AI cannot access are left out.
  - The same from the line of a PDF or note embed in the editor.
- In reading view, the menu of a right-click on an image (only "✨ AI actions") was at once hidden by Obsidian’s image menu: the item now joins Obsidian’s menu.
- Stop could do nothing while a scanned PDF page was being prepared (for example while the Obsidian window was hidden).

## What’s new in 2.12.2

- **Add readings (ruby)**: a new AI action, below Translate. Choose Latin or Hiragana. Latin gives the words written in other scripts their reading in Latin letters (Japanese in Hepburn romaji, Chinese in pinyin with tone marks, Korean in the Revised Romanization, Russian, Arabic and others in their standard romanization); Hiragana gives the kanji their reading. Written as HTML ruby (`<ruby>漢字<rt>かんじ</rt></ruby>`): reading view and Live Preview show the reading in small letters above the word. The text itself is not changed, and code, formulas, links, URLs, tags and ruby already there get none.
- **AI actions on an embed by right-click**: right-click a note, PDF, image, audio or video embedded in a note, in editing or reading view, for ✨ AI actions on that embed (the result goes below it, wherever the cursor is). On an image in editing view they join Obsidian’s image menu.
- Text selected in an embedded PDF or note has AI actions in editing view too. Text selected in an embedded note is the text of that note, not of the note it is embedded in.
- Bengali (India) is no longer in bold among the target languages of Translate.

## What’s new in 2.12.1

- Read text or transcribe is one of the AI actions: in the file menu of an image, audio or video file it is in ✨ AI actions too.
- Where Read text or transcribe writes is chosen in its form, the first of these being chosen: below the embed it was run on; at the end of the note Neurodian holds in the chat, with a link to the file (the note of a tab that no longer follows the note opened, once its conversation has started); below the embed in a note that embeds the file; a new transcript note.
- A transcript of audio or video written in a note is a marked callout, used again, like a transcript note, by the other AI actions on that file.
- Translate has a new target language, Ukrainian (Latin), romanized by the official Ukrainian transliteration (as in passports). The Ukrainian interface stays in Cyrillic.

## What’s new in 2.12.0

- Neurodian now draws scores itself: `music-abc` blocks in notes, the preview in Write a score or chords, and the confirmation before a block is changed (before and after) are drawn as staff notation, without another plugin. Clefs, key and time signatures, beams, ties, tuplets, repeats and endings, chord names and lyrics are drawn; the colors follow the theme. No playback.
- A new setting, Draw scores in notes (Automatic, On, Off), in Settings → AI actions. Automatic leaves the blocks to another plugin that draws them, such as ABC Music Notation. A change applies after Obsidian restarts.
- The shapes of the music signs are those of abcjs (MIT); no code of abcjs is included.

## What’s new in 2.11.3

- AI action on text selected in a PDF or a note in reading view could be missing from the right-click menu and the command palette, depending on the window that was active when the plugin loaded; fixed.
- “AI actions” in menus, commands and the settings always starts with ✨.

## What’s new in 2.11.2

- Read text or transcribe now runs **Opus** by default (with Codex: Strong with high effort), for the text of images, scanned PDF pages and video frames. A model set in the settings is used as before.

## What’s new in 2.11.1

- **AI actions on images, audio and video**: on the line of an image, audio or video embed, the actions that add text work. An image goes to the AI as it is, which reads what it shows and the text in it; audio and video are read through their transcript (made first, and kept as a note, when there is none). The result goes below the embed; the file is not changed. Read text or transcribe and Turn a PDF into Markdown can be chosen in the AI actions menu at any time; away from an embed, a file is chosen.
- **AI actions on text selected in a PDF or in a note in reading view**: select text in the PDF viewer or in reading view and choose **AI action** in the right-click menu, or the command AI actions on the selected text: Summarize, Translate, Look up meaning, Explain, Diagram or table, Check the content and the instructions work there. The selected text is quoted, with a link to its page or heading, in the file’s memo note (“<name> memo”, made the first time and opened beside the file), and the result is written below the quote. Neither the PDF nor the note is changed.
- The progress of Read text or transcribe and Turn a PDF into Markdown shows a turning mark and the time since the start, updated every second.
- The English README now has the changes of 2.11.0.

## What’s new in 2.11.0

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

## What’s new in 2.4.8

- **Make an image…** (in the AI actions menu, after Diagram or table…): **Infographic**, with every provider: the AI chooses the visual that shows the text best (a timeline, steps, a comparison, key figures with icons, a chart…) and draws it as an SVG, cleaned of anything that runs or loads from outside; numbers that are not in the text are drawn again, or reported. **Image**, with Codex only: a picture made with Codex’s image generation. An optional field takes instructions (layout, style, colours, language). The image is saved where Obsidian puts the note’s attachments and embedded below the text, in one of four sizes.
- **Embed content… ▸ Shopping** is turned off: it is no longer offered, as its results were not good enough. Shopping already embedded in notes is plain Markdown and still shows as before.

## What’s new in 2.4.7

- **Embed content… ▸ Website** with words: words that say what is wanted (for example “Claude Code list of commands”) now show that page, from the official documentation or help when there is one, instead of the home page of the official website. A name alone still shows the home page (not a profile or about page), and a page in the language of the words is preferred.

## What’s new in 2.4.6

- **AI actions: a model for every action.** Actions without their own model used to run on Claude Code’s default model (Opus or Fable for many accounts, slow for short tasks). Now Explain in detail, Add sources, Show related sources, Structure the note, Diagram or table…, Write code… and Collect the latest… use Sonnet (Make a document… already did), and the other actions use Haiku. On Codex the same actions use its default model with medium reasoning effort, and the others with low effort. A model you set in the settings is kept. The model field shows, greyed out, what is used when it is empty (on Codex, the reasoning effort).
- **Codex thinking effort in the panel**: Low, Medium, High, Extra high and Maximum. Minimal, which current Codex models refuse, is gone; a saved Minimal goes back to the default.
- **Use Obsidian’s accent color**: the description no longer calls Neurodian’s colour orange.

## What’s new in 2.4.5

- **`/reset`** in the panel works like `/clear` (it is sent as `/clear`) and is listed with the same description.
- **Write code…**: CSV, JSON, XML and YAML are shown in bold, like the languages most people use.

## What’s new in 2.4.4

- **Embed content… ▸ Shopping**: finds the product in the selection with web search and shows the top results, each with its image, name, price and shop; you choose the one to embed, as with Image. The note gets the product’s image, a link to its page, the price with the date it was seen, and the shop. The shops follow Obsidian’s language (Amazon.co.jp, Rakuten, Yahoo! Shopping… in Japanese; Amazon, Walmart, eBay… in English; Amazon.co.uk, Argos… in British English; JD.com, Tmall, Taobao… in Simplified Chinese, and so on for each language). Choose one shop, or **Recommended shops**; or type any other website, by its name or its address, in **Another website**. A product page’s address in the search field shows that product. In Simplified Chinese only shops that open from mainland China are asked for, and those are shown first. The menu lists **Video, Image, Shopping** in this order.
- **Write code…**: a new group, **Data formats & serialization**, with JSON, CSV, XML, YAML, TOML, TSV, NDJSON, Protocol Buffers and Apache Parquet. Data formats are written as data (the data in the selection, or data with the structure it describes); Protocol Buffers as a `.proto` file; Apache Parquet, a binary format, as a Python program (pyarrow) that writes the file.
- Embedded websites: the style sheet no longer names the `webview` element (a warning in the community review).

## What’s new in 2.4.3

- **Make link card**: words inside a sentence become an ordinary link, and the card is put on the line after the end of their paragraph. The words always get the link, also when the action is set to Add below. A new setting, **Link card for words in a sentence** (Settings → AI actions), can keep the link only, as before.
- **Write code…**: the list opens at the language chosen (Python by default), so pressing Enter keeps it. The languages most people use are in bold: Python, Java, C++, SQL, C#, JavaScript, TypeScript, C, ShellScript, Go, R, PHP and Kotlin.
- **Diagram colours**: the colours of diagrams (branches of a mind map, slices of a pie, series of a chart) no longer change with the theme. They use the Okabe–Ito palette of colour-universal design, easy to tell apart also for colour-blind readers, in light and dark mode. Settings → AI actions → **Diagram colours** can return to the theme’s colours. It applies to every Mermaid diagram in the vault while Neurodian is on.
- **The AI actions button** (✨ in the chat panel) fades very slowly in and out (one cycle in six seconds), so it is easy to find. It stays still while pointed at, and when the system is set to reduce motion.

## What’s new in 2.4.2

- **Write code…**: 45 programming languages, chosen from a list like the video sites of Embed video (pinned, recent, then all; type to search), in nine groups with the group beside each language: hardware description (Verilog, VHDL); systems and low-level (C++, C, Go, Rust, Assembly); enterprise and general-purpose object-oriented (Java, C#, Visual Basic, Groovy, COBOL, Delphi, Smalltalk); web and scripting (JavaScript, Python, TypeScript, ShellScript, PHP, Ruby, Lua, Perl, PowerShell, HTML, CSS); mobile apps (Kotlin, Dart, Swift, Objective-C); scientific computing and data analysis (R, MATLAB, Julia, Fortran); databases and logic (SQL, Prolog, Datalog); functional and concurrent (Scala, Elixir, Haskell, Lisp, Erlang, OCaml); proof assistants (Lean, Rocq, Agda). The language last used is chosen next time.
- **Collect the latest…** tells each piece of news once. Besides nearly the same titles, the AI names the news each page reports, so pages with different titles, or in other languages, on the same news are found too; the other pages are listed under the first in “Other reports on the same story”. A subscription also leaves out news it has already collected, even at a new address. A notice says how many were left out.

## What’s new in 2.4.1

- **Enter a formula…**: the boxes of the formula field (a numerator, a denominator, an exponent…) can be reached with the mouse: click one to type into it, or use **← Previous box** and **Next box →** above the field. Clicks in the field did nothing before. The field also starts again after the plugin is updated or turned off and on, without restarting Obsidian.
- **Embed content… ▸ Website**: shows the website itself in the note, browsable as in a browser, with Back, Forward, Reload and Open in the browser. Give a URL, or words (the AI finds the official website). Sizes: **Fit the note** (the default), Extra large (1200 px), Large (960 px), Medium (720 px) or Small (480 px); the height follows at 4:3. The note gets a small `neurodian-web` code block with the address and the size; Neurodian draws it with the same kind of web view as Obsidian’s Web viewer, so sites that refuse to be shown in a frame (most large sites) are shown too. Without Neurodian the block shows the address.
- **Embed content…** lists **Link, Website, Video, Image, Map, Stock chart**, in this order and with these names.
- **Image**: the default size is **Medium** (480 px).
- **AI actions at the same time**: no limit by default. A limit (1–50) can be set in Settings → AI actions; leaving it empty means no limit. The old default of 2 becomes no limit.
- The folder of collected notes is now **`Neurodian Feed ✨`** by default. Its name can be changed in Settings → AI actions → Collect the latest…; the folder is renamed with its notes, and stays kept from chats. A vault that already has a `Neurodian Feed` folder keeps using it.

## What’s new in 2.4.0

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

## What’s new in 2.3.0

- **Enter a formula…** no longer uses the mosaic (specification rev. E). See [Enter a formula](#enter-a-formula).
  - **Mathematics and logic** are typed in a **formula field** (MathLive): `/` makes a fraction of the term before it, `^` an exponent, `_` a subscript, and → or Tab leaves them. A **LaTeX field** below shows the same formula and can be edited; the two follow each other. The icon at its top right copies the LaTeX.
  - **Chemistry** is typed on one line, such as `2H2 + O2 -> 2H2O`, and drawn with `\ce{}` as you type. A palette of 20 symbols and a **periodic table** (118 elements, their names in the interface language, atomic weights, blocks in colour) help you type. Hints by rules point out lower-case element symbols (`nacl` → `NaCl`; `co` → `Co` or `CO`) and a `+` without spaces, without sending anything.
  - **Palettes** of symbols show each symbol’s name and how to type it. **? How to type** lists the keys of each field; it opens by itself the first time (can be turned off).
  - **Tidy with AI** replaces Restore with AI: it sends only what is in the field and the field chosen, and only when you press it.
  - MathLive and its fonts are in `main.js` and `styles.css`: nothing is downloaded. It starts only when the panel first opens.
- **Embed content…**: link cards for **Medium**, **note**, **Bluesky** and **Twitch**; the sites are listed by estimated number of users.
- The thinking-effort button sits right after the model it applies to.

## What’s new in 2.2.2

- **New accent colour**: the accent is now a light blue, #7EC7D8 in dark mode and a deeper #237A8E in light mode (text on it keeps 4.5:1 or more). The text being processed by an AI action and its progress use the same colour instead of purple.
- **AI actions stand out in the floating bar**: the ✨ button is larger than the other buttons (34 px, icon 21 px) and drawn in the accent colour.

## What’s new in 2.2.1

- Fixes for Obsidian’s automated review of 2.2.0: the plugin description is within the 250-character limit again, and the formula panel’s reduced-motion style no longer uses `!important`. Nothing else changes.

## What’s new in 2.2.0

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

## What’s new in 2.1.7

- **AI actions from the chat**: a ✨ **AI actions** button in every display (in the floating bar’s second row; next to Add files in the sidebars, at the bottom and on the full page) opens the same actions as the editor menu, for the selected text (or the line with the cursor) of the note being edited. The note keeps its selection while you use the chat.
- The minimized floating bar is now a speech-bubble button (✨ is AI actions).

## What’s new in 2.1.6

- After you drag the minimized round button, the floating bar opens where you put it (before, it opened where it was before). The button and the bar share one place: the corner nearest to it and the distance from that corner. In a narrow window the bar moves just enough to stay inside it.
- When the writing into the note starts (your message is written, before the answer comes), the note scrolls to that line, in the editor and in reading view. When the answer is written it scrolls to the answer as before. If you edit that note while waiting, it does not move.
- An AI action whose result is written where you cannot see it (you scrolled away while it ran) scrolls the editor just enough to show it.

## What’s new in 2.1.5

- In **Diagram or table…**, the field under the list is now **Name a format**: type the form you want, such as a Gantt chart, a pie chart, a radar chart or a to-do list, and press Enter or **Create**. The AI makes it with Mermaid when Mermaid can draw it (checked before it is written), and otherwise as Markdown (a table, a checklist, a list). Nothing needs another plugin. (2.1.4 asked for a drawing program’s name instead.)

## What’s new in 2.1.3

- **Diagram or table…** has two new choices, in this order: Mermaid diagram, Table, **Graph**, **Task management**, Bullet list.
  - **Graph** draws the figures in the text; the AI picks the kind (bar, line, pie, scatter, radar, Sankey or treemap). It uses only the numbers in the text; if there are none it says so.
  - **Task management** picks the view that fits the work in the text: checklist, kanban, Gantt chart, WBS, PERT chart, burndown chart or timeline. It does not invent dates, durations or progress.
  - Everything except the checklist is drawn with the Mermaid that comes with Obsidian, and is checked before it is written. If it cannot be drawn, a graph becomes a table of its figures and a task view becomes a checklist.
  - **Name a format** (the field under the list) makes any other form you type, such as a Gantt chart, a pie chart, a radar chart or a to-do list: with Mermaid when it can draw it, otherwise in Markdown. The last five are offered again.
- **The minimized floating bar can be moved**: drag the round button (or use the arrow keys; Home puts it back). The bar opens where you put the button. Or choose Settings → Neurodian → **When minimized** → **Status bar tab**: the bar then folds into the Neurodian tab at the bottom right (desktop only), which shows a dot for a kept draft and opens the bar again.

## What’s new in 2.1.2

- **Make link card** asks what to link to: the **Official website** (as before), or, in order of estimated users, Facebook, Instagram, YouTube, TikTok, **Wikipedia** (in Obsidian’s language), WeChat, Telegram, Snapchat, Douyin, Kuaishou, X (Twitter), Weibo, QQ, Twitch, Medium, note, **Encyclopædia Britannica** or Bluesky (an official account on the social networks and blogs). The choice is remembered.
- **Embed…** is now **Embed content…**, first in its group. **Structure the note** comes first in its group, above Add tags and links.
- **Explain in detail** always searches the web.
- The floating bar has its own buttons for **thinking effort** (bars show the level: more bars, more thinking), **display** (floating, sidebars, bottom, full page) and **Minimize**, which folds the bar into a round button at its corner (the draft is kept; a dot shows there is one).
- Thinking effort levels are translated into every interface language.

## What’s new in 2.1

- **New AI actions**: **Explain in detail**, **Add tags and links…**, **Add sources**, **Show related sources** and **Structure the note** (see [AI actions](#ai-actions)). Those that change more than the selected text first show what they will do: a list to tick for tags, links and footnotes, and the text before and after for Structure the note.
- **Embed content…** takes the place of Make link card, Embed video and Embed map in the editor menu: choose the kind after it. Their commands stay in the command palette.
- **Turn into code…** is now **Write code…**, for a piece of code: a regular expression, a query, a shell command, a configuration file or one function.
- **The editor menu can be arranged**: show, hide and reorder the actions and separators under Settings → AI actions → **Editor menu items**. Hidden actions stay in **AI actions…**.
- **Braille**: only the braille tables (data) were downloaded, as `braille-tables.json`; the code of liblouis was in `main.js`. (2.2.0 puts the tables back in `main.js`.)
- The new actions have no command of their own yet (their IDs will be fixed in a later version); use the editor menu or **AI actions…**.

## What’s new in 2.0

- **AI actions come first.** Select text, choose **AI actions ▸** in the editor menu, and the checked result is written into the note. The AI never gets your vault: actions run without tools in an empty folder outside it, and what they return is checked (URLs respond, videos exist, diagrams draw) before anything is written.
- **The chat is a floating input bar** at the bottom right of the editor. Its conversation opens above it when you want it, and the chat can also be shown in the right or left sidebar, under the editor, or as a full page (see [Where the chat is shown](#where-the-chat-is-shown)).
- **Light mode**: the panel follows the colours of your Obsidian theme, with one accent colour (or Obsidian’s own, in the settings).
- **Folders AI cannot access** now apply to AI actions too.
- **Braille tables were downloaded when first used** (until 2.2.0, which puts them back in `main.js`).

**Coming from 1.x?** Your settings are kept. The first start of 2.0 shows a notice with **Use the previous layout (full width at the bottom)**; the same choice is in Settings → Neurodian → **Display** at any time.

## Install and update

1. If you use an earlier version, disable it under **Community plugins** in Obsidian's settings.
2. Download `Neurodian-2.3.0.zip` from the [release](https://github.com/matthew-pot/neurodian/releases/tag/2.3.0), unzip it, and copy everything inside its `note-cli` folder to `.obsidian/plugins/note-cli/` in your vault. Voice input on a Mac also needs the included `NoteSpeech.app`. Keep your existing `data.json`. The plugin ID is the same as in earlier versions.
3. Restart Obsidian and enable Neurodian under **Community plugins**.
4. Open a Markdown note, click the **Neurodian** tab in the status bar, and choose a provider.

The release also carries `main.js`, `manifest.json` and `styles.css` on their own. They are enough for everything except the macOS on-device speech recognition, which needs `NoteSpeech.app` in the plugin folder. The braille tables, the formula collection and the table of the elements are inside `main.js`: the plugin downloads nothing when it runs.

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

`-----` is placed before each question, and `=====` before and after each answer. Your messages are headed with **You** (in Obsidian’s language), or with the name set in **Your name** in the settings. Each answer is headed with the provider and the model that answered, by the name the provider gives it (for example **Claude Code · Opus 5.5**). The model box also shows Claude Code’s names for its models (Opus 5.5, Fable 5.2, …), while the alias (`opus`, `fable`) is what is passed to Claude Code. The time shown is the local time on your computer when the answer finished, followed by its time zone, for example (JST). By default each answer shows its date and time, both in the panel and in the note; turn this off with **Answer timestamps** in the settings. With English (GB), dates are day/month/year and times use the 24-hour clock.

The conversation in the panel is kept per note and per provider, and is cleared when the plugin restarts. With both **Write to current note** and **Write to a new note** off, nothing is written to the Markdown. Claude Code and Codex save their sessions according to each CLI's own settings.

## AI actions

Run AI on the selected text (or the line with the cursor; the whole note for Add tags and links and Structure the note) from **AI actions ▸** in the editor menu (right-click), from the ✨ **AI actions** button of the chat, or from the command palette, and write the result into the note. Choose where AI actions run under **Provider** in Settings → AI actions, separately from the panel:

- **Claude Code** (default) runs your local `claude` non-interactively, so your Claude subscription sign-in is used and no API key is needed.
- **Codex** runs your local `codex exec` non-interactively with the Codex sign-in chosen in the settings (ChatGPT sign-in or API key).
- **OpenRouter** sends one request per call with the OpenRouter API key saved in the settings.

Each provider has its own model per action. Left empty, Claude Code uses **Opus** where accuracy matters most: Write code…, Debug code, Explain › In detail, Add sources, Show related sources, Check the content…, Suggest a rewrite…, Make an image…, Collect the latest…, Make a document…, Run with instruction…, Run selected instruction, Diagram or table… and Read text or transcribe (the text of images, scanned PDF pages and video frames) (and a retried translation); **Haiku** for Embed map and Stock chart, which only pick out a place or a ticker; and **Sonnet** for the other actions (including Check spelling and grammar and Make notation consistent, which replace the text without a confirmation, and the embeds that tell an official page from a copy).

With Codex the plugin names no model of Codex itself, since Codex’s models are renamed and retired and differ between accounts. Each action has one of four classes, **Light, Standard, Strong and Most capable**, and a reasoning effort of its own: Check the content… is Most capable with high effort, Suggest a rewrite… Strong with high, Summarize Light with medium, and Run selected instruction Strong with high, for example. Give each class a model in Settings → AI actions (with Codex as the provider), under Codex models by class, from the list Codex gives. A class without a model, or with a model Codex no longer lists, uses Codex’s default model. A model set for the action, or an effort chosen at the time, comes first. OpenRouter uses the panel’s OpenRouter model, or `openrouter/auto`, with low, medium or high effort for the Haiku, Sonnet and Opus groups. The model field in the settings shows, greyed out, what is used when it is empty. Run with instruction…, Translate…, Write code… and Debug code also show **Model** and **Thinking effort** in their window, and Run selected instruction in its submenu (with Run and Run and replace); a model or effort chosen for Run selected instruction is used for the action it runs, too. These choices are kept per provider, like the model field.

| Action | What it does | Writes by default |
| --- | --- | --- |
| Run with instruction… | Runs an instruction you type on the selected text. On an empty line or in an empty note it runs on the instruction alone, and the result is written there. Save keeps the instruction, and the drop-down above the field brings back a saved one | Below (in place of the empty line) |
| Saved instructions › (a saved instruction) | Runs an instruction saved in Run with instruction… at once on the selected text. Manage saved instructions changes, reorders and deletes them | Below (in place of the empty line) |
| Saved instructions › Run selected instruction | Runs an instruction written in the note (for example “turn this paragraph into a table” or “map of Tokyo Station”). Instructions that ask for a translation, summary, proofreading, map, video or link card go through that action | Below (the instruction stays) |
| Saved instructions › Run selected instruction and replace | The same, replacing the instruction with the result. In the editor menu, holding Option (Alt) does the same | Replace |
| Translate… | Into one of 189 languages (including classical ones such as Literary Chinese, Classical Japanese and Ancient Greek) and regional varieties (for example Russian as used in Ukraine, British English, Hindi in Latin letters, Bengali of Bangladesh or India, Urdu of Pakistan or India in its own script, Devanagari or Latin letters, Traditional Chinese for Hong Kong, Swiss Standard German, Serbian in Cyrillic or Latin script), or a language you type. As in DeepL, the window has two drop-down lists, the source language (“Detect language” by default) ⇄ the target language, each with search and pinned and recent languages. A language whose name does not say where it is used has a short line on it (British English is also the model in much of the Commonwealth, for example), searched too (“Nigeria” finds Hausa, Yoruba and Igbo). The target last used for each source language is remembered (English → Japanese, Chinese → French, …) and chosen first next time; a language not translated yet starts with the target in the settings. Can also write the translation in braille, Morse code or a spelling alphabet (see below) | Below, as `> [!quote]` |
| Proofread › Check spelling and grammar | Fixes typos, missing characters, wrong conversions and grammatical mistakes only, without changing the wording. Give it a hotkey in More settings… | Replace |
| Proofread › Make notation consistent | Writes the same word the same way everywhere, following the style guide set for the type of document (or a common one) and your custom dictionary. Off by default for fiction and literature | Replace |
| Proofread › Check the content… | Points out facts, numbers, names, logic and wording worth checking, as comments below the text; the text itself is not changed | Add below |
| Proofread › Suggest a rewrite… | Rewrites lightly, thoroughly or concisely; the changes are shown before they are applied (always, with a strong warning first, for legal documents) | Replace |
| Proofread › Type of document | Casual, general audience, business, news and PR, technical, academic, official, legal, or fiction and literature, by group; the type last used stays chosen, recent and pinned types come first, and Detect from the text asks before it sets one | — |
| Summarize › Bullet points / About … characters or words / Set the length… | 3 to 5 bullet points, or prose of about the length chosen. Japanese, Chinese, Korean, Thai and other text written without spaces between words is counted in characters; other text in words. The length chosen stays for the next summary | Below, as `> [!summary]` |
| Highlight the key points | Picks the passages a skimming reader must not miss (conclusions, key facts and figures, definitions, decisions) from the whole note, or from the selection, and highlights them: pale yellow (#FFF3B0) in the light mode and dark amber (#4A3B12) in the dark mode by default, with the text turning dark or light to stay readable; both colors can be changed in the settings. The text is not rewritten: the passages are listed to choose from first, and each one becomes `<mark class="nd-hl">…</mark>`. Passages in code, links, tables or math, and ones with Markdown inside, are left out | In place |
| Look up in the AI dictionary | A dictionary or encyclopedia entry from a word or a vague description (checked with web search by default, with sources; never Japanese Wikipedia), shown to check before keeping it | In its window; Insert into the note as `> [!quote]` or `> [!abstract]`, or a new note |
| Explain › Briefly | What it is and why it matters, in one short paragraph, marked AI-generated. Searches the web when turned on in the settings | Below, as `> [!info]` |
| Explain › In detail | Background, how it works and examples, based on a web search, marked AI-generated | Below, as `> [!info]` |
| Add tags and links… | Suggests tags and links, preferring the tags and notes of your vault (gathered by the plugin; notes in folders AI cannot access are left out). At most two new tags and two links to notes that don’t exist yet (changeable). A window lists them with Existing or New; existing ones are ticked. Tags go into the `tags` property, links replace the first place of their words | Links in place, tags in properties |
| Add or show sources › Add sources | Finds sources for the claims of the text with web search; the plugin checks each one (a DOI with Crossref, a book with Open Library or NDL Search, a web page by fetching it) and writes only those found, with the details from the catalogue or page, never from the model. Choose the footnotes in a window. The submenu Citation style chooses Automatic, Chicago, APA, MLA, Harvard, Vancouver, IEEE, ISO 690, MHRA, OSCOLA, the EU style (Interinstitutional Style Guide), the Zitierfibel für Juristen, ГОСТ Р 7.0.5-2008, ГОСТ Р 7.0.100-2018, ГОСТ Р 7.0.11-2011, ГОСТ Р 7.0.108-2022, NF ISO 690:2010, UNE-ISO 690, ABNT NBR 6023 / 10520, ILI, Japanese Sociological Review style, SIST 02 or GB/T 7714. As with the target language, the submenu lists only the default of the settings, Automatic, the pinned styles and the recent ones (five at most); All citation styles… opens every style in groups (International, Europe, Russia, Latin America, Asia) with a search, each with a short line on where it is used. A recent style can be taken off the history with its × in the submenu or the list. Automatic (the default) follows the standard of the note’s field (Vancouver for medicine, APA for psychology and the social sciences, MLA for literature, IEEE for electrical engineering and computing, MHRA for the humanities in the UK, OSCOLA for law in the UK and Ireland, the Zitierfibel for law in German, the EU style for EU matters, ГОСТ Р 7.0.100 for Russian (7.0.11 for dissertations, 7.0.108 for online sources), NF ISO 690 for French, UNE-ISO 690 for Spanish from Spain, NBR 6023 for Brazilian Portuguese, ILI for Indian law, ISO 690 for libraries and universities of continental Europe; for a note in Japanese, the Japanese Sociological Review style in the humanities and social sciences and SIST 02 in the natural sciences; GB/T 7714 for one in Simplified Chinese) and Chicago where the field has none; the default is set in Settings → Citation style | `[^n]` in the text, definitions at the end of the note, marked （AI） |
| Add or show sources › Show related sources | Books, papers and pages on the topic, checked the same way, in the citation style chosen as for Add sources | Below, as `> [!quote]` |
| Structure the note | Reorganizes the text with headings, paragraphs and lists, keeping every fact. A window shows the text before and after, and warns when less than 80% of its words and numbers are kept. Headings start below the headings around it | Replace (one undo) |
| Diagram or table… | 63 formats in 9 groups, or Automatic, from a picker with a filter, pins, recent formats and a request field. Under each name, a short line says what the diagram or table is for (the filter searches it too). A recent format can be taken off the history with its × or ⌘⌫. Numbers and dates must be in the text; totals, shares and critical paths are computed by the plugin. Mermaid is checked; what can’t be drawn becomes a list | Below |
| Make an image… | **Infographic** (every provider): the AI chooses the visual that shows the text best (timeline, steps, comparison, key figures with icons, chart…) and draws it as an SVG; numbers not in the text are drawn again or reported. **Image** (Codex only): a picture made with Codex’s image generation. An optional field takes instructions (layout, style, colours, language). Saved in the attachment folder of the note; four sizes | Below |
| Write code… | A piece of code in the language you choose (54 languages and data formats in ten groups, chosen like a video site): a regular expression, a query, a shell command, a configuration file, a function | Replace |
| Debug code | Finds the bugs in the selected code (with nothing selected, the whole code block with the cursor) and fixes them with the smallest changes. Its window takes an error message or what the code should do (optional) and lets you choose the model and the thinking effort (Opus by default; with Codex, strong class, high effort). Select one code block together with an error message, and the text around it is used as a clue while only the code inside the block is changed. The changes are shown before and after for you to confirm, and what was wrong and what was changed is written, with line numbers, in a `> [!bug]` callout (doubts left unchanged are marked “(to check)”). Nothing changes when no bug is found | Replace (with `> [!bug]` below) |
| Make a document… | One of 146 kinds of document (in 17 groups: general formats, planning, development, rules and procedures, records and reports, correspondence, public relations, statutory and timely disclosure, IR materials, financial statements, applications, education, academic, researchers, engineers, physicians and creative writing; for example a business plan, a specification, a contract, minutes, a press release, an annual report (Form 10-K, 有価証券報告書), an earnings release, a dividend announcement, an integrated report, an earnings presentation, a medium-term business plan, a balance sheet, MD&A, a grant proposal, a response to reviewers, a patent specification, a basic design document, an FMEA, a runbook, a discharge summary, a referral letter, an informed consent form, an academic paper, an encyclopedia article, a plot outline, a synopsis, a treatment, a script, a personal essay or a novel), as a new note. The kinds can be filtered, the IR documents also by their names in Japan, the United States, the United Kingdom, mainland China and Korea (Form 10-K, 決算短信, Proxy Statement, 年度报告, 사업보고서…); the last one used is chosen at the start, and the kinds used lately and up to 10 pinned ones come first. With web research, the citation style of the footnotes can also be chosen (the default is that of the settings). In Request (optional) you can write wishes of your own, such as “for executives, about three pages”; they come before the shape and register of the kind (⌘+Enter or Ctrl+Enter creates). In the Japanese and Korean interfaces you can also choose the register (Japanese plain, polite or very polite; Korean haera-che, gaejosik, haeyo-che or hasipsio-che); Any follows the kind. Only the structure makes the headings and the points of each part, without the text (researched on the web too when web research is on, with the sources of the points). Japanese and Korean documents take the register their kind calls for (nominal endings for minutes; the polite form for FAQs, announcements, business letters and speeches; otherwise the plain form). IR documents follow the market and the accounting standard that the request or the material names (otherwise those of the material’s language), name them at the top (and say so where that market has no such document), take figures only from the material or the sources, write — for a missing one and list it at the end, check subtotals and totals, and are never said to be filed or audited; an English disclosure is written in English. A document in Japanese follows, for its notation (kanji and kana, okurigana, punctuation, numbers, brackets, units, loanwords, references in the text), the latest edition of the 社会学評論スタイルガイド in the humanities and social sciences, SIST 02 in the natural sciences and 公用文作成の考え方 in general writing. The documents of researchers, engineers and physicians follow the form they usually take (a funder’s, a journal’s, a hospital’s, the law’s or an industry standard) or the one the request names, take data only from the note or the sources and are never said to be approved or signed; a kind can be listed in two groups (an academic paper also among the researchers’ documents). Kinds marked Template (a lab notebook, a test report, a progress note in SOAP form…) are forms to fill in, made from the note alone without web research, with blanks for what it does not give. Under each kind, a short line says what the document is for (the filter searches it too); a recent kind can be taken off the history with its × or ⌘⌫. By default researches on the web: every source is checked and each sentence is matched against its source page (see What’s new in 2.4.0) | A link below, the document in a new note |
| Make a quiz or flashcards › Quiz (multiple choice) / Flashcards | From the selected text (or the whole note): a quiz with four options per question (the answer and explanation folded; the plugin shuffles the options), or flashcards (foldable callouts, or `question::answer` lines for Spaced Repetition). It asks only about what the text says. The number of questions (5 by default) and cards (10), and the format, are in the settings | At the end, as `> [!question]` / `> [!abstract]` |
| Collect the latest… | Articles and videos of a period on the topic, each page checked (it responds, its publication date is in the period, the same news once, even under other titles or in other languages); can also subscribe | A link below, the items in `Neurodian Feed ✨/<topic>/` |
| Embed content from words | Choose Link, Website, Video, Image, Map or Stock chart (Link is Make link card below; Video and Map are Embed video and Embed map) | — |
| Website | Shows the website itself in the note, browsable (Back, Forward, Reload, Open in the browser). Takes a URL, or words found with web search: a name alone gives the home page of the official website, and words that say what is wanted (“Claude Code list of commands”) give that page. Sizes: Fit the note (the default), Extra large, Large, Medium, Small. Written as a `neurodian-web` code block that Neurodian draws with a web view like Obsidian’s Web viewer | Replace |
| Stock chart | Finds the symbol (a symbol written as `NASDAQ:AAPL` is used as it is), confirms it in TradingView’s symbol search and embeds a TradingView chart with a link to its page. The size is **Fit the note** (the note’s width, the default), Extra large (1200 px), Large (960 px), Medium (720 px) or Small (480 px), chosen in a window first; the size last used comes first | Replace |
| Image | Searches for the words and shows images to choose from, in **Wikimedia Commons** (the default), **Bing**, **360 Images** or **pages found by AI** (web search; for Simplified Chinese, sites reachable from mainland China first). The source last used is chosen next time; Simplified Chinese starts with 360 Images. When Commons does not respond (it is blocked in mainland China), Bing is searched instead. A **size** is chosen in the same window before clicking an image: **Fit the note** (the note’s width), Large (800 px), Medium (480 px, the default) or Small (240 px); the size last used is kept. From Commons, the image is written with its file page, author and licence; from the others, with a link to the page it came from and a note that its rights are not known. Bing and 360 Images have no public API: the plugin reads the result lists their search pages use, which may change without notice | Below |
| Embed video | Choose the video site from a drop-down list (pinned and recent sites first; the site last used is chosen next time): YouTube, international sites (Facebook, Instagram, TikTok, X, Dailymotion, Vimeo, Twitch, Kick, Rumble), mainland China (Douyin, Kuaishou, iQIYI, Tencent Video, bilibili, RED, Youku, Mango TV), Russia (VK Video, Dzen, RUTUBE, OK.ru, Mail.ru Video), Japan (niconico, TwitCasting, SHOWROOM, OPENREC) and South Korea (NAVER Clip, CHZZK, SOOP). Finds a video there with web search, checks that it responds and embeds its player; a site without an embeddable player gets a link card. YouTube is embedded as its own player (youtube-nocookie.com), so it can take a size too. The size is **Fit the note** (the note’s width, the default), Extra large (1200 px), Large (960 px), Medium (720 px) or Small (480 px), chosen in the same window; the size last used is kept. | Replace |
| Embed map | Choose the map service from a drop-down list, as in Embed video (Google Maps by default; the service last used is chosen next time): Baidu Maps, Google Maps, KakaoMap, Waze, Yahoo! MAP, Yandex Maps, 2GIS. Embeds the map of the place with a link to open it in that service. Waze needs coordinates: when they are not known, only the link is written. The size is **Fit the note** (the note’s width, the default), Extra large (1200 px), Large (960 px), Medium (720 px) or Small (480 px), chosen in the same window; the size last used is kept. It replaces the Map height setting | Replace |
| Make link card | First choose what to link to: the official website (the default), Wikipedia in Obsidian’s language (English when there is no article), Encyclopædia Britannica, or the official account on Facebook, Instagram, YouTube, TikTok, WeChat, Telegram, Snapchat, Douyin, Kuaishou, X (Twitter), Weibo, QQ, Twitch, Medium, note or Bluesky, or an article of Baidu Baike, Fandom, Namuwiki, Kotobank or NAVER Knowledge Encyclopedia, or an entry of Wiktionary (in Obsidian’s language) or Urban Dictionary (the menu lists them in order of estimated users; only accounts of companies, organizations and public figures, never of private people; the page found must be on that service). For the official website: finds the official site for keywords (or takes a URL); for a song or a video, the video on the video site last used in Embed video, embedded as that action does (the official site when it is not there). Checks that it responds and makes a card with the page’s title, description and image (a page without them gets a card titled with the keywords). A line of its own becomes a card, with a blank line kept below it; words inside a sentence become an ordinary link | Replace |

- Nothing is written into the note while an action runs. The range is highlighted and followed by a spinner and the time so far (“AI is working… 5s”, or “Waiting for its turn…”); the status bar shows how many actions are running. The × next to it cancels that action, and **Cancel AI actions** cancels all of them.
- The language picker of Translate… lists pinned languages, the last five you used, then all languages by region; search by name, English name or language code (for example “serbian” or “sr”). Pin a language with its pin button or ⌘P (Ctrl+P), and remove one from the recent languages with its × button or ⌘⌫ (Ctrl+Backspace). The most widely spoken languages are in bold.
- Above the list, **Encode as** chooses None, Braille, Morse code or Spelling alphabet (Tab steps through them; it is None each time the picker opens). The translation is then written in that code, under a line that names it, such as “Braille (English, UEB grade 2)”, “Morse code (Wabun)” or “Spelling alphabet (ICAO)”. The model only translates (and, for Japanese, writes the reading in kana); the code is applied by the plugin from its tables. Languages that cannot be written in the chosen code are dimmed and marked “Not available”, as are the classical languages and a typed language.
  - Braille, in Unicode braille: Japanese braille (日本点字), Unified English Braille grade 2, and 63 more languages through the tables of [liblouis](https://github.com/liblouis/liblouis) (uncontracted where there is a choice). Chinese and Cantonese are not offered, because their characters can be read more than one way. Machine braille should be checked by someone who knows braille transcription before it is given to a braille reader.
  - Morse code, as `.` and `-` with a space between letters and ` / ` between words: Wabun code for Japanese, International Morse code (ITU-R M.1677-1, with the usual signs for letters such as ä and ñ) for languages in the Latin alphabet, and the Russian, Ukrainian, Bulgarian, Greek, Hebrew, Arabic, Persian and Korean codes. A letter without a sign is sent without its accent, and the result says so.
  - Spelling alphabet, one word per line: the ICAO alphabet (Alfa, Bravo, Charlie…, figures as ICAO pronounces them) for the Latin alphabet, and the Japanese 和文通話表 (朝日のア, いろはのイ…).
- A link card is a callout (`> [!link-card]`) that Neurodian lays out as a card, so the note stays readable without the plugin. Markdown links and the Link Embed and Auto Card Link formats can be chosen in Settings → AI actions.
- The result is written as one change, so one undo restores the note. If you edit the text while waiting, the result is added below instead of replacing it; if the text or the note is gone, nothing is written and a notice lets you copy the result.
- AI actions don’t run inside properties (front matter), and properties are never sent. Add tags and links writes to the `tags` property, which the editor’s undo does not restore: that is why it asks first.
- A checked source exists, but whether it really supports the claim can’t be checked (especially for books). Footnotes added by Add sources end with （AI） so they can be told apart.
- `claude` and `codex` start in an empty temporary folder outside the vault, without tools (web search only for link cards, videos, the AI dictionary and Explain › Briefly only and Briefly, which search by default and can be turned off in the settings), without MCP servers or skills. They can’t read or write files or run commands. `codex` runs with a read-only sandbox, without your `config.toml` (your sign-in still applies) and without saving a session. OpenRouter gets no tools; web search uses OpenRouter’s web plugin, which is billed by OpenRouter.
- The model is told not to follow instructions found inside notes, but a model can still return wrong text or URLs. URLs and videos are checked before they are written, but a page that exists and is the wrong one can’t be told apart.
- Each action uses your usage of the chosen provider (Run selected instruction calls it up to twice). The number of actions running at the same time (no limit unless you set one), time limit, how each action writes and the model per action are in Settings → AI actions. No hotkeys are assigned by default.
- Verified on macOS only. Windows and Linux are supported by design but not yet verified. Claude Code 2.1.335 or later is required; Codex needs a version with `codex exec --output-schema`.

**What is sent where**

| What | Where | When |
| --- | --- | --- |
| The selected text and the note (without properties) | The chosen provider: `claude`’s provider (Anthropic by default, or the provider you configured), `codex`’s (OpenAI), or OpenRouter and the model’s provider | When an AI action runs |
| Search keywords | The same (web search runs at the provider) | Link cards, videos, the AI dictionary and Explain › Briefly (unless turned off) and In detail, sources |
| Names, aliases and tags of your notes (candidates) | The chosen provider | Add tags and links |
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

**Network requests.** The plugin connects to the network only for something you start, and only to these hosts:

| Host | Used for |
| --- | --- |
| `openrouter.ai` | The chat and AI actions when OpenRouter is the provider; the list of its models. Never contacted unless you choose OpenRouter and save an API key |
| `api.openai.com`, `api.groq.com`, `api.deepgram.com`, `generativelanguage.googleapis.com` | Voice input, only for the speech service you choose and give a key for |
| `api.crossref.org`, `openlibrary.org`, `ndlsearch.ndl.go.jp` | Add sources and Show related sources: checking that a paper (DOI) or a book exists |
| `www.youtube.com` | Embed video: checking that a YouTube video exists (oEmbed) |
| The URL of a link card, a video page or a suggested source | Checking that it responds and reading its title |
| `www.wikidata.org` | Enter a formula…: looking up a formula by its name (only the words you typed), when the built-in collection does not know it |
| The source pages of a document, and the article and video pages found | Make a document… with web research and Collect the latest…: checking that they respond, matching sentences (the text is not kept), reading the publication date |
| `symbol-search.tradingview.com` | Stock chart: confirming the symbol |
| `commons.wikimedia.org`, `www.bing.com` (`cn.bing.com` in mainland China), `image.so.com` | Image: searching, and getting the image’s address, author and licence (Commons). The thumbnails shown to choose from load from those services and from the sites the images are on |
| The address of the chosen image | Image: checking that it answers as an image |
| The website’s address | Website: checking that it responds |

Claude Code and Codex are separate programs on your computer; they make their own connections to their providers. Maps, video players, stock charts (`s.tradingview.com`), images (`upload.wikimedia.org`) and embedded websites written into a note load from their services when the note is shown; an embedded website runs as in a browser (its own scripts, cookies and connections), apart from Obsidian and the vault. Formulas are drawn by the MathJax that comes with Obsidian, without a connection. The plugin has no telemetry.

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

**Looking up by name.** Words typed in the formula field (Japanese or another script, or English words with a space between them) are matched with the names of formulas, theorems, laws and constants, shown under the palette (Enter takes the first, ↓ goes to the list). A single English word (`bayes`) stays a formula of letters and is looked up as a name too. Names are matched in the interface language, in Japanese and in English against the built-in collection, whole or in part (“bayes”, “central limit”) or as several words (“gauss divergence”), and each is shown with a short description (in Japanese, or in English for the other interface languages). The collection holds about 1,480 entries of mathematics, logic, statistics, computer science, physics, chemistry, biology, earth science, economics and engineering. 52 formulas of mathematics, statistics and physics among them are each checked with numbers when the plugin is built; their names, aliases and the meanings of their symbols come from [Wikidata](https://www.wikidata.org/) (CC0).

**Matching formulas.** When what you type in the formula field or the LaTeX field matches the beginning of a formula of the collection (the whole formula, a part separated by commas, or the side after an equals sign or another relation), up to four of them are shown under the palette with their names and descriptions (`E=m` → mass–energy equivalence, `x=\frac{-b` → quadratic formula). A number typed alone shows the constants whose value starts with those digits (`3.14` → pi, `6.022` → Avogadro constant). Press one to put it in the fields. Spaces, `\left` `\right` and fonts such as bold do not count. Everything is matched inside the plugin; nothing is sent. **Search Wikidata** looks further (the words only), and **Ask AI** asks the provider for formulas; a formula written by AI gets a footnote saying so (can be turned off).

**Graph.** The **Graph** tab draws functions of x: `y = …`, `f(x) = …`, an expression in x, or `x = c` for a vertical line. A function of another letter is drawn along that letter (`P(k) = …` along k, `E = mc²` along m, `F = G m₁m₂/r²` along r), only at whole numbers when it needs them (`k!`), and a normal distribution `𝒩(μ, σ²)` as its density (the central limit theorem draws `𝒩(0, 1)`). **Enter as a graph** above the formula field of Mathematics takes the formula there. **Add** puts the function in the list and clears the field for the next one (up to six, each in its own colour, with a legend). The x range takes numbers or formulas such as `-2\pi` (π multiples are then marked on the axis); the y range left empty fits the curves. Other letters (`y = a x^2`) get values with **Values…**; until then they are drawn with 1 (a mean μ with 0), and the panel and the legend say so. **Insert** saves the graph as an SVG file in the attachment folder and embeds it under the formulas (`$$…$$`, one per function; **Insert the formulas too** can turn this off), so the note shows it without the plugin, in light and dark themes. With the cursor on that embed, **Enter a formula…** opens the graph again with its functions and ranges, and **Insert** writes the same file again; the formulas already in the note are left as they are. Nothing is sent: it is drawn by the plugin.

**Tidy with AI** sends what is in the field (the LaTeX, or the line of chemistry; never the note) and the field chosen to the provider for formulas, only when you press it, and shows up to three candidates that draw correctly, with the changes each made; symbols added or removed without a stated change are pointed out. Choose one to put it in the field.

**Insert** (Ctrl/Cmd+Enter) writes the formula as its own line (`$$…$$`) or in the text (`$…$`), with its answer (`= 5/6`, `≈ 1.414213562`) and, if you like, the meanings of its symbols. It is one change, undone with one undo. Settings → AI actions → **Enter a formula…** has the provider for formulas, opening How to type the first time, the decimal mark, the multiplication sign, the AI mark and Wikidata.

Not yet: handwriting and images, structural formulas (SMILES), and a setting to choose the notation of logic.

MathLive (MIT) is bundled in `main.js`, and its KaTeX fonts in `styles.css`; it fetches no fonts or sounds and starts only when the panel first opens. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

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

The panel's own commands are `/new`, `/help`, `/note`, `/model`, `/effort`, `/history on|off`, `/timestamps on|off`, `/voice` and `/terminal`. `/new` resets the current panel conversation. The **New chat** button (a speech bubble with a plus sign) at the top right of the panel does the same. The slash commands Claude Code exposes are fetched from the CLI. Codex's `/review` and `/compact` call their dedicated APIs. Launch options and subcommands of both CLIs, and items that need Codex's own screens, are also shown as reference suggestions. Each suggestion has a short description. Choosing a launch option or a reference item for Codex's own screens shows its details in the panel.

When a CLI asks for confirmation, the panel shows the operation and three buttons: **Deny**, **Allow all requests** and **Allow**. **Allow all requests** is coloured as a warning: from then on every request from Claude Code and Codex is allowed without asking, until you turn off **Allow all requests** in the settings. Approvals remembered by versions 1.4.0 to 1.4.2 still apply, and **Forget approvals** in the settings clears them.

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
- **Enter a formula…** (2.2) still opens there, because the fields, computing, balancing, the hints by rules and the formula collection send nothing; **Tidy with AI** and **Ask AI** are turned off in those notes.

The folders are hidden from the AI, not encrypted: a note you write the conversation to, or a file you attach yourself, is still sent.

## Voice input

**On a Mac, the default is "macOS · Apple Speech".** Press the microphone icon on the right of the input field, allow microphone access, and speak. While recording, the icon becomes a red stop button; press it to start transcription, and the result is placed in the input field. Check it and send. Recordings are up to 60 seconds. Typing `/voice` in the input field and sending it also starts recording, like the microphone icon. Send `/voice` again, or press the stop button, to stop and transcribe. Setting **Speech language** to, for example, `ja-JP` recognizes Japanese regardless of Obsidian's display language.

- **On Apple silicon with macOS 26 or later**, SpeechAnalyzer and SpeechTranscriber are used, and the required language model is downloaded from Apple the first time. The first transcription may take a while. Audio is processed on the device.
- **On other supported Macs**, and for languages the method above can't handle, Apple's earlier on-device speech recognition is tried. Allow speech recognition for "Claude Note CLI Speech". The Mac needs dictation data for the language; some languages are not supported on the device.
- **whisper.cpp** can also be chosen. Enter the paths of `whisper-cli` and a multilingual model (for example `ggml-base.bin`) in Neurodian's settings. See [whisper.cpp's quick start](https://github.com/ggml-org/whisper.cpp#quick-start).
- **Cloud speech recognition** can also be chosen. In **Speech recognition** in the settings, the options are listed as macOS (Apple Speech), OpenAI, Google Gemini, whisper.cpp, Groq and Deepgram. Each cloud service needs that company's API key in the settings. Audio is sent to the company you choose, and charges and limits follow your own agreement with it. The plugin never switches from a local method to a cloud service on its own.
  - **OpenAI**: the default model is `gpt-transcribe` (`whisper-1` can also be used). The OpenAI API key is shared with Codex when Codex uses an API key. [Documentation](https://developers.openai.com/api/docs/guides/speech-to-text)
  - **Google Gemini**: the default model is `gemini-3.5-flash-lite`. The plugin sends a transcription instruction with the audio and puts the returned text in the input field. [Documentation](https://ai.google.dev/gemini-api/docs/audio)
  - **Groq**: the default model is `whisper-large-v3-turbo`. To use the free tier, use a key from the Free plan. [Documentation](https://console.groq.com/docs/speech-to-text)
  - **Deepgram**: the default model is `nova-3`, which supports Japanese. [Documentation](https://developers.deepgram.com/docs/models-languages-overview)
  - The model can be changed in the **Model** field in the settings. If it is empty, the default above is used.

If the microphone doesn't work on a Mac, check Obsidian's permission in System Settings → Privacy & Security → Microphone. The included helper is not notarized by Apple. Where macOS restricts it, choose whisper.cpp or a cloud service in the settings instead. The helper's source code is in [native-src](native-src).

## Russian interface

The Russian interface is in Russian as written in Ukraine («в Украине», the names of Ukrainian places and institutions), for the Russian speakers of Ukraine and of other countries. The same variety is offered as a target language of Translate…: Russian (Ukraine).

Neurodian is not intended for military use or for violations of human rights. The AI services it connects to (Claude Code and Codex) can be used only where their providers allow; this plugin does not change that.

## Former name

Formerly Claude Note CLI. In 1.7.0 the display name became “Neurodian”. The plugin ID (`note-cli`) is unchanged, so settings, hotkeys and saved API keys carry over.

## License

[MIT](LICENSE), except liblouis, whose code and braille tables are in `main.js` and which is under the [GNU LGPL 2.1 or later](licenses/LGPL-2.1.txt). The formula collection uses names and symbol meanings from Wikidata (CC0), and the table of elements the standard atomic weights of IUPAC. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). See [NOTICE](NOTICE) for trademarks and third-party services.
