# Sumo clickable prototype

Open `index.html` in a browser (double-click works). It's the version 1 flow for one receipt with a sample bill. No backend: nothing is sent or saved.

## Where to change things

| To change | Edit |
|---|---|
| Colours, fonts, sizes, spacing, roundness, shadows, motion | `tokens.css` (the one place for visual design) |
| Buttons, cards, chips, the people o's, sheets, toasts | `components.css` |
| Layout of each of the seven screens | `screens.css` |
| Sample bill, people, payment handles, all message wording | `data.js` |
| Screen content and behaviour | `app.js` (one function per screen in `SCREENS`) |
| Phone frame and side panel (not part of Sumo itself) | `prototype.css` |

The **Tweak the look** panel on the left edits the main tokens live (greens, accent, background, text, heading and body fonts, heading weight, roundness). Hit **Copy as CSS** and paste the lines into `tokens.css` to keep them.

The logo is inline SVG from `Logo/sumo_logo.svg` and takes its colour from the `--logo` token.

## Flow

1. Scan: tap the shutter (or Upload) for a fake scan
2. Review: tap an item to fix it, add items, change the tip
3. Share: add or remove people, add PayPal, edit the message, share
4. Claim (friend): pick who you are, tick what you had; shared items split automatically
5. Pay (friend): pick Venmo or Cash App to see the prefilled link, then "I've paid"
6. Dashboard (organizer): confirm or mark paid, copy a nudge
7. Everyone square: appears when the last person is marked paid

Maths: tax and tip are split in proportion to each person's items; shared items split evenly among whoever claimed them.
