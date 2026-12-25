# Kuopiorock 2027, Finland

29–31 July 2027, Kuopio, 23 acts. Read on 24 December 2026. `robots.txt` forbids only `/wp-admin/`.

**This request needs the commit "Accept a country's own name as evidence for a new festival".** The pages that were
read name the country only as "Suomi". On 25 December 2026 the commit is not on `main`. Without it the answer is
`evidenceCountry`, and nothing is stored.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://kuopiorock.fi/` | dates from the header | "Kuopiorock juhlitaan seuraavan kerran 29.–31.7.2027." (the next Kuopiorock is on 29–31 July 2027) |
| `/ohjelma/` | dates from the header, names from the headings of the cards | dates from the header for phones, names from the labels of the buttons "Lisää suosikkilistaasi …" (add to my favourites) |

- **Dates.** The header and the sentence on the home page are two separate texts. Both have to name the same days.
- **Acts.** The page names the year of the bill itself: "Kuopiorockin esiintyjäkattaus vuosimallia 2027!" (the bill of
  the 2027 model). Both programs hold the check if the text of the page names another year. They do not need the
  sentence, because the header of the page also has the year. The news of 1 December 2026 also counts 23 acts.
- The country in brackets is cut: "Europe (SE)" is stored as `Europe`.
- A remark in brackets is cut. A remark that names a tribute, a cover band or another performer stays, for example
  "Nightwish (tribuutti)", so that the act does not become the original.
- Announcements without a name are left out, for example "Loput artistit julki helmikuussa 2027" or "Ja monet muut".
  The two programs find them in two ways. If they disagree, the check fails and nothing changes.
- The line-up is partial. `/ohjelma/` says that the rest and the days follow in February 2027. The recipe only adds
  acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`, because `/ohjelma/` has all acts that the news counts.
- **Cancellation.** Both programs look on the two pages for Finnish and English words of a cancellation, a
  postponement or a move, for example "perumaan", "ei voida järjestää", "siirtää", "jää väliin", "will not take
  place", and for the year 2028. A hit raises a warning, and the importer waits for a review. The parser searches the
  visible text. The verifier searches word by word, also in the descriptions for search engines and screen readers. If
  only one of them finds something, the check fails and nothing changes.
- The recipe does not read the town. The passage of the request has it from the home page.
- Tickets are left out. The recipe does not prove an ordinary ticket.

## Known limits

- The home page has the sentence with the dates in its introduction. If the organizer rewrites it, the check fails,
  the published facts stay, and the recipe needs a revision.
- No act has a day today. The place for the day and the time already exists on each card. The recipe does not read it.
- The programs know many words, but not every possible one. They miss a cancellation that stands only in a picture or
  that uses other words, and a tribute whose remark says so in another way.
- Some ordinary sentences also hold the check for a review: one act cancels, a ticket or a wristband cannot be moved
  ("siirtää") to another person, or the programme page names a year other than 2027.
- An act whose name starts with a word like "Lisää" (more) or "Muut" (others) would be left out or fail the check. No
  artist of the live catalogue has such a name.
- The first check publishes the line-up, and that queues a playlist as for every other festival.

## Names in the live catalogue

Compared with the public addresses of 24 December 2026. No act holds the first check.

| Act | Address in the catalogue | Effect |
| --- | --- | --- |
| Turmion Kätilöt | `turmion-k-til-t` (older form) | Its page shows the same name, so this artist is used. |

Europe, Blind Channel, Entwine and Stratovarius have exactly this address. The other 18 are new. Haloo Helsinki!,
Tehosekoitin and Aliisa Syrjä also play at Ilosaarirock. The second of the two requests uses the artists of the first.

## Questions for the owner

1. **Passage.** Of the pages that were read, none names the town and the country together. So the passage has two
   sentences of the home page (name, dates, "Koko Kuopio") and one of `/info/turvallisuus/`: "koska Suomi on
   sääntövaltio" (because Finland is a country of rules). `evidenceUrl` is the home page. Is a passage from two
   official pages fine?
2. **Michael Monroe plays Hanoi Rocks.** The news of 1 December 2026 says that Michael Monroe plays a set with songs
   of Hanoi Rocks only. The recipe keeps the full name as the site writes it, and the first check creates an artist
   with that name. It never becomes Hanoi Rocks. The catalogue has neither Michael Monroe nor Hanoi Rocks. If the
   festival should show `Michael Monroe`, run these two commands on the host first. They were not tried here.

```sh
npm run artists:near-names -- --name="Michael Monroe" --actor=operator --evidence=https://kuopiorock.fi/ohjelma/
npm run artists:add-alias -- --slug=michael-monroe --alias="Michael Monroe plays Hanoi Rocks" --actor=operator --evidence=https://kuopiorock.fi/ohjelma/
```

## Proof

The complete operation, the first check, a repeat, 21 changed copies of the pages and two later line-ups (one with
three times as many acts) ran on 25 December 2026 on a disposable database. Both programs also ran
alone with 55 sentences that stop or move the festival. Each sentence raised the warning of both. The test catalogue
had the artists above with their addresses. The pages were saved with ordinary requests. No request went to the live
service, except reading public artist pages to compare names.
