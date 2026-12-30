# Ruhrpott Rodeo 2027, Germany

2–4 July 2027, Hünxe, 27 acts. Pages read on 30 December 2026.

**This request cannot be sent yet.** No page of the official site that was read names the country. The operation
answers `evidenceCountry` and stores nothing. See question 1.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.ruhrpott-rodeo.de/` | words about a cancellation, other days of 2027, the link to the shop | words about a cancellation |
| `/index.php/283-neun-neue-bands-fuers-rodeo` (news of 18 November 2026) | days, town, year, nine acts | days, town and nine acts, the year from the publishing date |
| `https://ruhrpott-rodeo.punk.de/` (shop) | days from the event and its tickets, the list of the bands | first day from the address of the event, last day from the tickets, the list of the bands |

- **Dates.** The news says "Vom 2. bis 4. Juli feiern wir mit euch 20 Jahre Ruhrpott Rodeo in Hünxe." The shop has
  `2027-07-02` and `2027-07-04`. Both have to agree, also about the town.
- **Shop.** It belongs to the organizer: the menu of the official site links to it as "TICKETS und MERCH", and its
  title is "Ruhrpott Rodeo". The check stops if the official site links to another shop.
- **Acts.** The shop lists 26 bands ("Bisher bestätigte Bands: … u.v.m."), in a German and an English text. An act
  counts as soon as both texts have it. The news names nine, and only there stands Codefendants.
- The show "Ruhrpott Rodeo on the Road" on 23 July in Augsburg has other acts. The recipe leaves it out.
- The line-up is partial. The recipe only adds acts. It never removes one and never marks the bill as final.
- `lineupPage` is `excerpt`. The news of October and November announce 19 and 9 acts, together 28, but the texts name
  only 27. The first 19 stand on a picture, and `robots.txt` forbids `/images/`.
- **Cancellation.** Both programs search all three pages for usual German and English words about a cancellation, a
  postponement, a move or a pause, and for the year 2028. The names of the tickets count too. The check then waits for a
  review. If an article of the home page has other days for "Rodeo 2027", the check fails.
- **Names.** "Freitag:" before a name, a country or "live" in brackets and "- a tribute to …" are cut. Every other
  remark stays in the name. The list ends at "u.v.m." or "und viele mehr".
- **Placeholders** such as "TBA", "Special Guest", "Überraschungsgast" or "Headliner Samstag" are left out.
- **Unclear names.** The check waits for a review if a name has an unknown remark in brackets, a stage ("Hauptbühne:
  …"), another separator than the comma (" / ", "•", ";") or a sentence behind it.
- Tickets are left out.

`robots.txt` of both sites allows these pages and sets no delay. The page "BANDS / LINE UP" still shows a picture of
2026.

## Known limits

- If the shop takes the festival off its start page or changes its name, for example when it is sold out, the checks
  fail. The published facts stay, and the recipe needs a revision.
- If the organizer adds new bands only to the German or only to the English text of the shop, they wait.
- A placeholder in unusual words would become an act, and the recipe never removes it.
- News about one band that cancels its show also holds the check, as long as it is on the home page.
- The programs do not see a cancellation in other words or one that stands only in a picture.

## Near names

Compared with the 2,287 public artist addresses of 30 December 2026:

| Act | Address in the catalogue | Effect |
| --- | --- | --- |
| Oxo 86 | `oxo86` ("OXO86") | **Holds the whole first check**, and the festival stays hidden. Add the alias first. |
| 3 Meter Feldweg | `drei-meter-feldweg` | The importer sees no near match and adds a second artist. |
| Dave House and the Mermaid | `dave-hause` | The importer sees no near match and adds a new artist. See question 2. |

15 more acts have an artist with the same address. The other 9 are new.

## Questions for the owner

1. **Country.** The news and the home page name only Hünxe. The privacy page has "Frankfurt, Deutschland", but this is
   the place of a server. The shop has `"city":"Hünxe","country":"DE"` in its event data. The operation knows only
   `"addressCountry":"DE"`, and `evidenceUrl` has to be on the official host. May the passage quote the shop, and shall
   the operation accept this form?
2. **Dave House.** The shop writes "Dave House and the Mermaid". The catalogue has Dave Hause and says on his page that
   he plays with his band The Mermaid. Shall this spelling become an alias of `dave-hause`? Otherwise the first check
   adds a misspelt artist.

## Before you send it

After an answer to question 1, change `excerpt` and add the aliases on the host:

```sh
npm run artists:add-alias -- --slug=oxo86 --alias="Oxo 86" --actor=operator --evidence=https://ruhrpott-rodeo.punk.de/
npm run artists:add-alias -- --slug=drei-meter-feldweg --alias="3 Meter Feldweg" --actor=operator --evidence=https://ruhrpott-rodeo.punk.de/
```

The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The test proves the refusal `evidenceCountry` with the passage of this request. With the added word "Germany", which is
not on the site, the complete operation, the first check, a repeat, 26 changed copies of the pages and a later check
with 65 more acts passed on a disposable database. A second run without the alias of OXO86 showed the hold. Both
programs also found 25 usual sentences about a cancellation and let 7 harmless ones pass. The pages were saved with
ordinary requests, ten in all and two for `robots.txt`. A second reader compared the three pages of the recipe with the
site on the same day. The live service got only requests for four public artist pages.
