# Deutsch Daily

An A1 practice website that turns your German Anki reviews into revision and 50, 60 or 70 sentences of daily practice. See [Research and build plan](./RESEARCH.md) for the source review, learning design and test criteria.

## Try the site

Open **Vocabulary** in the navigation to browse entries from the A1 course companion, supplied Anki deck, and an additional beginner vocabulary selection. Search either language, filter by word class or topic, reveal answers individually or together, and play German audio. Months and weekdays follow calendar order; nouns are alphabetized by the noun rather than the article. This library is separate from Anki review history. It is a learning aid and is not a verified complete exam word list. The [Goethe A1 exam practice page](https://www.goethe.de/de/spr/prf/ueb/pa1.html) links its official word list.

The topic selector allows overlapping themes. Words not yet assigned to a theme are listed under “Other & unassigned”. Some entries were added after consulting the Goethe list; a word-by-word comparison of the complete official list remains outstanding.

Use the moon/sun button in the header on any page to switch between light and dark theme. The choice is saved in this browser; before you choose, the site follows your device setting.

From **Vocabulary**, the **Verb conjugations** and **Adjective forms** buttons open grammar tables for the topic you selected (or all topics). Irregular verbs come first under their own heading, then regular verbs (separable-but-regular verbs like *abholen* count as regular); adjectives are grouped the same way. On desktop, verbs show ich, du, er / sie / es, ihr and wir / sie / Sie plus the Perfekt form (for example *ist gegangen*, *hat gemacht*) in separate Irregular and Regular panels on a full-width page (the page is the only vertical scroller; the Perfekt helper *ist/hat* is shown in mint); separable verbs are shown split with the prefix in coral (*ich hole **ab***). On a phone the table becomes word cards: each card shows the ich-form, and tapping it expands the full conjugation grid (ich/wir, du/ihr, er/sie/es, sie/Sie) plus Perfekt, with a speaker button that pronounces the Perfekt form itself (*ist ausgezogen*). Adjectives show Komparativ and Superlativ (*gut – besser – am besten*) the same way; “—” means no comparison in normal use. Both views can be searched and filtered by topic, and **Expand table** opens the current view full-screen (Esc or ✕ Close returns).

**Review** is spaced repetition across topics. Tick the topics you have already studied (the selection is remembered), choose direction and session size (up to 1000 cards, or all selected words), then **Start review** opens `session.html`, a standalone Anki-style page with only the card: reveal each answer and choose when it returns — **Super hard** (again after 2 cards, and tomorrow), **Repeat 4 / 8 / 12** (again after exactly that many cards), **Repeat ↗** (after 4 cards, then 8, then 16, doubling), or **1, 2, 4, 6, 8, 16 or 30 days** for exactly that gap; all repeats are also due tomorrow. Keys S, Q/W/E, R and the day numbers work too. Verb answers also show the Perfekt form with its own listen button. Underneath, **FSRS-4.5** — the memory model Anki uses, desired retention 90% — tracks each word's stability, difficulty and recall probability on every grade (Repeat/Super hard = Again, 1–2 days = Hard, 4–8 = Good, 16–30 = Easy); your explicit day choice still sets the due date. Words from all selected topics are mixed together — the same topic does not repeat back to back where possible, and look-alike words are kept apart. Due words come first. The schedule is saved in this browser; the **Sync phone ↔ laptop** panel on the Review page offers automatic sync through your own free Cloudflare Worker with a private sync code (one-time setup in [`sync-worker/README.md`](./sync-worker/README.md); the code is the password and only its hash is stored), plus manual export/import as a file or copyable code. Both merge word by word, later review wins, and the difficult-words list (below) travels in the same payload.

**★ Difficult words** is your central hard-words list. Star any word in Vocabulary, in the verb/adjective tables or cards, or at the top of a review card; the nav shows a live count. The **Difficult** page lists every starred word with article colours, topic, listen and Perfekt-listen buttons, FSRS stability/difficulty/recall stats, search and sorting, per-word remove and clear-all (removing never deletes review progress). **Practice difficult words** opens the same Anki-style session with only those words — due and weakest-memory (lowest FSRS recall) first, look-alikes kept apart. The list syncs phone ↔ laptop with the same Worker payload; removals keep tombstones so a word removed on one device is not resurrected by the other.

In **Vocabulary → Practise a topic**, choose a topic, an exercise, and a question count. All questions appear together and can be answered in any order. Check each answer separately or check all filled answers together. Sentence translation uses a curated set of English-to-German examples; the available count is shown before starting. Word translation and multiple choice use the vocabulary library, including its unassigned group. Answer checks compare against listed models; use **My answer is also correct** for other valid translations. Mark hard questions for an immediate retry. Recent completed topic quiz scores are kept separately in this browser; they are not included in the main progress backup or Anki history.

Install or use Node.js 24 or later. From this folder, run:

```powershell
node tools/serve.mjs
```

Open [the local preview](http://127.0.0.1:4173/). You can also open `docs/index.html` directly for text practice. Browser package import needs the local server or a hosted copy.

1. In **Study calendar**, choose any of the eight weeks, select a day, or use **Jump to date**. **Settings → Course start date** sets the date of Week 1, Day 1.
2. Choose **Add Anki activity**. In Anki Desktop, export **German A1** as an **Anki Deck Package**, with **Include scheduling information** checked and media unchecked. The site matches the review dates from the export. Selecting a day opens its revision preview with individual words and forms. Use **Grammar** to see sentence examples and **My Anki cards** to see only the cards recorded or selected for that date. **Day review** fills gaps with lesson vocabulary or general A1 material when there is no scheduled lesson.
3. Select **Practise this day** or **Practise this week**, choose the exercise and direction, and work through the blocks of ten. Weekly practice draws from the selected seven-day span and its course topics. Dates outside the eight-week plan use the Anki cards for that selection and a general A1 mix. Unfinished sessions are saved separately for each day and each week.
4. **Hard** prioritizes related practice and adds a retry based on when you actually practised. Progress records both the study selection and completion date. Use **Progress → Export progress** and **Restore backup** to transfer your records between browsers.

Tap a German word for its gloss and playback. If the browser has no German voice, the site uses a built-in voice. Use **Settings → Test German voice** to hear it before practice. The model-answer check accepts known equivalents, and **My wording is also correct** lets you confirm other valid answers.

The attached deck has 1,015 cards and contains no review events. You can try the sample, pick cards manually, or supply a fresh scheduling-enabled export. A text export is treated as a selection of cards for a date, without review counts or ratings. The default goal of 20 new cards per section reflects the requested routine and is adjustable.

## Sync from Anki Desktop

1. In Anki Desktop, go to **Tools → Add-ons → Get Add-ons**. Enter **2055492159** to install AnkiConnect, then restart Anki once. [AnkiConnect on AnkiWeb](https://ankiweb.net/shared/info/2055492159)
2. Open the German A1 profile in Anki. In the local Deutsch Daily preview, click **Sync from Anki**. The preview reads the review records for the six German A1 sections. Repeat syncs merge new answer events.
3. To refresh the website when you return to it and every 45 seconds while it is visible, enable **Detect new desktop Anki reviews while this page is open** in Settings. If you studied on your phone, sync there and then in Anki Desktop first. [Syncing with AnkiWeb](https://docs.ankiweb.net/manual/syncing)

The local preview connects to AnkiConnect over loopback. If AnkiConnect is protected by a local API key, set `DEUTSCH_DAILY_ANKICONNECT_KEY` in the terminal environment before starting the preview.

With Anki closed, the preview can also read a single detected local profile. On Windows, the standard location is `%APPDATA%\Anki2\<profile>\collection.anki2`. To select a specific file, start the preview with its path:

```powershell
node tools/serve.mjs --anki "$env:APPDATA/Anki2/User 1/collection.anki2"
```

The GitHub Pages copy can import a package or activity JSON. Direct desktop sync is available in the local preview.

The helper can also create an activity file from a collection or deck package:

```powershell
node tools/anki.mjs "C:/path/German A1.apkg" "activity.json"
```

## GitHub Pages

After local review, put the contents of this project folder at the root of a dedicated GitHub repository. In GitHub **Settings → Pages**, choose **Deploy from a branch** and select the branch and **/docs**. All website assets already use relative URLs. [GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

The deployable folder contains the starter vocabulary, sample sentences, and code. Keep personal Anki exports and progress backups outside it. The app processes uploads inside the browser, saves progress in browser storage, and needs no account or API key.

## Third-party readers

The checked-in browser readers are sql.js 1.13.0 and fzstd 0.1.1, with their license files in `docs/vendor`. The separate audio worker uses Spellophone v0.2.1 (GPL-3.0-or-later) with the bundled German dictionary. [Exact release and corresponding source](https://github.com/Spelling-Creator/spellophone/releases/tag/v0.2.1) · [Build instructions](https://spellophone.spellingcreator.org/project/building)
