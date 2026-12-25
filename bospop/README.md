# Bospop 2027, Netherlands

9–11 July 2027, Weert, 41 acts. Read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://bospopfestival.nl/` | days, year and town from the date line in the header | days, town and names from the data for search engines (JSON-LD of the festival) |
| `/programma/` | the same date line, the year from the page title, the name and the day in the text of each card | the year from the heading, the order of the acts from the links and the day classes of the cards |

- **Dates.** The header says "9-10-11 JULI 2027 | WEERT". The data have `2027-07-09` and `2027-07-11`. Each card has
  its day, and the weekday has to fit the date.
- **Acts.** A name counts only if the card and the data have it. The news of 15 December 2026 announces 42 names in its
  first sentence, but its list has only 41 ("o.a.", among others). The cards and the data have the same 41. So the
  organizer may have one more act that no page names yet.
- The line-up is partial. The programme says that a few more names follow. The recipe only adds acts. It never removes
  one and never marks the bill as final.
- `lineupPage` is `full`, because `/programma/` lists all days and has all acts of the news.
- **Cancellation.** Both programs search both pages for usual Dutch words and sentences about a cancellation, a
  postponement, a move or a pause ("gaat helaas niet door", "vindt niet plaats"), and for the year 2028. The check then
  waits for a review. The verifier also reads the description and the `eventStatus` in the data. If only the data show
  it, the check fails. The published facts stay in both cases.
- **Remarks in brackets.** A country ("USA") or the kind of a set ("live", "DJ set") is cut. Every other remark stays in
  the name, so "Queen (tributeband)" does not become Queen. If such a remark does not say "tribute" or "cover", the
  check waits for a review.
- **Placeholders.** A name with a word such as "TBA", "volgt" or "bekendgemaakt" is left out, and so is a name that has
  only words such as "geheime act" or "nog enkele namen".
- Tickets are left out. The recipe does not prove an ordinary ticket.

## Known limits

- **Thursday.** The organizer will announce an evening for the campers on 8 July ("Nocturna"). The recipe leaves out
  acts of the day before the festival. An act on any other day outside the three days stops the check.
- An act without a day stops the check. The published facts stay.
- After a change one page can be older than the other for some hours. Then a check fails, and a later one passes.
- **Words.** The programs know many usual sentences, but not every one. They do not see a cancellation in other words or
  one that stands only in a picture. A harmless sentence with such a word, or with 2028, also holds the check.
- **Names.** A placeholder in other words would be added, and the recipe never removes it. A band is left out if its
  whole name consists of the usual words, for example "Mystery".

## Tribute acts

Bee Gees by Maincourse, The ELO Encounter, Dio Alive and Powerslave (Iron Maiden) play the songs of others, perhaps also
Church of Cash and The Waiting. Each keeps its own full name, and none of them equals an artist of the catalogue today.
`Powerslave` and `The Waiting` can also be the names of other bands. For most acts the data of the home page link to the
right profiles (`sameAs`).

## Near names

Compared with the public addresses of 24 December 2026:

| Act | Address in the catalogue | Effect |
| --- | --- | --- |
| Zac Schulze Gang | `the-zac-schulze-gang` | The importer does not see a near match. It adds a second artist. |
| Slash Feat. Myles Kennedy & The Conspirators | `slash-feat-myles-kennedy-the-conspirators` | Same name, so this artist is used. |
| | `slash-featuring-myles-kennedy-and-the-conspirators`, `slash-ft-myles-kennedy-the-conspirators` | Two older records of the same act. They do not hold the check. |
| The Photonics | `the-photonics` | Same name. `the-photonicst` is a misspelt second record. |

16 Horsepower, Daughtry, Jayler and The Struts have the same name in the catalogue. The other 35 acts are new there.

## Question for the owner

Should "The Zac Schulze Gang" get the alias "Zac Schulze Gang" before the request is sent? Without it the catalogue has
the band twice.

## Proof

The complete operation, the first check, a repeat, a later check with three times as many acts and the changed copies of
the pages ran on 25 December 2026 on a disposable database. Both programs also ran with 26 usual
sentences about a cancellation and with four harmless ones. The test catalogue had the artists of the table above and
an artist "Queen" for the tributes in the changed copies. The pages were saved with ordinary requests. `robots.txt`
allows them. No request went to the live service except for reading public pages.
