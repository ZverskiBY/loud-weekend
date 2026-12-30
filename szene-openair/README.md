# Szene Openair 2027, Austria

5–7 August 2027, Lustenau, 24 acts. Pages read on 30 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.szeneopenair.at/` | days, year and town from the description, year from the page title | days, year and town from the title that the page stores for sharing |
| `https://www.szeneopenair.at/ueber-uns/` | the same facts from its first sentence | the same sentence in the text without markup |
| `https://www.szeneopenair.at/kuenstler/` | names from the headings of the cards | names from the source text, checked against the address and the picture of each card, year from the page title and the pictures |

- **Dates.** The description says "vom 05.-07. August 2027 am Alten Rhein Lustenau", the stored title "05.-07. August
  2027", and `/ueber-uns/` "Das Szene Openair in Lustenau findet 2027 vom 05. bis 07. August statt". All three have to
  agree.
- **Edition of the acts.** Only the pictures tell it: all 24 have names such as `Szene-Openair-2027_LEAP-…`. Without
  one picture of 2027 the check stops. A picture of another year can mean an old card, so the check waits for a review.
- **Names.** Each name has to fit the address or the picture of its card, for example `/finch-7/` for FINCH.
- "30 JAHRE THE MONROES feat. THE PIN-UP HORNS" is stored as `THE MONROES feat. THE PIN-UP HORNS`. The recipe cuts "30
  JAHRE", because it only names the anniversary.
- The line-up is partial. The description of the home page says "und viele mehr". The recipe only adds acts. It never
  removes one and never marks the bill as final.
- `lineupPage` is left out. The poster on the home page has one more act, MARIYBU, that `/kuenstler/` does not list. The
  recipe does not read the picture. It adds the act as soon as the page has it.
- **Cancellation.** Both programs search all three pages for usual German and English words about a cancellation, a
  postponement, a move or a pause, and for the years 2028 and 2029. The check then waits for a review, and the
  published facts stay.
- **Remarks in brackets.** A country code ("UK") or the kind of a set ("live", "DJ Set") is cut, and so is " - A Tribute
  to …" behind a name. "Queen (Tribute)" keeps its full name and does not become Queen. Every other remark waits for a
  review.
- **Placeholders.** A name with a word such as "TBA" or "Überraschungsgast" is left out, and so is a name that has only
  words such as "Special Guest".
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` allows the three pages and sets no delay.

## Why it fits

- **Size.** 6,000 to 7,000 visitors on each of the three days, so 18,000 to 21,000 daily visits
  ([profile at the festival association YOUROPE](https://yourope.org/member/szene-open-air/), without a year). The
  police counted 20,000 visitors in 2023
  ([VOL.AT](https://www.vol.at/szene-openair-2023-dieses-fazit-zieht-die-polizei/8224498)). No figure for 2026 was found.
- **Rock share.** 6 of 24 acts by our own count, a quarter: Heaven Shall Burn, In Extremo, Killerpilze, LEAP, Leoniden
  and Kaffkiez.

## Known limits

- A new wording of the description, the stored title or the sentence stops the check. The published facts stay.
- A card whose address and picture both have another name than its heading stops the check.
- The programs know only days within one month.
- **Words.** The programs know many usual sentences, but not every one. They do not see a cancellation in other words or
  one that stands only in a picture. A harmless sentence with such a word or year also holds the check.
- **Names.** A placeholder in other words would be added, and the recipe never removes it.

## Names

Compared with the 2,286 public artist addresses of the catalogue:

- No act nearly matches another artist in a way that holds the first check.
- 13 acts are in the catalogue already and keep their spelling there: Blumengarten, CHAPO102, FINCH, Hana Lili, Heaven
  Shall Burn, Hecht, KAFFKIEZ, Killerpilze, Leap, Leoniden, Mark Forster, PA69 and Troglauer.
- FINCH goes to `finch`. The catalogue also has `finch-asozial`, his earlier name.
- 11 acts are new. The site writes names in capitals, and a new artist is stored as written, for example `IN EXTREMO`.
  Karl and Ebow are short names that other artists may use too.

## Question for the owner

**Headliner.** The rule for mixed festivals asks for at least one rock headliner. The poster prints Mark Forster, Hecht
and FINCH as the names of the three days. Hecht is a pop rock band. Heaven Shall Burn and In Extremo stand in the lines
below. Is that enough? You named this festival as fitting on 27 December 2026 in #1120, so the request is complete.

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check, a repeat, 22 changed copies of the pages and a later check with 126 cards ran
on 31 December 2026 on a disposable database. The bigger bill has six placeholders, which are left out, and three
tributes, which stay acts of their own. Both programs also ran with 33 usual sentences about a cancellation and ten
harmless ones. With 126 cards the parser needed about 1 of the allowed 5 seconds, the verifier less. The pages were
saved with ordinary requests.
