# Mighty Sounds 2027, Czechia

25–27 June 2027, Tábor, 56 acts. Read on 30 December 2026 and again on 31 December, unchanged.

**Size, please read first.** The published figure is "about 10,000 visitors" in total over the three days of 2026
([PLAY.CZ](https://www.play.cz/novinky/festival-mighty-sounds-oslavil-narozeniny/)). This is exactly at the limit.
Amplifire, which the owner accepted in #1120, has the same kind of figure. The question about Mighty Sounds in #1124 has
no answer of its own yet, so sending this request answers it.

**Genre.** The site itself labels 28 of the 56 acts as punk, 9 as hardcore and 9 as ska or reggae. The first names of
the bill are Dropkick Murphys, The Interrupters, Dubioza Kolektiv, Feine Sahne Fischfilet, The Adicts and Madball.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.mightysounds.cz/rocnik/2027` | days, year, town and acts from the data for search engines (JSON-LD of the festival) | year and number of bands from the heading, acts from the visible cards |
| `https://www.mightysounds.cz/` | days, year and town from the line below the heading | days, year and town from the data for search engines |
| `/rocnik/2027?page=2` and so on | nothing | the further cards |

- **Dates.** The line on the home page says "25. – 27. 6. 2027 Tábor – Czech Republic". The data of both pages have
  `2027-06-25` and `2027-06-27`. All three places have to agree.
- **Acts.** The data list all 56 names. The visible list has 24 cards on a page, and its heading says "56 kapely". The
  names, their order and the number have to be the same.
- The number of pages comes from the links below the first list. The binding allows nine pages, so up to 216 acts.
- The line-up is partial. The organizer still adds bands, the last three on 16 December 2026. The recipe only adds
  acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`, because this list is the page behind "Všechny kapely" (all bands).
- **Cancellation.** Both programs search the home page, the first page of the list and every name for usual Czech and
  English words ("je zrušen", "se posouvá", "nebude konat") and for the year 2028. The check then waits for a review.
  Another `eventStatus` in the data does the same. The programs search in two different ways. If only one of them
  finds something, the check fails. The published facts stay in all these cases.
- The home page also shows club concerts of the same organizer. The programs leave them out.
- **Additions to a name.** A country ("UK") or the kind of a set ("live", "DJ set") in brackets is cut, and so is "- a
  tribute to …". "Madball (Tribute)" keeps its whole name and does not become Madball. With any other addition the check
  waits for a review: another remark in brackets, "Madball – 30 years", "Madball, Speed" or "Madball + Speed".
- **Placeholders.** A name with a word such as "TBA" is left out, and so is a name that has only words such as "Tajný
  host", "Další kapely" or "And many more to come".
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` allows these pages and sets no delay. All four pages of the recipe answer in Czech and without a redirect,
also to a request that prefers English, as the importer does.

## Known limits

- Both programs read data of the same website. A mistake of the organizer in its own list is not found.
- While the site changes, one page can be older than another. Then a check fails, and a later one passes.
- The page `/rocnik/2027/denni-line-up` (line-up by day) is still empty. The recipe does not read days of the acts.
- The programs know days within one month.
- **Words.** The programs know many usual sentences, but not every one. A cancellation in other words or only in a
  picture is not found. A harmless sentence with such a word, or with 2028, holds the check.
- **Names.** A placeholder in other words would be added, and the recipe never removes it. "Speed & Madball" in one
  entry would become one act. A band is left out if its whole name consists of the usual words, for example "Host" or
  "More".

## Names

Compared with the 2,286 public artist addresses of the live catalogue. No act nearly matches another artist, so none
holds the first check.

- 24 acts have the same address in the catalogue and keep their spelling there, for example `dead-to-me`.
- **Karen Dió** has the older address `karen-di`. The name there is the same, so this artist is used.
- **Defiance** is new. The catalogue has `defiance-hc` (Defiance HC). The importer sees no near match and adds a second
  artist. If both are one band, add the alias `Defiance` before the first check.
- The other acts are new and are stored as the site writes them, for example `P/\st` (`p-st`), `Elektrïck Mann`,
  `RUWORR!ED`, `SALÒ` and `VOLE`.

## Questions for the owner

Only the size, see above.

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival.

The passage of the request is the description of the German home page `https://www.mightysounds.cz/de/`. The site
calls this address canonical and forwards it to `/de`. The passage is in the source text (`<meta
name="description">`), not in the visible text. The visible line says "Czech Republic", which the country check does
not accept.

## Proof

The complete operation, the first check, a repeat, 21 changed copies of the pages and a later check with three times as
many acts ran on 31 December 2026 on a disposable database. Both programs also ran with 24 usual sentences about a
cancellation and with 9 harmless ones. With 182 bands on nine pages each program needed about two seconds, start of
the engine included, of the allowed five. The pages were saved with ordinary requests, seven in all. A second reviewer
read the pages once more and changed the programs and the tests. The live service got only requests for two public
artist pages.
