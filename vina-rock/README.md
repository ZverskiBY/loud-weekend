# Viña Rock 2027, Spain

29 April to 1 May 2027, Villarrobledo, 55 acts. Read on 24 December 2026.

**Decide question 1 before you send this request.** Until then the first check waits for a review, and the festival stays
hidden.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.vina-rock.com/` | days in the date line of the header, days and town in the page title | days, year and town in the site description of the search data |
| `/cartel/` | the same date line, the names in the text blocks with "·" below a heading of the bill | the same description, the year in the text, the names as plain text between "·" |

- The date line is "29, 30 ABRIL Y 1 MAYO 2027 · VILLARROBLEDO, ALBACETE". The search data says "29, 30 de abril y
  1 de mayo de 2027 en Villarrobledo". Both pages and both programs have to agree.
- A list counts only below a heading such as "PRIMER AVANCE", "CARTEL COMPLETO", "CARTEL 2027" or a day. A list below
  any other heading stops the check. So does another year next to "Viña Rock", "cartel", "avance" or "edición" on
  `/cartel/`. This keeps an old bill out that has its own heading or year.
- Remarks in brackets and "tributo a …" are cut: "TIERRA SANTA (30 AÑOS)" is `TIERRA SANTA`. A name such as "QUEEN
  (TRIBUTO)" stops the check.
- These entries are left out: the date line of the site, days ("JUEVES 29"), "ESCENARIO …", "CARPA …", the welcome
  party, and placeholders such as "Y MUCHXS MÁS", "+40 ARTISTAS", "ARTISTA SORPRESA" and "POR CONFIRMAR".
- The parser knows the forms of these entries. The verifier refuses an entry that has only words of days, places,
  music styles and announcements. If they disagree, or if an entry has a doubtful word or sign (`ABONO`, `AÑOS`, `€`,
  " - "), the check stops and the published facts stay.
- The programs also read more lines, a second block ("SEGUNDO AVANCE") and three times as many acts.
- The line-up is partial. The recipe only adds acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`, because `/cartel/` is the page on which the organizer lists the acts.
- The usual Spanish words for a cancellation, a postponement or a move raise a warning, and the importer waits for a
  review. The next year (2028) or "a octubre" stops the check.
- Tickets are left out.

## Known limits

- The page description of `/cartel/` for search engines still names 2026 with other days. Visitors do not see it, and the
  recipe does not read it.
- A line-up below another kind of heading, for example one per music style, stops the checks. The published facts stay,
  and the recipe needs a revision. The same happens if a real act has a doubtful word in its name.
- A cancellation in very unusual words or only in a picture is not noticed.
- A stage or a side event without a known word, for example only the name of a sponsor between the acts, would be read as
  an act. The page has none today.
- Names without "·" on their line are read only inside a block that has "·".
- `BLAKE` ends one line and `SELECTA` starts the next one. The page shows two acts, so the recipe reads two.
- The site also mentions a welcome party. It has no date on the pages that were read, so it is left out.
- The list is complete only as text on `/cartel/`. So both programs read the names there, in two different ways.

## Near names

The 55 names were compared with the live catalogue on 24 December 2026.

| Page | Catalogue | Result |
| --- | --- | --- |
| `SÔBER` | `SOBER` (`artists/sober`, Rock Imperium Festival 2027) | near match, holds the whole first check |
| `TIERRA SANTA` | `Tierra Santa` | the same name |

The other 53 acts are new. `RAZZ`, `BLAKE`, `KAZE`, `JIME`, `DESASTRE` and `SELECTA` are short names that other acts may
have too. Check their music profiles after the first check.

## Questions for the owner

1. **SÔBER.** Is it the stored act `SOBER`? If so, add the alias `Sôber` to it before you send the request. In the
   test the first check then published everything. Without the alias it was held, also the dates. After the alias was
   added, the next check published.
2. **Capital letters and playlist.** The site writes all names in capitals, and a new artist is stored as written. The
   first check creates 53 artists and queues a playlist. Is this fine?

## Evidence

The passage joins four quotes from `/info/villarrobledo/` with […]. The page names Spain only in passing, for example in
the address of a restaurant ("02600 Villarrobledo España"). The home page and `/cartel/` do not name the country.

## Proof

The complete operation, the first check, a repeat, 23 changed copies of the pages and a later check with 173 acts ran on
a disposable database on 25 December 2026. The word rules also ran with a longer list of wordings.
`robots.txt` allows these pages. They were saved with one ordinary request each. The live service only got requests for
public pages.
