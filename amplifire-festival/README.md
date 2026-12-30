# Amplifire Festival 2027, Germany

6–7 August 2027, Hamburg, 15 acts. Page read on 30 December 2026.

## What the recipe reads

One page, `https://amplifirefestival.de/`. The whole site is this one long page.

| Fact | Parser | Verifier |
| --- | --- | --- |
| Days and town | the heading "Amplifire Festival — 06. & 07. August 2027, Hamburg" | the text above the address at the end: "6. & 7. August 2027 Alte Schleuse 23, 21107 Hamburg" |
| Acts | the descriptions of the logos in the section "Line-Up" ("The Hives Logo") | the headings of the popups that these logos open ("the hives") |

- **Dates.** Every date of the form "6. & 7. August 2027" on the page has to agree, also the two in the banner. "–",
  "bis" or "und" may stand between the days.
- **Acts.** An act counts as soon as its logo opens a popup. Then both names have to be the same, apart from capital
  letters and signs. The recipe takes the spelling of the logo, because the popups write "BAITS" and "the hives".
- **Hidden logos.** The organizer keeps some blocks on the page that no visitor sees. A logo in such a block does not
  count, because the act is not announced yet.
- **2026.** The page still has the opening hours and the popups of the 2026 edition. The recipe reads neither of them.
  If the section "Line-Up" names 2026, the check fails, because old logos would open these popups.
- The line-up is partial. The section ends with "And many more…". The recipe only adds acts. It never removes one and
  never marks the bill as final.
- `lineupPage` is `full`. The site has no other list of the acts, and the menu item "Line-Up" leads to this one.
- **Cancellation.** Both programs search the page for usual German and English words about a cancellation, a
  postponement, a move or a pause, and for the year 2028. The check then waits for a review. They leave out the
  questions and answers, the terms and the texts about the acts, because these also explain what happens after a
  cancellation. They do read a popup that opens by itself.
- **Names.** A country or "live" in brackets and "- a tribute to …" are cut. Every other remark stays in the name. If a
  name has an unknown remark or a sign such as " / " or ":", the check waits for a review.
- **Placeholders** such as "TBA", "Special Guest", "Überraschungsgast" or "Headliner Samstag" are left out.
- Tickets are left out.

`robots.txt` allows the page and sets no delay. The country stands in the address of the ticket collection: "22767
Hamburg, Germany".

## Known limits

- A new logo without its popup is left out until the popup is there.
- If a logo and its popup have different names, for example after a typing error, the check fails. The published facts
  stay.
- The programs know only two days within one month.
- A placeholder in unusual words would become an act, and the recipe never removes it.
- The programs do not see a cancellation in other words or one that stands only in a picture.

## Near names

Compared with the 2,287 public artist addresses of 30 December 2026: no act nearly matches another artist.

- The Hives, Millencolin, Brutus, Cancer Bats, Hana Lili, Palebloom and Knives have an artist with the same address.
- `knives` is the same band. The page and the catalogue have the same Spotify address.
- Agent Fresco, Escapado, Petrol Girls, Kind Kaputt, Knife Games, Baits, Jule and Luther are new.

There are no questions for the owner.

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check, a repeat, 23 changed copies of the page and a later check with 43 more acts
ran on a disposable database. Both programs also found 25 usual sentences about a cancellation and let 7
harmless ones pass. With 48 more logos each program needed at most 2.5 seconds of CPU with the start of the engine, an
empty program 1.9. The engine allows five. The page was saved with one ordinary request, `robots.txt` with another one.
A second reader compared it with the site on the same day. The live service got only a request for one public artist
page.
