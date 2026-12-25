# OFF Festival 2027, Poland

6–8 August 2027, Katowice (Three Pond Valley), 11 acts. Pages read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://off-festival.pl/en/` | the edition from the news titles, the town from the data of the site | a news title with the same year, the same town |
| [News of 2 December 2026](https://off-festival.pl/en/welcome-to-paradise-interpol-thaiboi-digital-genesis-owusu-and-piss-to-play-at-the-2027-off-festival/) | | days, year and town from one sentence |
| `/en/line-up/` | days from the filter, acts and their days from the attributes of the cards | days from the filter, acts from the visible headings |
| `/line-up/` (Polish) | | the same as in English |

- **Dates.** The news say "takes place at Three Pond Valley in Katowice, August 6-8, 2027". The filter of the line-up
  pages has "Friday 06.08" to "Sunday 08.08" without a year. The parser checks that each weekday fits the date in
  2027. The site sometimes starts the filter with another day, so both programs sort the days.
- **Edition.** The latest year in the news titles with "OFF Festival" has to be 2027. Titles about older editions may
  stand above them.
- **Acts.** Each card needs a day of the filter. Both languages have to list the same acts, in any order.
- The line-up is partial. The news of 16 December 2026 say "More announcements coming soon!". The recipe only adds
  acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`, because the page "Line-up" has all acts of the two news items about 2027.
- **Cancellation.** Both programs search all four pages for usual English and Polish words and sentences about a
  cancellation, a postponement, a move or a pause ("will not take place", "new dates", "nie odbędzie się"), and for the
  year 2028. The check then waits for a review, and the published facts stay.
- **Remarks in brackets.** The country behind a name has its own element and is left out. A country code ("PL") or the
  kind of a set ("live", "DJ set") in the name is cut. Every other remark stays, so "Metallica (tribute show)" does not
  become Metallica. If such a remark does not say "tribute" or "cover", the check waits for a review.
- **Placeholders.** A name with a word such as "TBA" or "wkrótce" is left out, and so is a name that has only words such
  as "Special guest" or "Gość specjalny".
- Tickets are left out. The recipe does not prove an ordinary ticket.
- **Name.** The site calls itself "OFF Festival". Some older news write "OFF Festival Katowice", so this is an alias.

`robots.txt` allows every page and sets no delay.

## Known limits

- The news item is a fixed page of the recipe. If the organizer removes it or moves the festival, the check fails, the
  published facts stay, and the recipe needs a revision.
- **News titles.** The home page shows the ten newest news. The check stops when none of their titles names the 2027
  edition any more, for example "2027 OFF Festival", or when one names a later edition. Today two titles name 2027. The
  published facts stay.
- An act without a day stops the check, and so does an act that only one language has. The published facts stay.
- The news about 2027 write "Thaiboi Digital" and "Thaiboy Digital". The recipe takes "Thaiboy Digital" from the
  line-up pages.
- **Words.** The programs know many usual sentences, but not every one. They do not see a cancellation in other words or
  one that stands only in a picture. A harmless sentence with such a word, or with 2028, also holds the check.
- **Names.** A placeholder in other words would be added, and the recipe never removes it. A band is left out if its
  whole name consists of the usual words, for example "Mystery".

## Near names

None among the 1,243 public artist addresses of 24 December 2026. Interpol, Bleech 9:3 and Russian Circles have the
same name in the catalogue. The other eight acts are new there.

## Question for the owner

**Profile.** OFF Festival is a festival for alternative music. Its news describe Interpol, Bleech 9:3 and Russian
Circles as rock or metal bands. Others play hip hop, Brazilian funk, jazz or electronic music. The first check
publishes the complete bill and queues a playlist. Should Loud Weekend have this festival with all acts?

## Proof

The complete operation, the first check, a repeat, 24 changed copies of the pages and a later check with more than 120
acts ran on 25 December 2026 on a disposable database. Both programs also ran with 31 usual sentences
about a cancellation and with 14 harmless changes, for example another order of the days in the filter. The test
catalogue had the artists of the live catalogue with these names, and Queen, Metallica and Slayer for the tributes in
the copies.
With more than 120 acts each program needed less than 1.5 of the allowed 5 seconds, and less than 3 on a busy
computer. The pages were saved with ordinary requests. No request went to the live service except for reading public
pages.
