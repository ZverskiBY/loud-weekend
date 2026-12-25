# Party.San Metal Open Air 2027, Germany

5–7 August 2027, Schlotheim, 37 acts. Read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.party-san.de/bands-2027` | days and town from the banner, year from the page title, names from the headings of the cards | days and town from the footer, year from the canonical address, order of the acts from their links |
| `https://www.party-san.de/news` | the same days and town, the links of the list "Billing 2027" | the same days and town, names from the list "Billing 2027" |

- The dates stand as text in both places of both pages: "05.-07. August 2027" in the banner, "05. - 07. August 2027"
  in the footer. All four have to agree.
- The town is the first word of "Schlotheim, Flugplatz Obermehler". The travel page has the address "Am Flugplatz 1,
  99996 Schlotheim/Obermehler".
- An act counts as soon as both pages link to it. If one page is updated later than the other, a new act waits for the
  next check. The links have the year, for example `/banddetail/2027-vader`.
- The line-up is partial. The organizer adds bands in waves, the last one on 4 December 2026. The recipe only adds
  acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`: "Bands 2027" and "Billing 2027" have the same 37 names.
- Left out: remarks in brackets, " - A Tribute to …" behind a name, and placeholders such as "TBA", "???", "Surprise
  Act" or "Headliner folgt". A name like "VADER (Tribute)" stops the check, because it could turn a tribute band into
  the original artist.
- Both programs search the whole text of both pages for a cancellation, a postponement or a move, in German and English.
  The words may stand apart, as in "fällt 2027 leider aus", "findet nicht mehr statt" or "kein Festival". The year 2028
  counts too. If both programs find something, the importer waits for a review.
- The programs find placeholders and such notices in two different ways. If only one of them finds something, the check
  stops, and nothing is published.
- Tickets are left out. The recipe does not prove an ordinary ticket.

The site has no `robots.txt` (404), and its pages say `index, follow`. `https://www.party-san.de/` is the official
address and redirects to `/news`. The importer follows no redirect, so the recipe starts at `/bands-2027`.

## Known limits

- The programs know the usual words of a cancellation. A notice in completely different words, or only in a picture
  without a description, is not found. The same is true for an unusual placeholder: it would become an act.
- The news about a band can have such words too, for example if it cancels its show. The checks then wait for a review
  or stop as long as the text is on the page. The published facts stay.
- The programs know two days within one month. Other days need a new revision.

## Names

The names were compared with the public artist addresses and the public planner page on 24 December 2026.

- No act nearly matches another artist in a way that holds the first check.
- 12 acts are in the catalogue already and keep their spelling there: DISMEMBER, STORMKEEP, PERCHTA, PeelingFlesh,
  Septicflesh, GORGASM, PRIMORDIAL, GUTTURAL DISGORGE, Non Est Deus, Nile, Mgla and A TRIBUTE TO QUORTHON AND BATHORY.
- `MGLA` joins the artist `Mgla` (`mgla`). The catalogue also has `MGŁA` (`mg-a`). The test has both, and nothing is
  held.
- "a tribute to QUORTHON and BATHORY" is the name of an act on the official bill. Its page calls the band "Blood Fire
  Death". It joins the artist that the catalogue already has under exactly this name. It does not become Bathory.
- The site writes names in capitals. A new artist is stored as written, for example `BLOOD RED THRONE`.
- The site spells one new act in two ways: `DODSDRIFT` in the list and on the card, but "Dødsdrift" in the news of
  4 December 2026. The request stores the artist as `DODSDRIFT` (`dodsdrift`). See question 1.

## Questions for the owner

Neither question blocks the request.

1. **Dødsdrift.** Which spelling shall the new artist have? For "Dødsdrift", create the artist before the first check:

   ```sh
   npm run artists:near-names -- --name="Dødsdrift" --actor=operator --evidence=https://www.party-san.de/news
   npm run artists:add-alias -- --slug=dodsdrift --alias="DODSDRIFT" --actor=operator --evidence=https://www.party-san.de/bands-2027
   ```

   Without this step, add "Dødsdrift" as an alias after the first check. Otherwise the check waits as soon as the site
   changes its list to this spelling, because the two names nearly match.
2. **Mgła.** The catalogue has `mgla` and `mg-a`. Are they one band? The new line-up goes to `mgla`.

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check, 34 changed copies of the pages and a bill with three times the acts ran on a
disposable database. The bigger bill also has 19 placeholders, which are left out, and ordinary news
with similar words, which hold nothing. At three times the acts the parser needs about 1.2 s of the 5 s of CPU (2.6 s on
a busy computer) and the verifier under 1 s. The two commands of question 1 ran on such a database too. The pages were
saved with ordinary requests, five in all. The live service got only requests for its public planner page and
`robots.txt`.
