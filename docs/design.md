# Designing app screens

How to judge a screen: for `/design`, the UI foundation, screen builders and the UI review. Kit-owned, the same in every app.

**What wins, in order:**

1. The spec: behaviour, data, permissions, and anything the user typed.
2. The owner's notes and the app's system: tokens, `components/ui`, the patterns, `docs/internals/web-ui.md`, and the frame.
3. This file, where those say nothing. In `/design directions`, the owner's notes override it outright.

Who the app serves, and why, is in `AGENTS.md`'s opening. Design for that person doing that job. Screens should feel exact and quiet: trust comes from being right and predictable, never from ornament.

## The frame and the system

- The frame decides structure, layout and content; components carry the drawn values. Undrawn states come from the components and patterns.
- At 1440 and 390 the screen matches the frame; in between it reflows on purpose.
- The code is the current system, so an older frame never undoes a newer decision. A frame that disagrees with the code is raised in the PR, never patched on one screen.
- Screens use only existing components and patterns; builders read the `/_system` page's source to see them. A missing one, or a change to a shared component or the look, goes in your report and is built in an Opus piece, never as a one-off.
- Navigation, what a feature means, and a new kind of visual element are the owner's to decide. Raise them in your report; the coordinator asks.

## Before building

Write down what the user came to do, what they check first, the control that finishes the job, and what would change their next step.

List the states this screen can really be in, and build each one: first use, nothing yet, filtered to nothing, loading, one item and hundreds, long text and big numbers, invalid input, failure, no access, read-only, waiting on the server, and confirming a destructive action. Skip the ones the product can't reach.

## Layout

- **The work is on screen at once.** The table, form or record shows without scrolling. A summary, if there is one, stays short enough for that. No greeting banner, and no centred hero over a grid of cards.
- **Familiar beats clever.** Reuse the app's patterns, because people learn them once. A new layout is for a job they don't fit, and it becomes a pattern.
- **Layout by job:**
  - many things to act on: a table or list, with row actions where the eye already is;
  - one record: the facts that identify it and its actions first, history after;
  - create or edit: the form pattern, one column;
  - an overview: what needs attention first. A stat card belongs only where the user acts on that number;
  - first use: one line on what this is, plus the action that starts it.
- **One thing leads each region.** If everything weighs the same, rework the layout before building. Fix a weak screen by giving its lead more size or a better position, not by adding effects. Thin content gets less layout, not padding.
- **Weight shows importance.** Items that differ in importance don't sit in equal boxes; order, group or size them. A hole left by a half-filled row or a lone last item is a bug.
- **Repeated rows share columns** (lists, settings, navigation): fixed slots for icons and trailing actions, or one parent grid, never widths sized row by row.

## Type, space and colour

- Build hierarchy from size, weight and space before borders, fills or colour.
- Group with space first. A border, card or fill is for a group that space can't show, a selected or interactive element, or a warning. Never a card inside a card.
- Spacing follows relationships: a label sits close to its field, a group's items share one rhythm, groups sit further apart. The parent sets spacing with `gap`; fix an awkward gap by regrouping, never with a one-off margin.
- Equal things look equal: peers share type and value position even when one value is longer.
- Monospace for code, keys and IDs only. Sentence case everywhere. No all-caps labels above headings and no decorative section numbers.
- Colour carries a meaning the app defines once (status, sign, a series, the primary action) and keeps everywhere, always with a second cue: text, an icon or position.
- Too much content and too much emphasis are separate faults. Remove or merge for the first; quiet colour, weight and borders for the second. Something still leads.
- No decorative gradients, glows, glass, textures, grid backgrounds or ornamental shadows. Badges are for status, not ordinary metadata. A sidebar row doesn't need an icon, a badge and a count at once.

## Copy

- The glossary's terms (`GLOSSARY.md`, or what `docs/agents/domain.md` names), exactly. The user's words, never schema fields or component names.
- Plain words and active verbs. A button says what it does.
- An error says what went wrong and what to do: "Couldn't save the invoice. Check the amount and try again."
- Status words claim only what the system knows: "Saving…" until the server confirms, then "Saved".
- Every number shows its unit; totals and charts also show their period.
- Derived numbers are computed from full precision and rounded only for display.
- Never invent data, counts, deadlines or certainty.
- No text that describes the screen ("Here you can manage…"). No em dashes in sentences.

## Data

- **Tables:** the data table pattern provides the basics: a semantic `<table>`, numeric columns and their headers right-aligned with tabular numerals, one unit and precision per column, and the mobile form. Screens choose and order columns for the task, never cut a header short, and show any active filter with a one-step way back to all rows. The spec sets the default view; show a total only when the backend already has one.
- **Charts** only where a relationship is quicker to see than to read.
  - Bars start at zero, and peers share a scale.
  - The title names the measure, unit and period.
  - Label series directly when there are few; otherwise use the chart pattern's legend.
  - Colour separates series.
  - A table or a sentence gives screen readers the same data.

## Forms and actions

- Every field has a visible label; a placeholder is never the label.
- A field's error sits beside it and says how to fix it. What the user typed survives every error; nothing is silently reset or clamped.
- A pending button keeps its label and shows that it's busy.
- A few options that fit are shown together (a radio or toggle group), not hidden in a select.
- A disabled control says why when that isn't obvious. Hide what the user can never use.
- Links go somewhere; buttons do something.
- A dialog holds a short, self-contained task or a confirmation; work that needs the page behind it stays on the page. Only a confirmation opens on top of a dialog.
- A destructive action names the act and the object ("Delete project"), never "OK" or "Confirm". Friction matches the damage, and undo is offered when the system can really undo.
- A failed optimistic update rolls back where the user can see it, with the reason.
- Toasts confirm actions or report background events. Field errors never go in a toast.

## Motion, icons and images

- Motion only shows a change (something opened, moved, arrived or was confirmed), uses the motion tokens, and never plays on load or on scroll. The screen works with reduced motion.
- Icons support labels. An icon alone is for universal actions only (close, search, more), and it always has an accessible name. No decorative icon tiles; where icon media goes is the patterns' call.
- No stock photos, decorative illustrations or fake screenshots. An empty state is a line of text and its action, unless the Direction has an illustration style.

## Access and reflow

- Landmarks, one `h1` per page, headings in order, the shell's skip link, Base UI or native controls. WCAG 2.2 AA. Reading order is source order.
- A flex or grid child holding text that can overflow gets `min-w-0`. Page overflow is never hidden: content wraps, truncates with the full value reachable, or scrolls in its own region.

## The review pass

`/design` runs it on Paper screenshots and fixes as it goes. Builders can't see the screen, so they apply it to their code. The UI review runs it in the browser on the changed flows and reports ranked findings, systemic ones first, plus what it actually checked. It fixes nothing; `/build` routes the fixes.

1. **Frame:** at 1440 and 390 the screen matches its frame or the reference screen; the task is clear, and the state that matters shows without scrolling.
2. **States:** each reachable state, long content, big numbers.
3. **Copy:** glossary terms, honest status, errors that say what to do.
4. **Layout:** one lead per region, no holes, nothing said twice.
5. **Type, space and colour:** peers equal, gaps set by parents, colour meaning the same everywhere.
6. **Data:** the table pattern used as built, charts honest, filters visible.
7. **Restraint:** anything that carries no meaning, affordance or grouping comes out.
8. **Themes and reflow:** both themes, if the app has two; no overflow from 390 to 1440.
9. **Access:** keyboard order, visible focus, accessible names, errors tied to fields, contrast.
