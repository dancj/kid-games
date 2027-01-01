---
title: Pizzeria Restaurant Mode - Plan
type: feat
date: 2027-01-01
topic: pizzeria-restaurant-mode
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Pizzeria Restaurant Mode - Plan

## Goal Capsule

- **Objective:** A kid playing Pizzeria can choose a Restaurant mode and watch a real shop at work. Customers wait their turn in line, and each pizza slides into a visible oven, bakes, and slides back out to be sliced and handed over. This plan covers the restaurant scene only; multitasking across stations (GitHub issue #5) is later work and not active scope.
- **Means:** a behind-the-counter scene built from separate stations (prep, oven, slicing, register) that one pizza at a time moves between, so a later multitasking step can let several pizzas in (KTD1, KTD4).
- **Product authority:** this Product Contract first, then the Planning Contract, inside the repo rules in `CLAUDE.md` (young kids on iPads, tap-only, plain HTML/CSS/JS, inline SVG art, judging rules in pure functions tested by `node test.js`).
- **Execution profile:** one pull request; changes stay inside `pizzeria/`, plus the root `README.md` row and this plan. `ce-work` implements U1 → U2 → U3 → U4; `lfg` reviews, opens the PR and watches CI. Merging stays with the user, and a merge to `main` deploys to GitHub Pages.
- **Stop conditions:** stop and report if Simple mode cannot stay unchanged on the shared station flow (R2), or if the behind-the-counter scene cannot fit a portrait iPad with a tappable counter pizza (R5, R9).
- **Open blockers:** none.
- **Product Contract preservation:** Product Contract unchanged.

---

## Product Contract

### Summary

Add a Restaurant mode, picked on the Pizzeria title screen next to today's simple mode. You stand behind the counter, customers line up in front of you, and the oven sits on the back wall. The pizza moves between stations: it slides up into the oven, bakes in view, comes back down to be sliced on the counter, and goes to the customer. Decorations bought at the store appear in their own spots in the room.

### Problem Frame

Today Pizzeria shows one customer and one pizza, and baking happens in a pop-up that covers the shop (`pizzeria/game.js` `servePizza`). A kid playtester wants to see the shop itself: the moment the pizza goes into the oven and comes out is the part they described most, and they also want to see customers waiting. They later want to run several pizzas at once (cooking one, prepping another, slicing a third, taking payment), which the current one-pizza flow has no place for.

### Key Decisions

- **Scene first; multitasking later.** (session-settled: user-approved — chosen over designing scene and multitasking together, and over multitasking on today's layout: the scene is independently fun and multitasking builds on it.)
- **Restaurant is a mode chosen on the title screen.** (session-settled: user-directed — chosen over replacing today's screen and over unlocking the restaurant with money: keeps the simple screen for younger kids.) Governs R1, R2.
- **Behind-the-counter layout.** (session-settled: user-directed — chosen over a side-view shop with the oven on the right and over a thin scene strip on top of today's screen, after comparing rough sketches.) Governs R4, R5.
- **Stations from day one.** (session-settled: user-approved — chosen over reskinning today's flow and over a camera that pans to follow the pizza: makes multitasking a small later step, and keeps the whole shop in view.) Governs R7.
- **Slice on the counter, no pop-up.** (session-settled: user-approved — chosen over zooming into a big close-up: the shop never disappears.) Governs R9.
- **Only the front customer has patience.** (session-settled: user-approved — chosen over waiting customers slowly getting grumpy and over customers walking in one at a time: with one pizza at a time, a kid can do nothing about the line.) Governs R12.
- **Decorations placed in the room; oven looks the same at every upgrade.** (session-settled: user-approved — chosen over also giving Speedy and Turbo ovens their own look, and over keeping the emoji shelf.) Governs R6.
- **Paying stays automatic.** The register is a place the pizza passes through, not a tap; a paying step comes with multitasking. Governs R10.
- **Mode is picked each visit.** The game saves nothing between visits, so there is no remembered mode, and the mode cannot change mid-day. Governs R1.

### Requirements

**Mode choice**

- R1. The title screen offers Simple and Restaurant; the choice holds until the player returns to the title screen.
- R2. Simple mode plays exactly as it does today, including the pop-up oven.
- R3. Both modes use the same riddles, money, tips, unlocks, store, and day structure; only the scene and the pizza's path differ.

**Scene layout**

- R4. Restaurant mode shows a behind-the-counter scene: oven on the back wall, counter with the pizza in front of it, the front customer with the riddle bubble below, and the rest of the day's customers in a line to the side.
- R5. Topping drawers sit in a side column in landscape and below the scene in portrait; when portrait space is tight, the counter pizza keeps its size before the line does.
- R6. Each decoration owned appears at its own fixed spot in the room, and the oven looks the same at every upgrade.

**Stations and the pizza's path**

- R7. The scene has four stations (prep counter, oven, slicing, register), and the single pizza in play is always at exactly one of them.
- R8. Tapping Bake slides the pizza from the counter up into the oven, where it bakes in view for the owned oven's bake time, then slides back down to the counter.
- R9. Slicing takes the same 4 taps for 8 slices on the counter in the scene, with the pizza large enough to tap easily.
- R10. After the last slice the pizza passes through the register to the front customer, and the payment and tip show automatically.

**Customers**

- R11. The front customer orders; the day's remaining customers wait in a visible line that shrinks as the day goes on.
- R12. Only the front customer's patience runs, starting on the first build tap as today; customers waiting in line never lose patience.
- R13. A served customer leaves with their pizza and the next one steps up; a customer out of patience storms out the door, and the next steps up.

**Kid-friendly basics**

- R14. Restaurant mode is tap-only with big targets, and with reduced motion on, walking and sliding happen instantly.
- R15. The 🏠 button and the leave-mid-game guard work the same in both modes.

### Layout

Behind-the-counter scene in landscape; in portrait the drawers move below the scene (R5).

```mermaid
flowchart TB
  subgraph Scene
    Oven[Oven on back wall]
    Counter[Counter: prep and slicing]
    Front[Front customer + riddle bubble]
    Line[Waiting line]
    Register[Register]
  end
  Drawers[Topping drawers: side column in landscape, below in portrait]
  Counter -->|Bake: slides up| Oven
  Oven -->|Ding: slides down| Counter
  Counter -->|Last slice| Register
  Register -->|Handed over| Front
  Line -->|Next steps up| Front
```

### Key Flows

- F1. One customer in Restaurant mode
  - **Trigger:** The front customer steps up and the riddle is read aloud.
  - **Steps:** Kid taps drawers to build (patience starts); taps Bake; pizza slides into the oven and bakes; slides back to the counter; kid slices with 4 taps; pizza goes through the register to the customer; payment shows; customer leaves; next in line steps up.
  - **Outcome:** Same money and tip as simple mode for the same pizza and speed.
  - **Covers:** R7, R8, R9, R10, R11, R13

### Acceptance Examples

- AE1. **Covers R12.** **Given** 4 customers waiting in line, **when** the kid takes 40 seconds building the front customer's pizza, **then** the waiting customers look unchanged, and the front customer's patience is where it would be in simple mode.
- AE2. **Covers R13.** **Given** the front customer's patience runs out mid-build, **when** they storm out the door, **then** it counts as a no-sale customer for the day as today, the unfinished pizza is cleared, and the next customer steps up.
- AE3. **Covers R3, R10.** **Given** the same correct pizza served at the same patience level, **when** it is served in Restaurant mode and in simple mode, **then** the price and tip are identical.
- AE4. **Covers R6.** **Given** the kid buys the cat at the store between days, **when** the next day starts in Restaurant mode, **then** the cat appears at its spot in the room and tips get the usual +$1.
- AE5. **Covers R14.** **Given** reduced motion is on, **when** the kid taps Bake, **then** the pizza appears in the oven at once, and the bake still takes the oven's bake time.

### Success Criteria

- On an iPad playtest, the kid can point out the pizza going into the oven and coming back out, and the customers waiting in line, without help.
- Simple mode is unchanged to a player who knows it.
- `node test.js` passes, including checks that Restaurant mode's scoring matches simple mode's.

### Scope Boundaries

- Multitasking: more than one pizza in play at once, across stations (issue #5).
- A paying tap at the register.
- Ovens that look different at each upgrade.
- Saving the chosen mode or progress between visits.
- A camera that pans or zooms around the shop.

<!-- ce-section: work-relationships -->
### How This Work Fits Together

This plan covers the restaurant scene with one pizza at a time. The breakdown below is the current understanding, not a committed roadmap.

- Multitasking across stations: cooking one pizza while prepping, slicing, and paying for others. Depends on this plan's stations (R7). Still to decide: whether waiting customers' patience starts running once several pizzas can be in play, and whether paying becomes a tap.

### Outstanding Questions

**Deferred to Planning**

- Exactly where each decoration sits in the room, and how the register is drawn.

### Sources / Research

- Today's flow: `pizzeria/game.js` `tapBin` starts the patience clock on the first build tap (line 376); `servePizza` stops it and opens the pop-up oven with a 100ms bake bar (lines 458-477); `tapSlice` needs `CUTS_NEEDED = 4` taps and then calls `scoreAndShow` (lines 42, 486-497).
- `CUSTOMERS_PER_DAY = 5` and one `state.customer` with no queue (`pizzeria/game.js` lines 49-69). `customerLeaves` shows "No sale" and still counts the customer toward the day (lines 448-454).
- Bake time 4000 / 2200 / 1200 ms by oven upgrade (`bakeMs`, `pizzeria/game.js` line 77).
- Decorations render as emoji in `#decorShelf` (`pizzeria/game.js` lines 592-596); `decoCount()` adds +$1 to the tip on correct orders (line 508).
- Price and tip are computed inside `scoreAndShow` (`pizzeria/game.js` lines 499-527), which is not pure and not covered by `pizzeria/test.js`; AE3's check needs that calculation reachable from tests.
- Layout media queries: portrait `max-aspect-ratio: 4/5` and landscape `min-aspect-ratio: 5/4` with drawers in a side column; reduced-motion rule disables animation (`pizzeria/style.css` lines 223-245).
- No save between visits: no `localStorage` or `sessionStorage` anywhere in `pizzeria/`.
- 🏠 and `beforeunload` share `busy()` (`pizzeria/game.js` lines 600-608).

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One station flow drives both modes.** The pizza's place is a single `stage` value (`prep`, `oven`, `slice`, `register`) that the existing flow functions (`servePizza`, `startSlicing`, `tapSlice`, `scoreAndShow`) advance. A `mode` value (`simple` or `restaurant`) decides only how each stage is drawn: Simple keeps the pop-up oven exactly as today, Restaurant draws it in the scene. This answers the open area "does simple mode run on the new station flow": yes, because two flows would drift apart. Implements the "Stations from day one" Key Decision; governs R2, R3, R7.
- KTD2. **Inputs are guarded by the stage.** Each flow function sets `state.stage` directly, and `stage === 'slice'` replaces today's `state.slicing` flag, so there is one source of truth. Building taps, chips, Scrape and Bake only work at `prep`, and slicing taps only at `slice`. `customerLeaves` sets the stage to `null` before the storm-out, so a late tap can't restart the patience clock or serve a customer who already left. Without the overlay covering the screen, Restaurant mode's drawers stay visible during baking and slicing, so these guards are what keep a mid-bake tap from changing the pizza. In Restaurant mode the drawers, chips, Scrape and Bake also look dimmed and ignore touches outside `prep`, so a kid sees they are resting rather than broken; 🔊 stays live. Governs R7, R8, R9, R13, R14.
- KTD3. **Scoring moves into a pure function.** `scorePizza(customer, pizza, patience, decoCount)` returns `{correct, price, tip, total}`; `scoreAndShow` calls it and keeps only the state and DOM updates. That makes AE3 (same money in both modes) testable, and it's the same math both modes use. Governs R3, R10.
- KTD4. **The day's line is picked at day start, and orders are made when each customer steps up.** A pure `makeLine(n)` picks the day's names and faces when the day opens. Each riddle is still generated by `newOrder` when that customer reaches the front, so toppings unlocked mid-day still show up in riddles, as today. Simple mode uses the same line but doesn't draw it. Governs R11, R12.
- KTD5. **Scene art is inline SVG plus positioned emoji, and motion is CSS.** The back wall and oven reuse today's oven drawing through an `ovenSvg({ empty: true })` option that leaves out the pizza inside; Simple mode keeps today's default. The only pizza ever seen in the wall oven is `#pizza` itself, slid up into it (R7). Customers, the register and decorations are emoji at fixed spots, the same emoji the store and shelf already use. The pizza slides between stations with CSS transitions keyed to a stage class. Because the oven and customer sit in different grid areas on each iPad size, JS measures `#pizza` and the target (oven opening or customer) with `getBoundingClientRect` and sets `--dx`, `--dy`, `--s` custom properties that the stage-class transform uses. The existing reduced-motion rule turns off every transition, and the JS skips its animation waits when `prefers-reduced-motion: reduce` matches, so stage changes happen at once (R14, AE5). Governs R4, R6, R8, R14.
- KTD6. **Restaurant layout restyles the existing shop screen.** Restaurant mode adds a `restaurant` class to `#screen-shop` plus two new blocks: a back wall (oven, bake bar, decorations) and a line strip next to the front customer. CSS grid reorders the existing blocks behind the counter: wall on top, counter in the middle, customer row below, drawers in the side column in landscape and at the bottom in portrait. Reusing `#pizza`, the chips, the buttons and the drawers keeps one set of handlers for both modes. Governs R4, R5.

### High-Level Technical Design

Directional sketches, not implementation specification.

Station flow (KTD1, KTD2). Each stage allows only certain inputs; the mode only changes how the stage is drawn.

```mermaid
stateDiagram-v2
  [*] --> prep: customer steps up
  prep --> oven: Bake tap
  oven --> slice: bake time elapsed
  slice --> register: 4th slice tap
  register --> [*]: paid, customer leaves
  prep --> [*]: patience runs out (storms off)
```

How each stage is drawn in each mode (KTD1, KTD5):

| Stage | Inputs allowed | Simple mode shows | Restaurant mode shows |
|---|---|---|---|
| prep | drawers, chips, Scrape, Bake, 🔊 | today's shop | pizza on counter, front customer, line |
| oven | 🔊 only | pop-up oven with bake bar | pizza slid up into the wall oven, bake bar on the wall |
| slice | pizza taps | pop-up with baked pizza | baked pizza back on the counter |
| register | none | "8 perfect slices!" then result card | pizza slides to the customer, then result card |

### Assumptions

- Only the front customer ever has an active patience clock, so the line needs no timers of its own (R12).
- The result, unlock, day and store cards stay as pop-ups in both modes. They're short messages between customers, not the shop itself, so "the shop never disappears" (R9's Key Decision) is about baking and slicing.
- Decoration spots and register art are chosen during implementation (deferred in the Product Contract); any spot that doesn't cover the counter or the customer works.

### Sequencing

U1 is pure logic with tests and goes first, since the later units call it. U2 adds the mode choice and the static scene. U3 adds motion and stage-driven drawing on top of U2's layout. U4 updates the docs last.

---

## Implementation Units

### U1. Station flow, line and scoring as pure logic

- **Goal:** Pull out the rules both modes share, so tests can call them and later units can drive them.
- **Requirements:** R3, R7, R10, R11, R12; KTD1, KTD2, KTD3, KTD4.
- **Dependencies:** none.
- **Files:** `pizzeria/game.js`, `pizzeria/test.js`.
- **Approach:** Add `state.stage` (replacing `state.slicing`) and `state.mode` (default `simple`). Extract `scorePizza` from `scoreAndShow`. Add `makeLine(n)`, fill `state.line` when a day starts, and have `nextCustomer` take the next guest from it (`newOrder` accepts the guest's name and face). Set `stage` in the existing flow functions (`null` in `customerLeaves`) and guard `tapBin`, the chips, Scrape, Bake and `tapSlice` on it. Simple mode's visible behavior must not change. In `test.js`, replace global `setInterval`, `setTimeout` and `clearInterval` with no-op stubs before the `eval`, and have stage tests set `state.customer = newOrder()` and `state.pizza = freshPizza()` first, so `tapBin` and `tapSlice` start no real timers.
- **Patterns:** pure helpers at the top of `pizzeria/game.js` (`decoCount`, `bakeMs`); `test.js` exports via the `module.exports` line in its `eval`.
- **Test scenarios:**
  - `scorePizza` on a correct order at patience 1 with 2 toppings and 1 decoration returns price 10, tip `ceil(1*(3+2))+1 = 6`, total 16.
  - `scorePizza` on a wrong order returns `correct: false`, no tip, total `floor(price/2)`.
  - The same pizza, customer and patience give identical results whatever `state.mode` is (AE3).
  - `makeLine(5)` returns 5 guests, each with a name and a face from `NAMES`/`FACES`.
  - `newOrder` with a given guest uses that name in its riddle text.
  - With `stage` at `oven`, `tapBin('olive')` leaves the pizza unchanged; at `prep` it adds the olive.
  - With `stage` at `prep`, `tapSlice` does nothing.
  - After `customerLeaves`, `tapBin('olive')` leaves the pizza unchanged and the customer counts once toward the day.
- **Verification:** `node test.js` passes, including the new checks, and the existing checks pass unchanged.

### U2. Mode choice and the restaurant scene layout

- **Goal:** A kid can pick Restaurant on the title screen and see the behind-the-counter shop, with the line and decorations, in both orientations.
- **Requirements:** R1, R4, R5, R6, R11, R15; KTD5, KTD6.
- **Dependencies:** U1.
- **Files:** `pizzeria/index.html`, `pizzeria/style.css`, `pizzeria/game.js`, `pizzeria/test.js`.
- **Approach:** Add a second big title button ("Restaurant 🏪") beside "Open the Shop! 🔔". Each sets `state.mode`, toggles the `restaurant` class on `#screen-shop`, and opens day 1. Add a back-wall block (empty wall oven from `ovenSvg({ empty: true })`, bake bar, decor spots) and a line strip in the customer row; both are hidden unless the screen has the `restaurant` class. Build a pure emoji-spot builder from owned decorations (`DECOR_SPOTS` map by upgrade id), drawn in `drawDecor`; Simple keeps the emoji shelf. Render the line from `state.line` in `nextCustomer`. Use CSS grid areas under `.restaurant` for landscape (`min-aspect-ratio: 5/4`) and portrait (`max-aspect-ratio: 4/5`), keeping the counter pizza's size ahead of the line in portrait.
- **Patterns:** existing landscape grid in `pizzeria/style.css` (`#screen-shop.active` at 5/4); SVG template strings like `ovenSvg`; `drawDecor`.
- **Test scenarios:**
  - The decoration builder with no decorations owned returns empty output; with all 5 owned, it includes all 5 emoji and no `undefined`/`NaN`.
  - The line-strip builder for 4 waiting guests includes 4 faces; for 0 it is empty.
  - `ovenSvg({ empty: true })` has no pizza markup and no `undefined`/`NaN`, and the default `ovenSvg()` used by Simple mode still draws the pizza inside.
- **Verification:** `node test.js` passes. In a browser at landscape and portrait iPad sizes, Restaurant shows oven on top, counter pizza in the middle, customer and line below, and drawers beside or below; Simple looks as it does today.

### U3. The pizza's path and customer motion

- **Goal:** In Restaurant mode, the pizza visibly slides into the oven, bakes, comes back for slicing on the counter, and goes to the customer, and customers step up and leave.
- **Requirements:** R8, R9, R10, R12, R13, R14; KTD1, KTD2, KTD5.
- **Dependencies:** U2.
- **Files:** `pizzeria/game.js`, `pizzeria/style.css`, `pizzeria/test.js`.
- **Approach:** In Restaurant mode, `servePizza` sets `stage = oven` and adds a stage class so `#pizza` slides up and shrinks into the wall oven, runs the same bake timer, and fills the wall's bake bar instead of opening `#overlay-oven`. `startSlicing` slides the baked pizza back onto the counter, and taps on `#pizza` call `tapSlice`, which redraws `#pizza` with cuts. After the 4th cut, the pizza slides toward the customer (register), then `scoreAndShow` runs. `customerLeaves` sets the stage to `null` (KTD2), then plays a short "storms out" class on the front customer before the result card. Before a correct or wrong-order result card, the served customer slides out together with the pizza. When the next customer comes up, `nextCustomer` plays a short step-up on the new front customer as the line strip shrinks. Outside `prep`, Restaurant mode dims the drawers, chips, Scrape and Bake (KTD2). Simple mode's branch keeps today's overlay code path. Prompt text ("Ding! Tap the pizza…") goes in a label on the back wall. Slide targets are measured per KTD5. Animation waits use short timeouts that match the CSS duration under normal motion, and are skipped when reduced motion is on (KTD5).
- **Patterns:** `servePizza` / `startSlicing` / `tapSlice` in `pizzeria/game.js`; `.slice-wrap` pop and `.flame` animations in `pizzeria/style.css`.
- **Test scenarios:**
  - The baked, cut pizza on the counter renders clean for cuts 0–4 (the existing `drawPizza({baked, cuts})` check covers the markup both modes use).
  - With `state.mode = 'restaurant'` and `stage = 'slice'`, four `tapSlice` calls reach `register` (asserted through the stage value; the DOM is stubbed).
  - `bakeMs` is unchanged by mode (AE5: reduced motion changes the slide, never the bake time).
- **Verification:** `node test.js` passes. In a browser, Restaurant mode: Bake slides the pizza into the oven, the bar fills for the oven's bake time, the pizza comes back and slices in 4 taps on the counter, and payment shows with the same amounts as Simple. Drawer taps during the bake do nothing, and the drawers look dimmed. A served customer leaves with the pizza; a customer who runs out of patience storms out; either way the next one steps up. The slides land on the oven and customer in both landscape and portrait. With reduced motion on, stage changes are instant with no pause.

### U4. Docs

- **Goal:** Players and parents know Restaurant mode exists.
- **Requirements:** R1.
- **Dependencies:** U3.
- **Files:** `pizzeria/README.md`, `README.md`.
- **Approach:** Add a short Restaurant mode paragraph to `pizzeria/README.md`'s How it works. Update the Pizzeria row description in the root `README.md`.
- **Test expectation:** none — docs only.
- **Verification:** both READMEs mention Restaurant mode; the root row's play link is unchanged.

---

## Verification Contract

| Gate | Command or check | Proves |
|---|---|---|
| Logic tests | `node test.js` from `pizzeria/` | U1–U3 pure logic: stages, scoring parity (AE3), line, guards, SVG output with no `undefined`/`NaN` |
| Other games untouched | `git diff --stat main` shows changes only under `pizzeria/`, `README.md` and `docs/plans/` | scope |
| Browser: Simple mode | open `pizzeria/index.html`, play one customer in Simple | R2 unchanged |
| Browser: Restaurant mode | play a customer in Restaurant, in landscape and portrait iPad sizes | R4, R5, R8–R11, R13, F1 |
| Browser: reduced motion | emulate `prefers-reduced-motion: reduce` and bake once | R14, AE5 |

## Definition of Done

- Every unit's verification passes, and `node test.js` prints `all checks passed`.
- Simple mode plays a full customer exactly as before (pop-up oven, slicing, result).
- Restaurant mode plays a full day of 5 customers in landscape and portrait without console errors.
- No abandoned experiments or dead code left in `pizzeria/`.
