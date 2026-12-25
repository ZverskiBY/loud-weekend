# Metalfest Open Air 2027, Czechia

11–13 June 2027, Plzeň, 18 acts. Read on 24 December 2026.

**Do not send this request yet. Today the answer is `evidenceCountry`, and nothing is stored.** The check accepts
"Česko", "Czechia", "Tschechien" or "Чехия". The ten pages that were read have only "ČR" and declined forms such as "v
České republice", and so do four more pages that a reviewer read on 25 December 2026. Everything else in the request
is ready and tested.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.metalfest.cz/cs/` | days, year and town from the banner | the same line without tags, and the acts shown below it |
| `/cs/koncerty/2027-metalfest-open-air` | days and year from the heading | days, year and town from the page title, first day from the event data, at least three acts of the bill in the announcement |
| `/cs/kapely` | names in the titles of the logos | names in the descriptions of the logos, compared with the address of each act |

- **Dates.** The banner, the heading and the page title say "11.-13.06.2027". The text of the ticket page says "od
  pátku 11. června do neděle 13. června 2027" (from Friday 11 to Sunday 13 June). If that sentence stands on the page,
  it may not name other days.
- **Year of the line-up.** `/cs/kapely` has no year of its own. "#MOA2027" there is the footer of the whole site and
  says nothing about the list. Both programs still ask for it, but the proof is the announcement: the title of the
  ticket page binds it to 2027, and it names acts of the list. One name is not enough, because it also mentions
  AVANTASIA of 2026.
- **Acts of 2026.** `/cs/kapely` keeps these 22 acts in its source text, inside a comment. Both programs leave
  comments out. If the old logos become visible, the check stops, because they have another form.
- The line-up is partial. The ticket page says that more acts will follow. The recipe only adds acts. It never removes
  one and never marks the bill as final.
- `lineupPage` is `full`, because `/cs/kapely` is the page behind "Všechny potvrzené kapely" (all confirmed bands).
  The announcement on the ticket page has the same 18 acts.
- The usual Czech and English words for a cancellation, a postponement or a move raise a warning if they stand on one
  of the three pages, for example "je zrušen", "se ruší", "se přesouvá" or "v novém termínu". The year 2028 does so
  too. The importer then waits for a review. A program cannot
  know every sentence.
- Placeholders such as "Tajný host", "Headliner TBA" or "Kapela bude oznámena" are left out, also without a page of
  their own.
- A country or a remark in brackets is cut. A name like "Band (Queen revival)" stays whole.
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` allows these pages and has no crawl delay. Ten pages were read, each once.

## Known limits

- If the organizer adds acts of another year to the list in its present form, the recipe takes them for new acts of
  2027. Nothing on the page would show the difference. A complete old bill is refused.
- If the announcement leaves the ticket page, the check stops. The published facts stay.
- A real act with a name such as "Secret Band" or "Headliner" would count as a placeholder. HOST and MORE do not.
- **Helloween** is not in the line-up. The band plays its own concert with its own ticket on 10 June 2027, the evening
  before the festival, and `/cs/kapely` does not list it. If the organizer adds it there, the recipe adds it too.
- The bands page has no days for the acts.
- The bottom of each page still shows the days of 2026 for the festival. The programs do not read that line.
- The home page shows the start of the latest news, also about other bands and festivals. If one of them is cancelled
  or moved, that word holds the checks for a review.
- An address that does not fit the name of the act stops the check. The published facts stay.
- The programs know days within one month.

## Names in the live catalogue

Compared with the public addresses of 24 December 2026. No act nearly matches another artist, so none holds the first
check.

- 12 acts have the same address in the catalogue and keep their spelling there, for example Edguy and U.D.O.
- New are DIE APOKALYPTISCHEN REITER, HEIDEVOLK, FABIO LIONE´S DAWN OF VICTORY, VARG, LEAGUE OF DISTORTION and CURSE
  OF CAIN. The site writes names in capitals, and a new artist is stored as written.
- The ticket page misspells one name as "DIE POKALYPTISCHEN REITER". The recipe takes no names from there.

## Question for the owner

May the country check also accept "ČR" or "České republice"? The passage of this request is a sentence of the official
news: "V ČR se tato velkolepá oslava uskuteční v červnu 2027 na 16. ročníku mezinárodního metalového festivalu
METALFEST OPEN AIR!" Without such a change the request has to wait until a page of the site writes "Česko" or
"Czechia".

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check, a repeat, 25 changed copies of the pages and a later check with three times
as many acts ran on 25 December 2026 on a disposable database. For this the test adds "(Česko)" to
the passage. With the passage of the site it proves the answer `evidenceCountry`. The pages were saved with ordinary
requests. A reviewer read them again on 25 December 2026 with an English `accept-language`: the site answers in Czech
with the same facts. No request went to the live service except for reading four public artist pages.
