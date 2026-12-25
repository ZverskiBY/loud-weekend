# Ilosaarirock 2027, Finland

16–18 July 2027, Joensuu, 24 acts. Read on 24 December 2026. `robots.txt` forbids only `/wp-admin/`.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://ilosaarirock.fi/` | dates from the header and from the page title | dates from the menu |
| `/info/` | dates from the header | "Ilosaarirock on […] musiikkifestivaali, joka järjestetään 16.–18. heinäkuuta 2027" (takes place on 16–18 July 2027) |
| `/ohjelma/` | dates from the header, names from the headings of the cards | dates from the menu, names from the card labels for screen readers |

- **Dates.** The header, the menu and the title repeat one text, the slogan of the site. The sentence on the info page
  is a separate text. Both have to name the same days.
- **Acts.** The list has no year of its own. It belongs to 2027 because of the header on the same page. If the text of
  that page names another year, a warning holds the check. The English page `/en/lineup/` has the same 24 acts today.
  The recipe does not read it.
- The country stands in its own element behind the name ("Nothing But Thieves" + "UK") and is left out.
- The line-up is partial. The home page names some acts "ja monet muut" (and many others). The recipe only adds acts.
  It never removes one and never marks the bill as final.
- `lineupPage` is `full`, because `/ohjelma/` is the page with all announced acts.
- **Cancellation.** Both programs look on all three pages for Finnish and English words of a cancellation, a
  postponement or a move, for example "perumaan", "ei voida järjestää", "siirtää", "jää väliin", "will not take
  place", and for the year 2028. A hit raises a warning, and the importer waits for a review. The parser searches the
  visible text. The verifier searches word by word, also in the descriptions for search engines and screen readers. If
  only one of them finds something, the check fails and nothing changes. Two ordinary sentences of the info page are
  excepted by their exact words: tickets when single acts cancel, and the way to the festival site.
- A remark in brackets is cut. A remark that names a tribute, a cover band or another performer stays, for example
  "Nightwish (tribuutti)", so that the act does not become the original.
- Announcements without a name are left out, for example "Loput artistit julki helmikuussa 2027" or "Ja monet muut".
  The two programs find them in two ways. If they disagree, the check fails and nothing changes.
- The recipe does not read the town. The passage of the request has it from the header: "JOENSUU • FINLAND".
- Tickets are left out. The recipe does not prove an ordinary ticket.

## Known limits

- If the organizer rewrites the sentence on the info page, the check fails, the published facts stay, and the recipe
  needs a revision.
- No act has a day today. The site wants to publish the days early in 2027. The recipe reads only the names, with or
  without days.
- Only cards of the type `artist` are read. All 24 have it. Another type would be left out without a notice.
- The programs know many words, but not every possible one. They miss a cancellation that stands only in a picture or
  that uses other words, and a tribute whose remark says so in another way.
- Some ordinary sentences also hold the check for a review: one act cancels, a ticket or a wristband cannot be moved
  ("siirtää") to another person, or the programme page names a year other than 2027.
- An act whose name starts with a word like "Lisää" (more) or "Muut" (others) would be left out or fail the check. No
  artist of the live catalogue has such a name.
- The first check publishes the line-up, and that queues a playlist as for every other festival.

## Names in the live catalogue

Compared with the public addresses of 24 December 2026. No act holds the first check.

| Act | Address in the catalogue | Effect |
| --- | --- | --- |
| Zen Café | `zen-caf` (older form) | Its page shows the same name, so this artist is used. |
| Käärijä | `k-rij` (older form) | Its page shows the same name, so this artist is used. |
| thrown | `thrown` | The catalogue writes `Thrown`, and that spelling stays. |

10 more acts have an artist with exactly this address. The other 11 are new: Haloo Helsinki!, Tehosekoitin, Turisti,
Aliisa Syrjä, Ares, Ari Abdul, Asla Jo, Averagekidluke, Ida, Kaija Koo and Mouhous.

## Questions for the owner

None.

## Proof

The complete operation, the first check, a repeat, 23 changed copies of the pages and two later line-ups (one with
three times as many acts) ran on 25 December 2026 on a disposable database. Both programs also ran
alone with 55 sentences that stop or move the festival. Each sentence raised the warning of both. The test catalogue
had the artists above with their addresses. The pages were saved with ordinary requests. No request went to the live
service, except reading public artist pages to compare names.
