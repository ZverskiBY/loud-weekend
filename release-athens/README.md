# Release Athens 2027, Greece

14 single nights from 1 June to 24 July 2027, Athens, 20 acts. Read on 30 December 2026.

## What the recipe reads

| Page                                      | Parser                                                             | Verifier                                                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `https://www.releaseathens.gr/en/lineup/` | year from the page title, name and night of each act from its card | year from the big heading, name and night from the link to the page of the act, whose address has to fit the name |
| `https://www.releaseathens.gr/en/`        | the date of each night from its card                               | the same date as text, whose weekday has to fit                                                                   |

- **Dates.** Release Athens is a series of nights, like Rock in Roma. The start is the first announced night (Boy
  Harsher, "Tuesday 1 June 2027"), the end the last one (Children of Bodom, "Saturday 24 July 2027"). The two pages
  have to agree on both. A night in between may stand on one page earlier than on the other.
- **Acts.** The line-up page has 20 acts, each with its night. The home page names only the main act of a night.
- The line-up is partial. The home page says "New Dates & More Artists To Be Announced". The recipe only adds acts. It
  never removes one and never marks the bill as final.
- `lineupPage` is `full`: the page describes itself as the list of all acts of 2027.
- **Town.** The recipe does not read it. The request has `Athens` from the page about the festival. See question 1.
- **Cancellation.** Both programs search both pages, also the descriptions of the pictures, for usual English and
  Greek words about a cancellation, a postponement or a move, and for the year 2028. The check then waits for a
  review, and the published facts stay.
- **Remarks.** A country code or the kind of a set ("live", "DJ set") in brackets is cut. So are "DJ set", "+ Special
  Guests" and " - A Tribute to …" behind a name. "Queen (Tribute)" keeps its full name. Any other remark in brackets or
  behind a dash, such as a stage, holds the check for a review.
- **Placeholders** such as "TBA", "Special guest" or "More acts coming soon" are left out.
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` has only the address of the sitemap. The terms of use have a general copyright clause and no word about
automated reading.

## Known limits

- **A new first or last night waits for a review**, because the importer never moves published dates on its own. New
  acts of the same check wait with it. The site announces new nights, so this will happen. It can also happen in June
  if the site takes past nights off its pages.
- The home page shows the newest Instagram posts. A post about one cancelled night holds the checks until it is gone.
- The site is behind a cache. If one page is older than the other, a check can fail, and a later one passes.
- An act without a night stops the check. So does a name with a word that the address of its page does not have, for
  example "Pitbull performs Queen". Today every address has all words of the name. The published facts stay.
- "New date" is no sign of a postponement here, because the site uses these words for additional nights.
- An unusual placeholder, or an entry that is no music act, would be added. The recipe never removes it.
- The programs do not know every sentence about a cancellation, and they cannot read a picture.

## Near names

Compared with the 2,286 public artist addresses of 30 December 2026. No act nearly matches another artist. 18 acts
have the address of an existing artist. Pitbull and Tokio Hotel are new.

## Fit

- 17 of 20 acts are rock, metal, gothic or alternative, by our own count. The others are SOMBR, Pitbull and Massive
  Attack. Judas Priest, Bruce Dickinson, Billy Idol, Five Finger Death Punch and Children of Bodom head their nights.
- Size: close to 300,000 visits in total over 17 days in 2026, a figure of the organizers in
  [VIP-Booking](https://www.vip-booking.com/news/ReadNews/General/9530/release-athens-marks-10th-anniversary-with-record-attendance)
  of 10 August 2026.

## Questions for the owner

Neither question blocks the request. The town cannot change without a review later.

1. **Town.** The site calls it "a major Music Festival in Athens", but most nights are at the Markopoulo Complex in
   Attica. Is `Athens` right for the catalogue?
2. **Club nights.** The nights of 1 June and 28 June are in the hall ERGOSTASIO35. The site lists them like all
   others, so the edition starts on 1 June. Is that right?

## Before you send it

- Greece is new in the catalogue. The request has `firstOfCountry` for that.
- The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check by the ordinary worker, a repeat, 24 changed copies of the pages, a copy with
ordinary news and a later check with more than 150 acts ran on 30 December 2026 on a disposable database. Every
changed copy was refused or held, and no published fact changed. Both programs also ran with 24 usual English
sentences about a cancellation, 10 Greek ones and 13 harmless ones. The test catalogue had Queen, Slayer and Metallica
for the tributes in the copies, and artists of the live catalogue with equal or longer names. With that bigger line-up
each program needed about 3 of the allowed 5 seconds of CPU or less on a very busy computer. The pages were read with
ordinary requests. The live service got only requests for public pages. A new last night on both pages waits for a
review, and so does a first night that is gone from both pages.
