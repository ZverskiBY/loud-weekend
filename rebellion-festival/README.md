# Rebellion Festival 2027, United Kingdom

5–8 August 2027, Blackpool, 166 acts. Read on 25 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.rebellionfestivals.com/` | days and town from the header, the logo of the festival | |
| `/info` | the same header | the four days under "When is it?" and the address under "Where is it?" |
| `/line-up` | the same header, the year from the heading, one list item for each act | the same heading, the names in their order |
| `/line-up?BandOrderBy=BandASC` | the same header | the year from the heading, the names in the order A to Z |

- **Dates.** The header says "5th - 8th August 2027". `/info` lists Thursday 5th, Friday 6th, Saturday 7th and Sunday
  8th August 2027. The days have to follow each other, and each weekday has to fit its date.
- **Town.** The header says "winter gardens, blackpool, uk", the address "Church Street, Blackpool, Lancs, FY1 1HL, UK".
- **Acts.** Both lists have to name the same acts. Each page has to have exactly one list, directly below the heading
  "Line up 2027". A second list could have the acts of an earlier year, so the check then fails.
- The line-up is partial. Its heading is "Line up 2027 - Early Confirmations". The recipe only adds acts. It never
  removes one and never marks the bill as final.
- The usual English sentences for a cancellation, a postponement or a move hold the check for a review, if they stand on
  one of the four pages: "have to cancel", "will no longer take place", "has been moved to", "no Rebellion in 2027". The
  number 2028 holds it too.
- Tickets are left out. The recipe does not prove an ordinary ticket.

## How the names are stored

The page has 179 entries and 166 acts.

- 13 entries are a second set, for example "SLALOM D" and "SLALOM D ACOUSTIC". The page of the acoustic stage lists
  these acts without the word. So the word is cut, and the act counts once. "MENACE & LEIGH ALT SET" becomes
  `MENACE & LEIGH`.
- A remark in brackets or behind a dash is cut: `UK SUBS`, `THE HARD-ONS`, `STEVE IGNORANT BAND`, `THE DARTS`.
- A remark about a tribute, covers or "by" somebody stays: "RAMONES (UK TRIBUTE)" is stored like that. So the act does
  not become the original.
- Announcements of more names are left out, for example "PLUS 150 MORE BANDS" and "HEADLINER TO BE REVEALED". An act
  with "TBA" or "TBC" is left out until that word is gone.
- Joint names stay as written: `TV SMITH & HARD-ONS PLAY ADVERTS`, `TV SMITH & PARANOID VISIONS PLAY CHEAP`.
- Solo artists and their bands are different acts: `MILLIE MANDERS` and `MILLIE MANDERS & THE SHUT UP`,
  `MOLLY VULPYNE` and `MOLLY VULPYNE BAND`.

## Known limits

- The recipe knows forms of sentences, not their meaning. "Rebellion is now in September" would pass until the dates of
  the header or of `/info` change. A notice that stands only on `/news` or in a picture is not seen.
- A second list or another heading above the list needs a new revision of the recipe. Until then the published acts
  stay as they are.
- `/acoustic-stage` names nine more acts for 2027: Emily Flea, Fae as Folk, Joe Bitter, Marc Valentine, Mel Quinn,
  Millz & Sophie, Penelope Houston, Ronnie Rude and Uncle Peanut. The organizer writes that all booked artists will be on
  `/line-up`. The recipe waits for that. For the same reason `lineupPage` is left out.
- A candidate can name 500 acts. The site promises more than 300 bands. The test has 498.
- If the organizer writes a day or a stage into the list, the recipe leaves that entry out. It does not store days.

## Near names

Compared with the public addresses of 24 December 2026. No act nearly equals an artist by the rule of the importer.

- Same name in the catalogue: Gogol Bordello, The Exploited, The Baboon Show, Lion's Law. These artists are used.
- Similar, but other acts: Citizen Fish and `citizen`, Nasty Rumours and `nasty`, The Jungles and `jungle`,
  Hacksaw and `a-hawk-and-a-hacksaw`. They do not hold the check.

The other 162 acts are new. Common names such as `LONDON`, `MONKEY`, `VIRUS`, `MENACE` and `RAZORS` can later meet another
band with the same name.

## Evidence

No saved page has the exact name, the year and "United Kingdom" together, so the passage has quotes of two pages:

- `/privacy-policy` is `evidenceUrl`. It has the date line with the town, "Rebellion Festivals Limited (Rebellion
  Festivals)" and "AS WE ARE INCORPORATED IN THE UNITED KINGDOM".
- `/terms-conditions` has "Event means Rebellion Festival and each of its constituent events in each year", below the
  same date line. This quote begins with the address of its page, so the stored evidence shows where the name stands.

The test looks for each quote only on its own page.

## Question for the owner

The site writes every name in capitals. A new artist is stored as written, so 162 new artists get names such as
`THE BOOMTOWN RATS`. Is that wanted?

## Proof

The complete operation, the first check, a repeat, a later check with three times as many acts and 26 changed copies of
the pages ran on 25 December 2026 on a disposable database. Each program alone also had to react to 16
sentences and to a second list. The pages were saved with ordinary requests, ten in total. `robots.txt` allows them. No
request went to the live service except for reading public pages.
