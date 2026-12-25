# Deichbrand Festival 2027, Germany

15–18 July 2027, Wurster Nordseeküste, 55 acts. Pages read on 24 December 2026, `/jobs/` on 25 December.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://deichbrand.de/` | edition from the page title, days and place from the header line | edition from the sharing data |
| `/news/detail/erste-bandwelle-2027/` | the same header line | "vom 15. bis 18. Juli 2027" and "Wie immer wächst unser Line-Up bis zum Festival auf rund 100 Acts an" |
| `/line-up/` | the same header line, acts from the search data of the cards | year from the heading "LINE-UP 2027", acts from the descriptions of the pictures |

- **Dates.** The header line is "15. – 18.07.2027 Cuxhaven/Nordholz". All three pages and the news text have to state
  the same days.
- **Acts.** Only cards of the kind "Konzert" count. Today every card has it.
- Each card has the first day of the festival, also for acts of other days. So the recipe publishes no days. It only
  checks that a stated day is within the festival. An act without a day is read, because the heading above the cards
  has to state the year as well.
- **Placeholders.** "T.B.A.", "Secret Headliner" or "+ many more" is no act. The parser knows such phrases, the verifier
  knows the words in them.
- **Remarks.** "(UK)", "[Live]" and "(Norwegen)" are cut. A name with "tribute", "cover" or a similar word in the
  brackets stays complete, for example "Queen (US Tribute)", so it never becomes the original artist.
- The line-up is partial. The recipe only adds acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`. The home page has the same 55 names.
- **Notices.** The programs search each whole page, with bars above the menu, for German and English words of a
  cancellation, a break or a move, and for a year from 2028 on. A hit raises a warning, and the importer waits for a
  review. The verifier also searches the sharing text and the descriptions of the pictures. A hit only there stops
  the check.
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` allows these pages and sets no delay.

## Known limits

- A longer remark that the programs do not know, or a label such as "Special Guest: Name", stops the check. Then a
  person has to look, and the published facts stay.
- A notice in a picture without a description, or on a page that the recipe does not read, is not seen.
- The news item of October 2026 is a fixed page of the recipe. If the organizer removes it, the check fails, the
  published facts stay, and the recipe needs a revision.
- The recipe does not read the city. The page with the address still has the arrival day of 2026.
- The site writes most names in capitals. A new artist is stored as written, for example `ALLIGATOAH`. An artist of
  the catalogue keeps its spelling.

## Near names

None. The addresses of seven acts are already in the live catalogue, and their public pages have the same names:
Bullet For My Valentine, Donots, Sondaschule, H-Blockx, Esther Graf, Team Scheisse and Lost In Hollywood. No other
address is nearly equal to one of the 1,243 artists.

## Questions for the owner

1. **FINCH and FINCH ASOZIAL.** Are they one artist or two? [The page of the second
   act](https://deichbrand.de/line-up/artist/finch-asozial/) says that he is the same person. He dropped the word
   "Asozial" from his name and plays an extra show under the old name besides his headliner show. The line-up has a
   card for each show, and neither name is in the catalogue. The request adds two artists, as the site lists them.
   An alias is no way around it: with "FINCH ASOZIAL" as an alias of FINCH the first check waited for a review and the
   festival stayed hidden.
2. **City.** The official address is "Otto-Lilienthal-Straße 1, 27639 Wurster Nordseeküste", so the request has this
   municipality. The header of every page says "Cuxhaven/Nordholz". Should the catalogue show the municipality?

## Before you send it

- The passage has quotes from two pages. The days and the address stand on the English travel page (`evidenceUrl`).
  The last two quotes, with the country, stand on <https://deichbrand.de/jobs/> in one sentence about the festival.
  The `reason` of the request names that page.
- Decide question 1 before the first check, because that check creates the artists.
- The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check, a repeat, 38 changed copies of the pages and a later page with 182 acts ran
on 25 December 2026 on a disposable database. Each program needed less than 2 of the allowed 5
seconds. The pages were saved with ordinary requests. The live service got no request to onboard the festival.
