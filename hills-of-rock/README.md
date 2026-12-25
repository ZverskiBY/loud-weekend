# Hills of Rock 2027, Bulgaria

22–25 July 2027, Plovdiv (Rowing Canal), 14 acts. Pages read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://hillsofrock.com/en/` | days, year and town from the page title, acts and their days from the cards | days, year, town and acts from the data for search engines (JSON-LD of the festival) |
| `https://hillsofrock.com/` (Bulgarian) | days and year from the page title | days and year from the same data in Bulgarian |

- **Dates.** The titles say "Hills of Rock 2027 – 22-25 July, Plovdiv Rowing Canal" and "Hills of Rock 2027 – 22-25
  юли, Гребен канал, Пловдив". The data of both pages have `2027-07-22` and `2027-07-25`. All four have to agree.
- **Acts.** Each card needs a day within the festival, for example "Sat 24.07". The cards and the data have to list
  the same acts in the same order.
- **Slash.** The site writes this act as "Slash feat. Myles Kennedy and The Conspirators" and, for its picture, "Slash
  featuring …". The recipe always writes "featuring". So the act keeps its artist in the catalogue, see below.
- The line-up is partial. The site says "More names to come". The recipe only adds acts. It never removes one and
  never marks the bill as final.
- `lineupPage` is `full`. The cards, the schedule and the answer "Which bands are confirmed so far?" have the same 14
  acts.
- **Cancellation.** Both programs search both pages for usual English and Bulgarian words and sentences about a
  cancellation, a postponement, a move or a pause ("will not take place", "отпада", "се мести"), and for the year 2028.
  The check then waits for a review, and the published facts stay. Another `eventStatus` in the data stops the check.
- **Remarks in brackets.** A country code ("USA") or the kind of a set ("live", "DJ set") is cut. Every other remark
  stays in the name, so "Metallica (tribute show)" does not become Metallica. If such a remark does not say "tribute"
  or "cover", the check waits for a review.
- **Placeholders.** A name with a word such as "TBA" is left out, and so is a name that has only words such as
  "Headliner soon" or "Special guest".
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` allows these pages and sets no delay. The server always sends gzip, and the importer can read it.

## Known limits

- If the organizer adds a new act only to the cards or only to the data, the check fails. The published facts stay.
- A new page title without the days also stops the check.
- **Words.** The programs know many usual sentences, but not every one. They do not see a cancellation in other words or
  one that stands only in a picture. A harmless sentence with such a word, or with 2028, also holds the check.
- **Names.** A placeholder in other words would be added, and the recipe never removes it. A band is left out if its
  whole name consists of the usual words, for example "Mystery".
- The schedule page already has set times. The recipe does not read them.

## Near names

Compared with the 1,243 public artist addresses of 24 December 2026:

| Act | Address in the catalogue | Effect |
| --- | --- | --- |
| Slash featuring Myles Kennedy and The Conspirators | `slash-featuring-myles-kennedy-and-the-conspirators` | Same name, so this artist is used. |
| | `slash-feat-myles-kennedy-the-conspirators`, `slash-ft-myles-kennedy-the-conspirators` | Two other records of the same act. They do not hold the check. |

With "feat." the name would nearly match all three records and hold the first check.

Ten more acts have the same name in the catalogue, apart from capital letters. Moribund Oblivion, Yonaka and Die
Krupps are new.

## Before you send it

The first check publishes the line-up, and that queues a playlist as for every other festival.

There are no questions for the owner.

## Proof

The complete operation, the first check, a repeat, 22 changed copies of the pages and a later check with more than 120
acts ran on 25 December 2026 on a disposable database. Both programs also ran with 32 usual sentences
about a cancellation and with 10 harmless changes, for example "Don’t miss Hills of Rock 2027!". The test catalogue had
the artists of the live catalogue with these names, and Queen, Metallica and Slayer for the tributes in the copies.
With more than 120 acts each program needed less than 1.5 of the allowed 5 seconds, and less than 3 on a busy
computer. The pages were saved with ordinary requests. No request went to the live service except for reading public
pages.
