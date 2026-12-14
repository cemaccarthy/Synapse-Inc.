# Synapse Inc.

**Grow a garage lab into a global psychiatric medicine company.** An idle/incremental game, inspired by the structure of [Space Company](https://github.com/sparticle999/SpaceCompany), about discovery, clinical trials, markets and ethics. It's built to be played for months.

<img src="icons/icon-192.png" width="96" alt="Synapse Inc. brain icon">

## Play

Host it with GitHub Pages: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**. Then open `https://<you>.github.io/Synapse-Inc./`.
On iPhone or iPad, tap **Share → Add to Home Screen** for a full-screen app with the brain icon.

Every time you open the app, or come back to it after leaving even for a second, the **start menu** appears. The game is paused while you're away: **there is no offline progress**, and time only passes while you're playing (one real second = one game day).

**Save & quit** on the start menu saves your company (waiting for the GitHub upload to finish) and then shows a "safe to close" screen. iPhone and iPad don't let a web app close itself, so close it the usual way: swipe up from the bottom edge and flick Synapse Inc. away.

## Saving to GitHub

Like mdnotes, the game's data lives in a GitHub repository you link (there is no export button; the repository *is* the save):

1. Create a **private** repository for your saves, e.g. `synapse-saves`. Use a separate repository from this one, so saves don't trigger a Pages rebuild.
2. Create a **fine-grained personal access token** limited to that repository with **Contents: Read and write**.
3. In the start menu, choose **Link GitHub repository** and enter `owner/repo` and the token.

The save is one JSON file (`synapse-inc/save.json` by default) committed every 1, 2, 5 or 15 minutes (you choose) and whenever you leave the app. A working copy is kept on the device, so a lost connection never loses progress. When you return, the newer of the two copies wins, so you can play on several devices. The token is stored only on your device.

## The game

| Tier | Stage | What opens up |
|---|---|---|
| 1 | Garage Lab | Manual assays, chemists, grant writers, reagent suppliers, lab power |
| 2 | Preclinical Research | 23 receptor targets, screening campaigns, lead optimisation, API synthesis |
| 3 | Clinical Trials | Trial participants, clinics, Phase I–III with hidden stats revealed as you go |
| 4 | Regulatory & Market | Approval reviews, GMP plants, patents, a generics division of real medicines |
| 5 | Global Scale | 13 regions, acquisitions, extended-release lifecycle management, drug repurposing |
| 6 | Frontier Science | Neural maps, precision psychiatry, brain–computer interfaces, the Paradigm Shift |

- **Resources:** funding, research data, reagents, lab power, API compound, trial participants, reputation, patient outcomes and neural maps, with 42 production facilities (each costs more than the last) and storage upgrades.
- **Drug pipeline:** every candidate has hidden efficacy, safety and misuse potential. Each trial phase narrows the uncertainty bands. Push ahead, optimise or cut your losses. Failure is common. Misuse potential sets a projected controlled-substance schedule.
- **24 conditions** (depression, anxiety, ADHD, schizophrenia, bipolar disorder, PTSD, OCD, insomnia, opioid and alcohol use disorders and more), each with its own market, burden, trial difficulty and standard-of-care benchmark.
- **Real medications:** a formulary of 89 psychiatric medicines (including dextroamphetamine, ketamine, clonazepam, escitalopram, lorazepam, aripiprazole and zopiclone) with class, mechanism, main uses and US schedule. They are your market comparators and the generics you can license. Some get a second life through repurposing (ketamine for TRD, prazosin for PTSD and others). Your own novel compounds are fictional (SX-014 and so on).
- **Patent clock:** about 20 game years of exclusivity (around 2 hours of play), then generic erosion, so you have to keep innovating.
- **Brand names:** when one of your drugs is approved you choose the brand name it's sold under (a suggestion is filled in). It's shown after the generic name in brackets, e.g. *zuvoxetine (Serenova)*. Rename it any time from **Market → Rename**.
- **Medicine cards:** every approved drug becomes a collectible card with its own tablet design (shape, colour, imprint, score line), graded Common, Uncommon, Rare, Epic or Legendary from its efficacy, safety and abuse risk. Cards are kept across Paradigm Shifts with each drug's lifetime revenue, patient outcomes and peak share. Find them under **Collection**.
- **Timeline:** Records → Timeline lists every approval, failed trial, scandal, withdrawal, new tier and Paradigm Shift in order, by era and year.
- **Ethics vs profit:** 12 policy switches. Corner-cutting raises profit and speed, but brings post-market safety events, lawsuits, whistle-blowers, scandals and recalls. Patient outcomes drive prestige, so the good path is the strong one in the long run.
- **Prestige:** a Paradigm Shift moves psychiatry into a new era (Monoamine → Glutamate → Neurocircuit → …) and awards Scientific Legacy for 13 permanent upgrade lines. There are also 11 endless research lines and over 100 achievements.

## Look and sound

- A discovery-and-development console look: instrument panels, status LEDs, uncertainty-band stat bars and a lab-grid background.
- **44 themes**, the same set as mdnotes: 22 dark, 20 light, and 2 CRT terminal themes with scanlines.
- Switches throughout: facility lines on/off, auto-advance per candidate, auto-screening, policies and settings.
- **Sound effects modelled on real objects:** micropipette plunger and drop, a glass vial in a rack, a lab timer bell, a centrifuge spinning up, a rubber stamp and brass bell for approvals, a service bell for incidents, crumpled paper and a gavel for scandals, and a singing bowl for a Paradigm Shift.
- **Music:** put mp3 files in the `music/` folder of this repository (on github.com: **Add file → Upload files**) and the game plays them as background music. It finds them by itself, through GitHub's public API, or from `music/tracks.json` if that file exists. Tracks are shuffled and every track plays once before any repeats. The order carries over between visits. Music starts quiet, has its own switch and volume in **Settings → Sound** (with **Skip** and **Refresh**; track names are never shown), and only plays while you're playing.
- **Music on this device:** **Settings → Sound → Music on this device → Add tracks** lets you pick audio files (on iPad, from the Files app). They're stored in the browser's storage on that device only, never uploaded, and join the same shuffle. **Remove all** deletes them. Use this for music you can't publish: the `music/` folder is public.
- **Lightbulb hum** (switchable, with its own level): the faint hum of the lab's lights under the music.
- **Plays alongside other audio:** on iPhone/iPad the audio session is set to *ambient*, so a video or music that's already playing keeps going with the game's sounds on top (toggle in Settings → Sound).

## Files

```
index.html             app shell
css/themes.css         44 colour themes (shared with mdnotes)
css/app.css            interface
js/data.js             resources, facilities, research, targets, conditions, formulary, policies, legacy
js/engine.js           simulation, pipeline, market, events, prestige, achievements
js/audio.js            real-object sound synthesis
js/github.js           GitHub save and on-device working copy
js/ui.js, js/main.js   pages, start menu, loop, input
icons/                 brain app icon (SVG + PNGs)
```

No build step and no dependencies: plain HTML, CSS and JavaScript.

---

Medication information in the game is general and educational, not medical advice. Mental illness is common, serious and treatable. If you or someone you know is struggling, please reach out to a doctor or a local crisis line.
