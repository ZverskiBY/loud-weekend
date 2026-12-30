# Best Kept Secret 2027, Netherlands

11–13 June 2027, Hilvarenbeek (Beekse Bergen), 63 acts. Read on 30 December 2026.

## What the recipe reads

| Page                                         | Parser                                                                                            | Verifier                                                                                                                                    |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `https://www.bestkeptsecret.nl/program/list` | days from the page title, year from the title for sharing, name and day of each act from its card | days and year from the description of the logo, name from the heading in the link to the page of the act, whose address has to fit the name |
| `https://www.bestkeptsecret.nl/faq`          | days, year and town from the answer to "Time and place"                                           | days and year from the description of the logo, town from the same answer                                                                   |
| `https://www.bestkeptsecret.nl/`             | only words about a cancellation                                                                   | the same words, days and year from the description of the logo                                                                              |

- **Dates.** The answer says "11, 12, & 13 June 2027 at Beekse Bergen, Hilvarenbeek", the title "JUNE 11-12-13" and
  the logo "June 11,12,13 2027". All of them have to agree.
- **Acts.** Each act needs one of the three weekdays. Set times and stages on the cards will not disturb the recipe.
- The line-up is partial. The last card says "Many more to come". The recipe only adds acts. It never removes one and
  never marks the bill as final.
- `lineupPage` is `full`: this is the overview of all days. `/program` redirects to it, and the importer follows no
  redirect.
- **Cancellation.** Both programs search all three pages for usual English and some Dutch words about a cancellation, a
  postponement or a move, and for the year 2028. The home page is read because it shows the news. The check then waits
  for a review, and the published facts stay.
- **Remarks.** A country code or the kind of a set ("live", "DJ set") in brackets is cut. So are "DJ set", "+ Special
  Guests" and " - A Tribute to …" behind a name. "Queen (Tribute)" keeps its full name. Any other remark in brackets or
  behind a dash, such as a stage, holds the check for a review.
- **Placeholders** such as "TBA", "Special guest" or "Many more to come" are left out.
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` is empty. The general terms (PDF of October 2026) have no word about automated reading.

## Known limits

- **The act "@" is left out**, a folk duo on the Sunday. The importer cannot make an address from a name without a
  letter or a digit, and such a name would hold the whole check.
- An act on another day, for example a Thursday, stops the check. So does a name with a word that the address of its
  page does not have, for example "Wallows performs Queen". Today every address has all words of the name.
- News on the home page about something else that is cancelled or has a new date also hold the checks until they are
  gone.
- An unusual placeholder, or an entry that is no music act, would be added. The recipe never removes it.
- The answer on `/faq` is a sentence. If the organizer rewrites it, the check fails until the recipe is corrected. The
  published facts stay.
- The programs do not know every sentence about a cancellation, and they cannot read a picture.

## Names

Compared with the 2,286 public artist addresses of 30 December 2026. No act nearly matches another artist. 20 acts
have the address of an existing artist, the others are new.

- **The Drones** join the artist `the-drones`. This is the right act, but its profile is wrong: it shows the punk band
  from Manchester with its Spotify songs. [Azkena](https://azkenarockfestival.com/artista/the-drones/), the only
  festival of this artist so far, and [Best Kept Secret](https://www.bestkeptsecret.nl/bands/the-drones) both mean the
  Australian band of Gareth Liddiard.
- JUNGLE, PISS and Prostitute join artists whose live profiles fit the captions of the festival.
- The Haunted Youth and After are new. They do not join The Haunted, After The Burial or After Salem.

## Fit

- At least 20 of 64 acts are alternative rock, punk, shoegaze, emo, noise or psychedelic rock by the captions of the
  festival itself. Fontaines D.C. is one of its three top acts.
- Size: more than 30,000 visitors per day in 2026, reported by
  [Festivalinfo](https://www.festivalinfo.nl/news/59027/Best-Kept-Secret-blikt-terug-op-best-bezochte-editie-tot-nu-toe-en-kondigt-nieuwe-datum-aan/)
  on 15 June 2026.

## Before you send it

- **Check the passage for the country.** No sentence on the pages read names the country. The passage joins two
  places of the home page: the page title, and the description of a news picture from 2026, "… @ Beekse Bergen
  (Hilvarenbeek, Nederland)". The general terms also name a court in the Netherlands.
- Correct the profile of The Drones. Otherwise songs of the wrong band get into the new playlist.
- The first check publishes the line-up, and that queues a playlist as for every other festival.

There are no questions for the owner.

## Proof

The complete operation, the first check by the ordinary worker, a repeat, 24 changed copies of the pages, a copy with
ordinary news and a later check with more than 200 acts ran on 30 December 2026 on a disposable database. Every
changed copy was refused or held, and no published fact changed. Both programs also ran with 24 usual English
sentences about a cancellation, 10 Dutch ones and 13 harmless ones. The test catalogue had Queen, Slayer and Metallica
for the tributes in the copies, and artists of the live catalogue with equal or longer names. With that bigger line-up
each program needed about 3 of the allowed 5 seconds of CPU or less on a very busy computer. The pages were read with
ordinary requests. The live service got only requests for public pages.
