# Deutsch Daily research and build plan

## What the study materials establish

- **German A1.apkg** contains 1,015 cards across Nouns, Verbs, Adjectives and small words, Numbers, time and sounds, Cases and endings, and Grammar and sentences. The supplied package has an empty review log. Real activity requires a scheduling-enabled export or an opted-in desktop connection.
- **Deutsch_Daily_Offline.html** already has a deck picker, worked examples, basic translation feedback and a review queue. Preserve usable A1 examples and card references. Expand the workflow to 50–70 daily sentences, interactive German words, difficulty-based practice, and importable activity.
- **German_A1_Week1_Anki.txt** supplies 107 tab-separated notes with examples and day tags. These are useful practice material. The day tags label course days.
- **German_A1_Daily_Practice_Guide.pdf**, **German_A1_Week1_Workbook.pdf**, and the linked **A1_German_Complete_Vocabulary_and_Cases.pdf** inform the revision sequence, sound drills, and grammar feedback. The companion’s original scans show how related words and article forms were grouped in the notes. Keep the card references for personal study.
- **German A1 in 8 Weeks Daily Plan.pdf** supplies the eight themes. The Goethe **Vocablist.pdf** anchors everyday A1 domains and productive vs receptive vocabulary. Study dates and older workbook time budgets are reference material. The website follows the current 50–70-sentence brief.

## Learning design

| Evidence | Website decision |
| --- | --- |
| Recalling vocabulary strengthens delayed retention. A second-language study found better vocabulary retention with spaced retrieval and feedback than with its comparison routine. [Karpicke and Roediger](https://psychnet.wustl.edu/memory/wp-content/uploads/2018/04/Karpicke-Roediger-2008_Sci.pdf) · [Karataş et al.](https://journals.sagepub.com/doi/full/10.1177/13621688211053525) | Show today’s revision list first. During practice, ask for an answer before showing a model, then offer explanations and a spaced retry. |
| The spacing that works best depends on the desired retention period. [Cepeda et al.](https://digitalcommons.usf.edu/psy_facpub/1766/) | Revisit misses the next day and lengthen the intervals after successful retries. Use 1/3/7/14 days as a practical schedule. |
| Productive and receptive word-pair training improve different parts of vocabulary knowledge. [Webb](https://journals.sagepub.com/doi/abs/10.1177/0033688209343854) | Offer both translation directions with a balanced default. Add listening, grammatical gaps and word order as optional drills. |
| A review of shadowing studies reports potential benefits for pronunciation control. [Systematic review](https://doi.org/10.1080/29984475.2025.2546827) | Provide normal and slow German playback for whole sentences and individual words. Suggest listen, repeat, then try once without the audio. |
| The official A1 practice materials include skills beyond translation. [Goethe-Institut A1 exam practice](https://www.goethe.de/en/spr/prf/ueb/pa1.html) | Use everyday contexts and link the official listening and speaking materials in the study plan. |

## Daily workflow

1. Finish Anki reviews and study the six sections. Start with a site target of 20 new cards per section, editable in settings. Anki’s limits depend on whether you open the parent deck or a subdeck. The target is a dashboard goal. [Anki limits](https://docs.ankiweb.net/manual/deck-options#daily-limits)
2. Import a scheduling-enabled deck export for exact new and reviewed cards, connect the local desktop helper, or select the studied cards manually. Count distinct cards separately from repeated answers. Importing a vocabulary-only file does not establish study history. [Anki export formats](https://docs.ankiweb.net/manual/exporting)
3. Revise all the imported cards and tap German words for a gloss or playback. Keep short local notes for today’s session.
4. Complete 50, 60 or 70 distinct sentence prompts. Default to 60 split into blocks of 10. Prioritize due errors and the studied cards, then label any extra A1 material as supplemental. A small selection can still have a full session.
5. Rate the challenge. Hard brings in related practice and schedules another look. Medium brings it back on a shorter interval. Easy gives it more time. The rating also works when an answer matched. Use model comparison or confirm an equivalent translation yourself.
6. Track activity and translation accuracy by date, plus patterns that need another look. Download a backup when moving devices.

## Delivery and verification

1. Build a static light-theme dashboard in cream, sage green and brick red. Ship relative assets and a checked starter deck so the same build can run under a GitHub Pages repository path.
2. Support local package and text imports, a manual picker, and optional read-only desktop sync. Use German browser speech with normal/slow controls. Include a local German synthesis fallback for devices without a German voice. Browser storage holds activity and drafts. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) · [Spellophone browser synthesis](https://spellophone.spellingcreator.org/guide/browser)
3. Verify the real package format, repeat imports, new-versus-reviewed counts, the three daily sizes, adaptation, scoring, backup restoration, a mobile layout, and keyboard operation. Check speech behavior both with and without an available German voice.
4. Hand over the local preview for user testing. After the user approves and chooses a GitHub repository, use the static publishing folder and verify the published URL. [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
