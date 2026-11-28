# Mini World — Game Design

A cosy 2.5D town-rebuilding puzzle game for the web.
Inspired by Dark Cloud's Georama: rebuild a broken village so every villager is happy.

The big twist vs Dark Cloud: **parts are not tied to people.** Any villager can live in any home, and every wish is about *what's around them*, not *which exact piece they get*. So every wish has lots of ways to meet it, and the whole level has many solutions.

---

## 1. The one-sentence pitch

> Place homes, trees, streams and lanterns on a little floating island so that every villager's wish comes true at the same time — and watch the grey, broken forest bloom back to life.

---

## 2. Core idea: wishes are about *things*, not *pieces*

Every piece has a few **tags** (little icons). Wishes ask for tags, not pieces.

| Tag | Meaning | Pieces that have it |
|---|---|---|
| 🌸 Flower | pretty blooms | Flower Bed, Apple Tree, Lily Pond |
| 🌳 Shade | somewhere cool | Oak, Pine, Apple Tree, Treehouse, Burrow (shaded inside) |
| 🍎 Food | something to eat | Apple Tree, Berry Bush, Beehive |
| 💧 Water | wet stuff | Stream, Pond, Lily Pond, Firefly Pool, Well |
| 〰️ Flowing | *moving* water | Stream (only if joined to the Spring), Waterwheel, the Spring |
| 🏮 Light | glows at night | Lantern, Glow-shroom Ring, Firefly Pool |
| 🔔 Noisy | loud | Windmill, Waterwheel, Beehive (bees buzz!) |
| ⚙️ Power | makes things turn | Windmill, Waterwheel |
| ⬆️ Tall | blocks the view | Pine, Windmill, Treehouse, Great Owl Tree |
| ⛰️ High | you live up high | Treehouse, or *any* home on the Hill |

**Why this works:** A piece with two tags (Apple Tree = Flower + Shade + Food) can solve two people's wishes at once. A piece with a "bad" tag (Beehive is Food but also Noisy) can fix one person and upset another. That's where the puzzle lives.

---

## 3. The level: Hushwood Hollow (forest)

### Story (kept tiny)
Old Hoot, the Great Owl, watched over Hushwood Hollow from the giant tree in the middle. One night a great storm blew the village apart and Hoot flew away. You're a wandering builder with a satchel full of the village's scattered pieces. Rebuild the hollow so everyone's happy, and maybe Hoot will come home.

### The map
A small square floating island, about **9×9 tiles** (tuned in playtesting). It starts grey and wilted.

Things already on the map that you **can't move**:
- **Great Owl Tree** (2×2, middle-north) — Tall. Hoot's old home. The big landmark.
- **The Spring** (north edge) — where all streams start. Counts as Flowing water.
- **The Hill** (a 3×3 raised bit, south-east) — any home put here counts as ⛰️ High. Homes on the Hill can **see over** Tall things.
- **Town Square** (1 tile, near the middle) — paths join here.
- **3 big rocks** — just in the way, to make space tighter.
- **Compass edges** — the east edge shows a rising sun ☀️ (needed for one wish).

### Pieces you get (your satchel)

**Homes** (10 homes, 8 villagers → you get to choose; 2 spare)
| Home | Size | Special |
|---|---|---|
| Mushroom Cottage ×3 | 1 tile | plain and cosy |
| Log Cabin ×3 | 1 tile | plain and cosy |
| Treehouse ×2 | 1 tile | ⛰️ High, ⬆️ Tall, 🌳 Shade |
| Burrow ×1 | 1 tile | 🌳 Shade (it's underground) |
| Lily Hut ×1 | 1 tile | must sit next to water; counts as 1 wet side |

Every home has a **door** (rotate to aim it). Some wishes care which way the door faces and what's in front of it.

**Nature**
- Pine Tree ×3 — Shade, Tall
- Oak Tree ×2 — Shade
- Apple Tree ×1 — Shade, Food, Flower (the "golden" multi-use piece)
- Berry Bush ×2 — Food
- Flower Bed ×3 — Flower
- Beehive ×1 — Food, Noisy
- Glow-shroom Ring ×2 — Light

**Water**
- Stream pieces ×6 (straight / bend / split; rotate) — Water. Only **Flowing** if joined up to the Spring. A stream that isn't joined shows as a dry ditch, so you can see it instantly.
- Pond ×1 — Water (still)
- Lily Pond ×1 — Water, Flower
- Firefly Pool ×1 — Water, Light
- Well ×1 — Water
- Waterwheel ×1 — must sit on a *flowing* stream. Power, Noisy, Flowing.

**Village**
- Windmill ×1 — Power, Noisy, Tall. Needs wind: nothing Tall right next to it.
- Lantern ×3 — Light
- Path ×10, Bridge ×1 (path over a stream)

You **don't** have to use everything. Spare pieces are part of the choice.

---

## 4. The villagers and their wishes

"Next to" = the 8 tiles touching a home (diagonals count).
"Within 2" = up to 2 steps away (a 5×5 box around the home). The game always draws this ring for you, so players never have to count.

| # | Villager | Their words | The actual rule | Some ways to solve it |
|---|---|---|---|---|
| 1 | **Pip** the squirrel (jumpy) | "Up high, where foxes can't reach me! And keep that fox away." | Home is ⛰️ High **and** Rusty doesn't live within 2. | Treehouse anywhere far from Rusty · any home on the Hill · Treehouse *on* the Hill |
| 2 | **Rusty** the fox (baker, actually lovely) | "I bake at sunrise. I need the morning sun on my door." | Door faces east, and nothing ⬆️ Tall in the 3 tiles in front of it. *(On the Hill, he sees over Tall things.)* | Any home on the east side facing out · anywhere with a clear row · on the Hill even with pines in front — but Pip wants the Hill too! |
| 3 | **Marigold** the hedgehog (gardener) | "Surround me with blooms!" | 3 or more 🌸 Flower things next to her home. | 3 Flower Beds · 2 beds + Apple Tree · bed + Apple Tree + Lily Pond · etc. (5 flower pieces in total, so many combos) |
| 4 | **Bramble** the bear (sleepy) | "Just a shady, quiet spot for my naps." | 🌳 Shade next to home **and** nothing 🔔 Noisy within 2. | Any tree beside him · put him in the Burrow · put him in a Treehouse (it's its own shade). Must keep Windmill, Waterwheel *and* Beehive away. |
| 5 | **Wren** the bird (singer) | "I write my songs to the sound of running water." | 〰️ Flowing water within 2. | Live near the Spring · run a stream past her · live near the Waterwheel (but that's Noisy — careful near Bramble). A still pond does **not** count — teaches "flowing". |
| 6 | **Lily** the frog | "Wet feet, always!" | Water touching her home on 2 or more sides (straight sides, not corners). | Between two stream bits · stream + pond · in the Lily Hut + 1 water · at a stream bend · next to the Well and a pond |
| 7 | **Tobias** the badger (miller) | "My millstones need power, and I deliver flour to the Square." | ⚙️ Power within 2 **and** a path from his door to the Town Square. | Windmill nearby (in the open) · Waterwheel nearby (on a flowing stream) · short path or long winding path — both Noisy, so he and Bramble pull apart |
| 8 | **Dot** the mouse (scared of the dark) | "No dark corners near my home, please." | 2 or more 🏮 Light things next to her home. | 2 Lanterns · Lantern + Glow-shrooms · Firefly Pool + anything · 2 Glow-shroom Rings |

### Where the tension is (what makes it a puzzle, not a checklist)
- **The Hill** is wanted by Pip (to be High) *and* is a sneaky fix for Rusty (see over trees) — but Pip won't live near Rusty.
- **Noise:** Tobias needs a Windmill or Waterwheel close. Wren likes the Waterwheel's flowing water. Bramble hates both. The Beehive is also Noisy, so using it as Food comes with a catch.
- **Tall things:** Pine Trees and Treehouses give shade (Bramble) and height (Pip) but block Rusty's sunrise. The Windmill is Tall too *and* hates Tall things next to it.
- **Space:** The island is small. Marigold's 3 flowers, Dot's 2 lights and Lily's 2 water sides all eat tiles around their homes.
- **Shared pieces:** The Apple Tree can sit between Marigold and Bramble and help both. The Firefly Pool can be Lily's water *and* Dot's light if they're neighbours. Clever players find these "two birds, one stone" spots.

### How the level is introduced (gentle ramp)
Villagers arrive in three waves. Each wave brings new pieces. You can move anything at any time, so later arrivals may make you rearrange — that's on purpose.

1. **Wave 1 – Pip, Rusty, Marigold.** Teaches: placing, rotating doors, the Hill, tags. Very hard to fail.
2. **Wave 2 – Bramble, Wren, Lily.** Teaches: "within 2" rings, flowing vs still water, the first clash (noise).
3. **Wave 3 – Tobias, Dot.** Teaches: power, paths, and squeezing it all in.

---

## 5. Rewards

Since there's no bigger RPG around it, rewards need to feel good on their own. Ideas, then what I recommend.

### Reward ideas (the menu)
1. **The world comes back to life.** Grey, wilted tiles bloom with colour around each happy villager. Simple and very satisfying.
2. **Villagers move in and live there.** Once happy, they walk around, do their job and show off: Rusty's chimney puffs, Wren sings little music notes, Tobias's millstone turns, Dot lights the lanterns at dusk.
3. **Keepsake gifts.** Each happy villager gives you a decoration with no puzzle use, just for looks, kept forever: Pip → Acorn Wind Chime, Rusty → Bread Cart, Marigold → Rose Arch, Bramble → Hammock, Wren → Music Stump, Lily → Lily Lamp, Tobias → Flour Sacks, Dot → String of Paper Lanterns.
4. **Story bits.** Each villager tells a short piece of what happened the night of the storm. All 8 together explain where Hoot went.
5. **Snapshots / photo album.** Each happy villager adds a cute "moment" card to an album (Bramble asleep in his hammock, etc.).
6. **Your Mini World globe (the meta reward).** The menu is a tiny planet. Each finished town becomes a floating island that docks onto it. Over a full game you build a whole little world, which is where the name comes from.
7. **Free Build mode.** Finish a town and you unlock a sandbox version with unlimited pieces and your keepsakes, to decorate however you like.
8. **Season skins.** Extra-hard goals unlock autumn / snowy / blossom versions of the town.
9. **Remix challenges.** Because the level has many solutions, after finishing you unlock twists that force a *different* answer: "Drought" (no streams), "Still Air" (no Windmill), "Tiny Hollow" (2 fewer rows), "Bramble moves into the Treehouse".

### What I recommend
| When | You get |
|---|---|
| **Each wish met** | That part of the forest blooms with colour · the villager moves in and starts their little routine · they give you their **Keepsake** · one line of the storm story · a snapshot card |
| **Everyone happy at once** (the big one) | **Hoot the Great Owl comes home.** Night falls, everyone gathers in the Square, lanterns float up, a short festival scene plays. The island lifts off and docks onto your **Mini World globe**. **Free Build** unlocks. Hoot gives you a feather that would unlock the next region later on. |
| **Extra leaves** (for players who want more) | See below; these unlock **season skins** and **Remix challenges** |

### Three leaves per town (like stars)
- 🍃 **Restored** — everyone's wish met at the same time.
- 🍃 **Tidy Town** — also: every home is joined by path to the Town Square.
- 🍃 **Heart's Delight** — also: find every villager's *secret wish*.

**Secret wishes** are hinted at in what villagers say when you click them, but never spelled out. Finding one makes a little ✨ and that villager does a happy dance.
| Villager | Hint they drop | Secret wish |
|---|---|---|
| Pip | "I could eat apples all day…" | Apple Tree next to home |
| Rusty | "Berry pie would be lovely." | Berry Bush within 2 |
| Marigold | "My flowers miss their buzzing friends." | Beehive within 2 |
| Bramble | "I can *smell* honey from far away…" | Beehive exactly 3 away (close enough to smell, too far to hear!) |
| Wren | "I'd love to sing to Old Hoot's tree." | Door faces the Great Owl Tree |
| Lily | "Fireflies are my favourite night-lights." | Firefly Pool touching her home |
| Tobias | "My best customer is the baker." | Rusty lives next door |
| Dot | "I don't like walking on wet grass." | Path from her door to the Square |

These pull against each other on purpose (Marigold wants the Beehive close; Bramble wants it exactly 3 away; Bramble hates noise within 2), so getting all 8 is the real brain-teaser.

---

## 6. How it feels to play (UX)

### Screen layout
- **Middle:** the island, seen from an angle (2.5D). Rotate the view in 90° turns, zoom in/out.
- **Top:** a row of 8 villager portraits. Face shows mood: 😟 not yet / 🙂 nearly / 😄 happy.
- **Bottom:** the satchel tray. Pieces sorted by type, with a count and their tag icons.
- **Corner:** Undo / Redo, and the three leaves.

### Controls (mouse first)
- **Drag** a piece from the tray onto the island.
- **R** or scroll wheel to rotate (homes show a little door arrow).
- **Click** a placed piece to pick it up again. **Right-click** sends it back to the tray.
- **Drag a villager portrait onto a home** to move them in. Drag onto a different home to move them. That's how mixing and matching works.

### Feedback (this matters most)
- **Click a villager** → speech bubble with their wish in their own words, plus a clear "rule card" underneath with icons (e.g. `〰️ within 2`). Their home and the area they care about light up on the map.
- **While dragging a piece**, the faces in the top bar react live: anyone this would make happy bounces, anyone it would upset frowns. So you see the effect *before* you drop it.
- **When someone gets upset,** a thin dotted line points from them to the thing bothering them (e.g. Bramble → Windmill).
- **Ranges are always drawn**, never counted by the player: hovering a Noisy piece shows its noise ring; hovering a home shows its "next to" and "within 2" zones.
- **Dry streams** look like empty grey ditches; flowing ones sparkle and move. No guessing.
- **Colour comes back** around each happy villager, so progress is visible across the whole map at a glance.

### Rules of kindness
- No timer, no lives, no fail screen. Nothing is ever wasted; every piece can be moved for free.
- Undo everything.
- An optional **Hint** button that, in steps: (1) points at the unhappiest villager, (2) highlights the tiles where their wish *could* work, (3) suggests a piece. Never solves the whole level.
- Progress saves automatically.

### Flow
Title → Mini World globe (one grey island) → click it → short intro (Hoot's tree, the storm, empty island) → Wave 1 arrives → build → Waves 2 & 3 → everyone happy → festival → island docks onto the globe.

---

## 7. Look and sound

- **Style:** soft, chunky, low-detail 3D-ish shapes with flat colours, like a toy diorama. The island floats, with layered dirt and roots showing under its edges.
- **Palette:** muted greys at the start → warm greens, mossy teal, mushroom reds, lantern gold once restored.
- **Villagers:** round, simple animal shapes with dot eyes. Bob when idle, hop when happy.
- **Gentle motion everywhere:** trees sway, streams flow, fireflies drift, chimney smoke puffs, Windmill turns.
- **Day/night:** a slow, gentle cycle. Lights matter visually at night (Dot's lanterns glow).
- **Sound:** soft wooden "clunk" when placing, a little chime per happy villager, birdsong and stream sounds that get richer as the forest comes back. Calm acoustic music.

---

## 8. Making sure there are many solutions

When the level is built, we'll run a checker that tries lots of layouts and confirms:
- there are **many** different full solutions (not just 1 or 2),
- the 1st leaf is fairly easy, the 2nd is medium, the 3rd is properly tricky,
- no single "obvious" layout solves everything by accident.

Piece counts and map size get tuned from that.

---

## 9. Out of scope for now
- More levels (only Hushwood Hollow for now; the globe will show other islands as "coming soon").
- Free Build and Remix challenges: designed here, built after the main level works.
- Phone/touch controls: later.

---

## 10. Open questions
1. Are Remix challenges and Free Build worth including in this first build, or only later?
2. Do you like the floating-island Mini World globe as the overall reward?
3. 8 villagers for the first level: right size, or start smaller (e.g. 6)?
