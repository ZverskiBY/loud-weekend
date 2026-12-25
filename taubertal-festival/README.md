# Taubertal-Festival 2027, Germany

5–8 August 2027, Rothenburg ob der Tauber, 32 acts. Read on 24 December 2026.

**The operation refuses this request today with `evidenceCountry`, and nothing is stored.** The official pages that
were read never write "Deutschland" or "Germany". The event data of the home page has only the code:
`"addressRegion":"Bayern","addressCountry":"DE"`. The passage in `festival.json` quotes that and nothing else. See
question 1. Everything behind this check is ready and tested.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://taubertal-festival.de/` | days and town from the line "Rothenburg ob der Tauber / 5. bis 8. August 2027", year from the page title | days, town and state of the event from the data for search engines (`MusicEvent`) |
| `https://taubertal-festival.de/bands/` | names from the headings of the cards, year from the title and the links | names from the descriptions of the pictures ("Bandfoto Die Ärzte"), year from the sharing data |

- The day on a card ("Samstag, 7. August", also with the year) has to lie within the festival. The parser reads the
  heading with the day and stops if it has another form. The verifier looks for such a day in the whole card. A card
  without a heading for the day is read too.
- The event has to be `EventScheduled`. Any other state stops the check.
- The line-up is partial. Both pages say that more acts follow. The recipe only adds acts. It never removes one and
  never marks the bill as final.
- `lineupPage` is `full`: `/bands/` describes itself as the overview of all confirmed acts and has the same 32 acts as
  the home page.
- Left out: stages, days, remarks in brackets, " – Tribute to …" behind a name, and placeholders such as "TBA", "???",
  "Surprise Act" or "Weitere Acts folgen". A name like "Bosse (Tribute)" stops the check, because it could turn a tribute
  band into the original artist.
- Both programs search the whole text of both pages for a cancellation, a postponement or a move, in German and English.
  The words may stand apart, as in "fällt 2027 leider aus", "findet nicht mehr statt" or "kein Festival". The year 2028
  counts too. If both programs find something, the importer waits for a review.
- The programs find placeholders and such notices in two different ways. If only one of them finds something, the check
  stops, and nothing is published.
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` forbids only `/wp-admin/` and has no crawl delay.

## Known limits

- A card without a picture, or with a description that does not start with "Bandfoto", stops the checks until the
  organizer adds it. The published facts stay.
- An act on a day outside 5–8 August, for example a warm-up, or an act on two days needs a new revision.
- The programs know the usual words of a cancellation. A notice in completely different words, or only in a picture
  without a description, is not found. The same is true for an unusual placeholder: it would become an act.
- Other texts can have such words too, for example if a band cancels its show. The checks then wait for a review or stop
  as long as the text is on the page. The published facts stay.

## Questions for the owner

1. **Country.** How should this request prove Germany? Ten requests to the site found the country only as the code `DE`
   on the home page. The other pages were bands, tickets, travel, venue, imprint, terms and privacy, and the page search
   of the site for "Deutschland" found only the "Deutschlandticket". Either somebody finds an official page that writes
   the name and replaces `evidenceUrl` and `excerpt`, or the operation learns to accept the code of the event data.
2. **The Reytons.** The catalogue has the artist `Reytons` (`reytons`), and the site writes "The Reytons". This is no
   near match for the importer, so the first check would create a second artist. Is it the same band? Then add the
   alias before the first check:

   ```sh
   npm run artists:add-alias -- --slug=reytons --alias="The Reytons" --actor=operator --evidence=https://taubertal-festival.de/bands/
   ```

## Names

The names were compared with the public artist addresses and the public planner page on 24 December 2026.

- Apart from "The Reytons", no act is similar to another artist. Nothing holds the first check.
- 8 acts are in the catalogue already: Die Ärzte (`die-rzte`), The Hives, Sondaschule, Swiss & Die Andern, Leap,
  Esther Graf, Killerpilze and Leftovers.
- The cards write "Labrassbanda" and "Annenmaykantereit", the home page also "LaBrassBanda" and "AnnenMayKantereit".
  New artists get the spelling of the cards.

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check, 37 changed copies of the pages and a bill with three times the acts ran on a
disposable database. The bigger bill also has 19 placeholders, which are left out, and ordinary news
with similar words, which hold nothing. For this run the test adds "(Germany)" to the passage. That is not a passage of
the site: it only shows that the rest works. At three times the acts the parser needs up to 1.7 s of the 5 s of CPU
(3 s on a busy computer) and the verifier up to 1 s. The pages were saved with ordinary requests. The live service got
only requests for its public planner page and `robots.txt`.
