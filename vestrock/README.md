# Vestrock 2027, Netherlands

28–30 May 2027, Hulst, 28 acts. Read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.vestrock.nl/en/` | the date line in the header | the large date line, if there is one, may not differ |
| `/en/line-up/list` | the same date line, the edition in the sharing data, the name and the date in the elements of each card | the text of each card without tags: date, name and weekday |
| `/nl/line-up/lijst` | the same in Dutch | the same in Dutch |

- **Dates.** The header says "28 - 29 - 30 mei 2027". For the verifier the first and the last day of the acts are the
  days of the festival. It takes the year from the sharing data, and each weekday has to fit the date in that year.
- **Acts.** Both languages have to list the same acts in the same order.
- **Town.** The FAQ says "in the municipality of Hulst" and has the address with "Hulst, Netherlands". The request
  quotes it. The recipe does not read the town, because that page still has texts for 2026.
- The line-up is partial. Nothing says that the bill is complete. The recipe only adds acts. It never removes one and
  never marks the bill as final.
- `lineupPage` is `full`, because the list is the page behind "Acts" and has all days.
- **Cancellation.** Both programs search all three pages for usual Dutch and English words and sentences about a
  cancellation, a postponement, a move or a pause ("gaat helaas niet door", "will not take place"), and for the year
  2028. The check then waits for a review, and the published facts stay. The site has no event status in its data, so
  these words are the only sign.
- **Remarks in brackets.** A country ("USA") or the kind of a set ("live", "DJ set") is cut. Every other remark stays in
  the name, so "Queen (tributeband)" does not become Queen. If such a remark does not say "tribute" or "cover", the
  check waits for a review.
- **Placeholders.** A name with a word such as "TBA", "volgt" or "bekendgemaakt" is left out, and so is a name that has
  only words such as "geheime act" or "nog enkele namen".
- The label "next gen" is not part of a name.
- Tickets are left out. The recipe does not prove an ordinary ticket.

## Known limits

- **Old text.** One answer of the FAQ still says "May 29 to 31" without a year. Those are the days of 2026: 29 May is a
  Friday in 2026 and a Saturday in 2027. All other pages have the days of 2027 in the header.
- The verifier needs an act on the first and on the last day. Today there are 13 on Friday and 8 on Sunday.
- An act without a day stops the check, and so does an act that only one language has. The published facts stay.
- **Words.** The programs know many usual sentences, but not every one. They do not see a cancellation in other words or
  one that stands only in a picture. A harmless sentence with such a word, or with 2028, also holds the check.
- **Names.** A placeholder in other words would be added, and the recipe never removes it. A band is left out if its
  whole name consists of the usual words, for example "Mystery".

## Near names

Compared with the public addresses of 24 December 2026: no act has an address that is nearly the one of another artist.
Froukje, The Southern River Band, Tooth and Wargasm have the same name in the catalogue. The other 24 acts are new there.

`MAGAZINES.` with its point, `L*VE KLEINE`, `RADIO Z` and `DE FORMULE` are stored as the site writes them.

## Questions for the owner

None.

## Proof

The complete operation, the first check, a repeat, a later check with three times as many acts and the changed copies of
the pages ran on 25 December 2026 on a disposable database. Both programs also ran with 45 usual
sentences about a cancellation and with seven harmless ones. The test catalogue had an artist "Queen" for the tributes
in the changed copies. The pages were saved with ordinary requests. `robots.txt` is empty. No request went to the live
service except for reading public pages.
