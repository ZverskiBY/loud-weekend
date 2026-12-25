# Amphi Festival 2027, Germany

24–25 July 2027, Köln (Tanzbrunnen), 37 acts. Pages read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://amphi-festival.de/` | year and city from the page title | days and city from the structured data |
| `/programm/line-up/` | days from the headings above the cards, acts from the cards | the same structured data, acts from the rows of the timetable |

- **Dates.** The headings are "Samstag 24.07.2027" and "Sonntag 25.07.2027". The structured data of both pages has
  "XXI. Amphi-Festival - Tanzbrunnen Köln vom 24. bis 25. Juli 2027".
- The home page also shows "24.-25.7.2027" above the current news. The next news may not have this line, so the parser
  does not need it. If it is there, it has to agree.
- **Acts.** The mark `*` means a first show at this festival, and the recipe cuts it.
- **Placeholders.** "T.B.A.", "Secret Headliner" or "+ many more" is no act. The parser knows such phrases, the verifier
  knows the words in them.
- **Remarks.** "(UK)", "[Live]" and "(Norwegen)" are cut. A name with "tribute", "cover" or a similar word in the
  brackets stays complete, for example "Queen (US Tribute)", so it never becomes the original artist.
- The recipe sorts all acts by name. The site does the same within each day, and set times cannot change this order.
- The line-up is partial. The recipe only adds acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`. The page has the 10 acts of the second wave on the home page and 27 others.
- **Notices.** The programs search each whole page, with bars above the menu, for German and English words of a
  cancellation, a break or a move, and for a year from 2028 on. A hit raises a warning, and the importer waits for a
  review. The verifier also searches the structured data, the sharing text and the descriptions of the pictures. A
  hit only there stops the check.
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` allows every page and sets no delay.

## Known limits

- A longer remark that the programs do not know, or a label such as "Special Guest: Name", stops the check. Then a
  person has to look, and the published facts stay.
- A notice in a picture without a description, or on a page that the recipe does not read, is not seen.
- The check fails if an act has no day, plays on another day or stands only in the cards or only in the timetable. The
  published facts stay.
- The sharing text of the home page still has the dates of 2026 ("25. & 26.07.2026"). The recipe ignores these dates.
- The page also shows on which day an act plays. The recipe checks these days but does not publish them.

## Near names

None. The addresses of three acts are already in the live catalogue, and their public pages have the same names:
Aesthetic Perfection, Combichrist and VNV Nation. No other address is nearly equal to one of the 1,243 artists.

## Before you send it

- The passage has two quotes from the English page "About Amphi". The first one is the site name in the structured
  data of that page, because its visible text says "Cologne".
- The first check publishes the line-up, and that queues a playlist as for every other festival.

There are no questions for the owner.

## Proof

The complete operation, the first check, a repeat, 36 changed copies of the pages and a later page with 192 acts ran
on 25 December 2026 on a disposable database. Each program needed less than 2 of the allowed 5
seconds. The pages were saved with ordinary requests. The live service got no request to onboard the festival.
