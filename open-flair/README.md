# Open Flair Festival 2027, Germany

4–8 August 2027, Eschwege, 40 acts. Read on 24 December 2026. `robots.txt` forbids nothing.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.open-flair.de/` | days, year and town from the top bar | town from the footer, and the same top bar |
| `/2027/artists` | the same top bar, year from the heading, names on the cards | the same top bar, names in the source text, compared with the address of each act's page |
| `/news/1388-die-4-bandwelle` | | "43. Open Flair Festival vom 4. bis 8. August 2027" (news of 5 December 2026) |

- The dates have two independent proofs: the top bar and the sentence in the news.
- The same sentence says that many more acts follow. So the line-up is partial. The recipe only adds acts. It never
  removes one and never marks the bill as final.
- Only the section "Musik" is read. The sections for cabaret, children and the rest are empty today.
- A country, a way to play or a day in brackets is cut: "(DE)", "(Solo)", "(Freitag)". Any other bracket stays, because
  it can mean that somebody else plays. So "Queen (Tribute)" and "Oasis (UK Tribute)" never become Queen and Oasis.
- Labels without an act are left out, for example "N.N.", "Headliner TBA", "Überraschungsgast" and "5 weitere Acts".
- The usual German and English ways to cancel or move a festival raise a warning on each of the three pages, and so does
  the year 2028. The importer then waits for a review.
- Tickets are left out. The recipe does not prove an ordinary ticket. (The news of 1 November 2026 says "sold out".)

## Known limits

- The news is a fixed page of the recipe. If the organizer removes it or moves the festival, the check fails, the
  published facts stay, and the recipe needs a revision.
- The first check publishes the line-up, and that queues a playlist as for every other festival.
- The programs know words, not meanings. A cancellation in unusual words passes without a warning, and so does one that
  stands only in the full text of another news item. In 2020 and 2021 the site wrote "verschoben" and "verschieben" on
  the home page and put the new date into the top bar. The recipe notices both.
- The home page shows the start of the latest news. If one act cancels, that word also holds the check for a review.
- An act that disappears from the page stays published until an editor removes it.

## Before you send it: the name Zebrahead

The artists page writes `Zebraheads`. The news of the same site writes ZEBRAHEAD, and that is the band. The live
catalogue has neither name today, so the first check would create the artist `Zebraheads`. To avoid that, run these two
commands on the host first. The test ran with this alias, and the festival then shows `Zebrahead`.

```sh
npm run artists:near-names -- --name=Zebrahead --actor=operator --evidence=https://www.open-flair.de/news/1388-die-4-bandwelle
npm run artists:add-alias -- --slug=zebrahead --alias=Zebraheads --actor=operator --evidence=https://www.open-flair.de/news/1388-die-4-bandwelle
```

## Names in the live catalogue

- No act nearly matches an existing address in the sense of the first check, so none holds it.
- `Die Ärzte` and `Fjørt` have the older addresses `die-rzte` and `fj-rt`. Their names are equal, so they stay one artist.
- 15 acts have an artist with exactly this address, for example `leap`, `leftovers` and `tulpe`. The other 23 are new.
- `Reis Against The Spülmachine` is a parody band with its own name. It does not match Rise Against.

## Question for the owner

May the operator prepare the name Zebrahead as above? Without it the site shows the misspelled `Zebraheads`.

## Proof

The complete operation, the first check, a repeat, 16 changed copies of the pages and two later line-ups (one with three
times as many acts) ran on a disposable database. Both programs also read the 113 music acts of the
artists pages of 2025 and 2026 in the Internet Archive alike. The pages were saved with ordinary requests. No
request went to the live service, except reading public artist pages to compare names.
