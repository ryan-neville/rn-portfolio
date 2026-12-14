// Mirrors the flashcard submodules' pronunciation clips into this project's
// `public/`, so they are served here too.
//
// The submodules' pages are imported as React components
// (app/projects/japanese-flashcards/page.tsx and its universal/ sibling), but
// importing a component brings none of its `public/` directory with it — Next
// only ever serves the `public/` of the project being built. Both apps ask for
// their clips at the absolute path `/audio/<lang>/<stem>.mp3` (see
// app/lib/speech.ts in each), which under this site resolves to
// rn-portfolio/public/audio/<lang>/, so without this copy every clip 404s.
// That failure is silent by design: speech.ts treats a clip it cannot fetch as
// "no clip" and falls back to the Web Speech API, so the bug shows up as the
// wrong voice in Chrome and Edge — which bundle voices — and as silence in
// Firefox, which has no voice for most of these languages to fall back to.
//
// Both sources merge into the one public/audio/ directory rather than each
// getting its own (contrast japanese-flashcard-app's own
// scripts/sync-universal-audio.mjs, which mirrors into a separate
// public/universal-audio/ with a next.config.ts rewrite): there, the
// merge target is that app's own *committed* ja/ clips, which a prune must
// never touch. Here, public/audio/ is entirely generated — gitignored below —
// so a plain merge is safe, and a name only collides when two packs speak the
// exact same text, which produces the exact same clip anyway.
//
// Copying rather than symlinking: Windows needs elevation for directory
// symlinks, and Next's static file serving does not follow them reliably.
//
// Run automatically before `dev`, `dev:lan`, and `build` via npm pre-scripts.
// The copy is generated output and is gitignored — the clips are committed in
// the submodules, which stay their only source of truth.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SOURCES = [
  join(ROOT, "projects", "japanese-flashcard-app", "public", "audio"),
  join(ROOT, "projects", "japanese-flashcard-app", "universal-flashcard-app", "public", "audio"),
];
const DEST = join(ROOT, "public", "audio");

/** Every file under `dir`, as paths relative to it. */
function walk(dir, base = dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full, base) : [relative(base, full)];
  });
}

const present = SOURCES.filter(existsSync);
for (const src of SOURCES) {
  if (!existsSync(src)) {
    // That submodule (or the nested one inside it) is not checked out. The
    // build will fail on its own imports long before audio matters, so say
    // what is wrong and move on to whichever source is present.
    console.warn(
      `sync-flashcard-audio: ${relative(ROOT, src)} is missing.\n` +
        "  Run `git submodule update --init --recursive` to check submodules out.",
    );
  }
}

if (present.length === 0) {
  // Neither submodule is checked out. Leave whatever is already in DEST from
  // a previous run alone, rather than pruning it all away below.
  process.exit(0);
}

mkdirSync(DEST, { recursive: true });

const wanted = new Set();
for (const src of present) {
  // `force` overwrites, so a regenerated clip replaces the stale copy. Clips
  // are content-addressed by the text they speak, so editing a card yields a
  // new filename rather than new bytes under the old one — but --force
  // re-renders in a generator do rewrite a stem in place, and this handles
  // that.
  cpSync(src, DEST, { recursive: true, force: true });
  for (const name of walk(src)) wanted.add(name);
}

// Copying alone never removes anything, so a clip deleted upstream would linger
// here forever and ship in the build. Prune whatever neither source has.
let pruned = 0;
for (const name of walk(DEST)) {
  if (wanted.has(name)) continue;
  rmSync(join(DEST, name));
  pruned += 1;
}

const bytes = walk(DEST).reduce((sum, name) => sum + statSync(join(DEST, name)).size, 0);
console.log(
  `sync-flashcard-audio: ${wanted.size} clip(s), ${(bytes / 1_048_576).toFixed(1)} MiB` +
    (pruned > 0 ? `, ${pruned} stale file(s) removed` : ""),
);
