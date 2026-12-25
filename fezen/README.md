# FEZEN Festival 2027, Hungary

17–19 June 2027, Székesfehérvár, 29 acts. Read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://fezen.hu/` | days, year and town from the text at the top | the same facts from the data for search engines (JSON-LD of the festival) |
| `/lineup` | year from the heading, names on the cards of "A teljes névsor" (the full list) | days, town and names from the JSON-LD of this page |
| `/program` | days at the bottom of the page | weekday and date of each festival day, name of each act |

- **Dates.** The top of the home page says "2027. június 17-19.". The bottom of all three pages repeats it. The data
  have `2027-06-17` and `2027-06-19`. The programme has "Csütörtök Június 17.", "Péntek Június 18." and "Szombat
  Június 19.", and these weekdays fit the year 2027.
- **Acts.** A name counts only if the cards, the data and the programme have it.
- The line-up is partial. `/lineup` says that new names come every week. The recipe only adds acts. It never removes
  one and never marks the bill as final.
- `lineupPage` is `full`, because `/lineup` calls itself the full list. The programme has the same 29 names.
- The usual Hungarian and English words for a cancellation, a postponement or a move raise a warning if they stand on
  one of the three pages, for example "elmarad", "el kell halasztanunk", "nem rendezzük meg" or "új dátum". The year
  2028 does so too. The importer then waits for a review. A
  program cannot know every sentence. Another `eventStatus` in the data stops the check.
- Placeholders such as "Meglepetés", "Sztárvendég" or "Újabb nevek hamarosan" are left out, also without a day.
- A country or a remark in brackets is cut. A name like "Band (Queen tribute)" stays whole.
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` allows all pages except `/admin` and has no crawl delay. Nine pages were read, each once.

## Name, town and country

- The catalogue name is `FEZEN Festival`, as the English pages write it. The Hungarian name `FEZEN Fesztivál` is an
  alias.
- The passage consists of three quotes from the English privacy policy: the page title, the address of the organizer
  ("8000 Székesfehérvár, Hungary") and the line at the bottom with the place and the days of 2027. No other page that
  was read has the country in its basic form. The Hungarian terms have only "Magyarországon". The privacy policy has
  the Hungarian name of the festival only in its data.
- The site names the municipality Székesfehérvár for the place "First Field". The directions say that it lies on the
  eastern edge of the town.
- The live catalogue has no country page for Hungary, so the request sets `firstOfCountry`.

## Known limits

- An act without a day, or an act that only one of the pages has, stops the check. The published facts stay.
- The programs know days within one month.
- The home page shows some questions and answers. A new one such as "What if the festival is cancelled?" would hold
  the checks for a review.
- A real act with a name such as "Secret Band" or "Vendég" would count as a placeholder.
- A search engine still shows 17–20 June 2027 for `fesztival.fezen.hu`. That address no longer exists, and `fezen.hu`
  does not link to it. All nine pages that were read have 17–19 June.

## Names in the live catalogue

Compared with the public addresses of 24 December 2026. No act nearly matches another artist in the sense of the first
check, so none holds it.

| Act | Address in the catalogue | Effect |
| --- | --- | --- |
| Erik Grönwall | `erik-gr-nwall` | An older form of the address. The name is equal, so this artist is used. |
| Lord | `the-lord`, `lordi` | Other artists. The Hungarian band gets the new address `lord`. |

- Edguy, Guilt Trip, Kansas, Madball and Therion have the same address in the catalogue. The other 23 acts are new.
- `Fish!` gets the address `fish`. A later act "Fish" would then wait for a review.
- `RATM by Subscribe` keeps its full name. It becomes neither Rage Against the Machine nor Subscribe.

## Question for the owner

None.

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival. Many new acts have
short names (Bruno, Desh, Filo, Lord, Road, Vini), so look at their matches in the playlist.

## Proof

The complete operation, the first check, a repeat, 21 changed copies of the pages and a later check with three times
as many acts ran on 25 December 2026 on a disposable database. The pages were saved with ordinary
requests. A reviewer read them again on 25 December 2026 with an English `accept-language`: the site gives the same
Hungarian answer. No request went to the live service except for reading four public artist pages.
