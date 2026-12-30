# OpenAir St.Gallen 2027, Switzerland

1–4 July 2027, St. Gallen (Sittertobel), 41 acts. Pages read on 30 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.openairsg.ch/` | days and year from the page title and the description, town from the description | days, year, town, country and state from the data for search engines (JSON-LD of the festival) |
| `https://www.openairsg.ch/line-up/` | the same days from the description, "Artists 2027" from the heading, name and day from each card | the same data again, names from the cards that the list of all acts in the data has under the same address |

- **Dates.** The title says "OpenAir St.Gallen - 1. bis 4. Juli 2027", the description says "Das Traditionsfestival in
  St.Gallen findet vom 1. bis 4. Juli 2027 zum 49. Mal statt". The data of both pages have `2027-07-01` and
  `2027-07-04`. All of them have to agree.
- **Acts.** The cards and the list in the data have to name the same acts. Only capital letters, accents and signs may
  differ: the list writes "CRO", the card "Cro". The name of the card counts.
- **Days.** 39 of the 41 cards have a day, and it has to lie within the festival. Tibelya (Plaza) and Nikol M. (Campo
  Stage) have none yet. The request does not store the days of the acts. After the first publication `storeLineupDays`
  could read them from the same page.
- The site writes "St.Gallen". The recipe stores the town with the usual space, `St. Gallen`, and the festival under its
  own name, `OpenAir St.Gallen`.
- The line-up is partial. The site never calls it complete. The recipe only adds acts. It never removes one and never
  marks the bill as final.
- `lineupPage` is `full`: `/line-up/` is the page behind "See all artists".
- **Cancellation.** Both programs search both pages for usual German and English words about a cancellation, a
  postponement, a move or a pause, and for the years 2028 and 2029. The check then waits for a review, and the
  published facts stay. Another `eventStatus` in the data stops the check.
- **Remarks in brackets.** A country code ("UK") or the kind of a set ("live", "DJ Set") is cut, and so is " - A Tribute
  to …" behind a name. "Queen (Tribute)" keeps its full name and does not become Queen. Every other remark waits for a
  review.
- **Placeholders.** A name with a word such as "TBA" or "Überraschungsgast" is left out, and so is a name that has only
  words such as "Special Guest".
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` allows both pages and sets no delay.

## Why it fits

- **Size.** About 105,000 day admissions sold in 2026, over four days
  ([SRF](https://www.srf.ch/radio-srf-3/festivalsommer/liveticker-zum-nachlesen-das-oasg-2026-ist-geschichte-und-eins-fuer-die-geschichtsbuecher)).
- **Rock share.** About 10 of 41 acts by our own count, just under a quarter: The Neighbourhood, Turnstile, Tom Morello,
  Bleachers, Deine Cousine, LEAP, Cowboy Hunters, TBS, She's green and The Prodigy. The Neighbourhood, Turnstile and
  The Prodigy are among the six names on the home page.

## Known limits

- A new wording of the title or the description stops the check. The published facts stay.
- If the organizer adds an act only to the cards or only to the data, the check fails until both agree.
- An act on a day outside the festival stops the check. So do new days in two months, for example 30 June to 3 July.
- **Words.** The programs know many usual sentences, but not every one. They do not see a cancellation in other words or
  one that stands only in a picture. A harmless sentence with such a word or year also holds the check.
- **Names.** A placeholder in other words would be added, and the recipe never removes it.

## Names

Compared with the 2,286 public artist addresses of the catalogue:

- No act nearly matches another artist in a way that holds the first check.
- 15 acts are in the catalogue already and keep their spelling there: The Neighbourhood, Cro, Bunt., The Prodigy,
  Turnstile, Kontra K, Ikkimel, Tom Morello, Sofia Isella, Bleachers, PA69, Deine Cousine, TBS, LEAP and Cowboy Hunters.
- 26 acts are new. Aaron, Elin, Oswald and Subaqua are short names that other artists may use too.

## Question for the owner

It does not block the request.

**TBS.** The catalogue has `tbs` and `the-butcher-sisters`. This site shows the act as "TBS" and links it to
`/artists/the-butcher-sisters/`. So here TBS is The Butcher Sisters. Are the two records one band? The new line-up goes
to `tbs`.

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check, a repeat, 21 changed copies of the pages and a later check with 143 cards ran
on 31 December 2026 on a disposable database. The bigger bill has six placeholders, which are left out, and three
tributes, which stay acts of their own. Both programs also ran with 33 usual sentences about a cancellation and ten
harmless ones. With 143 cards the parser needed about 2 of the allowed 5 seconds, the verifier less. A test with 441
cards was too much for the parser. The pages were saved with ordinary requests.
