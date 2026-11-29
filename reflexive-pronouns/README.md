# Reflexive pronouns — an animated English grammar lesson

Spotlight, Module 4 grammar: **myself · yourself · himself · herself · itself · ourselves · yourselves · themselves**,
and the Russian *-ся* trap. Level A2, for an iPad or a classroom screen. 2D only (SVG + Canvas + CSS), no 3D.

**Open:** `Reflexive_Pronouns_offline.html` — one file, works offline (iPad Files app, USB stick, e-mail).
The folder version (`index.html`) uses the shared engine and characters in [`../motion-kit/`](../motion-kit/).

**Present:** ← / → or swipe · `F` fullscreen · `1`–`9` jump to a slide · tap the characters, the cards and the table rows to hear English.

## Slides

| # | slide | what moves |
|---|---|---|
| 1 | **Reflexive pronouns** (title) | Bao the panda in front of a standing mirror; his reflection copies every move; Kiki the cockatiel on top |
| 2 | **Same person? Use -self!** | *Chris introduced Kiki* — the arrow goes to someone else; *Chris introduced himself* — the arrow loops back. Rule + *Крис представился* |
| 3 | **The -self family** (the textbook table) | rows slide in, **self** drops onto each word, a tour lights each row; *self → selves* morphs (f → ves, like leaf → leaves); tap a row to hear it |
| 4 | **How is it built?** | my/your/our + self · him/them + self · her/it + self — the two parts slide together; *hisself / theirselves / ourselfs* get crossed out |
| 5 | **Look in the mirror** | 4 illustrated examples (I · she · it · they), tap to hear the sentence |
| 6 | **Bao's morning** | Bao walks along his morning: woke up · washed · dressed (no -self) · dried **himself** — he says *I dried myself!* |
| 7 | **Do we need -self?** | flip cards from the textbook box: вытерся → *dried himself*, but сосредоточиться → *concentrate*, встречаемся → *meet*, чувствует себя → *feels well* |
| 8 | **Quick quiz** | 7 questions with instant feedback |
| 9 | **Build the sentence** | 3 word-order sentences in a row; the picture and step strip follow |
| 10 | **Useful phrases** | Help yourself! · Enjoy yourselves! · Take care of yourself! · I did it by myself! |
| 11 | **Well done!** | recap, all 8 words to tap and hear, *I can … by myself* speaking prompt, confetti |

## Characters and art

- **Bao** — `chubby-panda` (from the Pandas deck) adapted for this lesson: new *teacher* look (glasses + bow tie) and a **hand mirror** prop with an `admire()` action.
- **Chris** (he) and **Kiki** (she) — `chubby-cockatiel`; Kiki wears the new pink **bow**.
- `art.js` — hand-drawn illustrations in the same style: cockatiel heads, a kitten washing itself, mirrors, alarm clock, towel, cake, balloons, tea, blocks and more (`ReflexArt.all`).

Exported character poses (SVG/PNG) and a playground are in `../motion-kit/characters/`.

## Rebuild

```bash
node ../motion-kit/tools/check_deck.js .          # QA screenshots → qa/contact.png
node ../motion-kit/tools/build_offline.mjs .      # → Reflexive_Pronouns_offline.html
```

Fonts: Fraunces and Manrope (SIL OFL 1.1). Russian text uses the system font (the bundled fonts are Latin-only).
