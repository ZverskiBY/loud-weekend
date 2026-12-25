# ArcTanGent 2027, United Kingdom

18–21 August 2027, Moreton-in-Marsh, 61 acts. Read on 25 December 2026.

**Do not send this request yet. The answer would be `evidenceCountry`, and nothing would be stored.** The eight pages in
`page/` name the country only as "UK". The operation accepts "United Kingdom", but not "UK". One of these steps is
needed:

- Let `checkNewFestival` also accept the short name of a country. `Intl.DisplayNames` with `style: "short"` returns "UK"
  for GB.
- Or find "United Kingdom" on another official page and add the sentence to `excerpt`. `/privacy-policy` and
  `/terms-and-conditions` do not help: the reviewer of this request read them on 25 December 2026, and they have only
  "UK" and "England & Wales". They are not in `page/`.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://arctangent.co.uk/` | days from the header | |
| `/about` | the same header | "The festival takes place on 18th – 21st August 2027 on the idyllic Todenham Manor Farm in Moreton-in-Marsh, UK." |
| `/info/getting-to-atg` | the same header, the town from the festival address | the same farm and town |
| `/line-up/` | the same header, the text of each card | |
| `/hx-line-up?day=all` | | names and addresses of the cards |

- **Dates.** The header says "18 - 21 AUG 27", the sentence has the full date.
- **Acts.** The site loads the last document itself when a visitor selects "ALL". Both lists have to name the same acts.
  At least four of five addresses have to spell the name of their act. Today only Ronker differs: its address is `hexcut`.
  Any other element between the cards, such as a heading of an earlier year, stops the check.
- **The acts belong to 2027.** The news of 4 November 2026 names the same 61 acts under "FULL LIST OF BANDS" and speaks
  of ATG 2027. The recipe does not read the news, because it will not grow.
- The line-up is partial. `/about` promises more than 100 acts. The recipe only adds acts. It never removes one and never
  marks the bill as final.
- `lineupPage` is `full`, because `/line-up/` has all acts of the news.
- A remark in brackets or behind a dash is cut. `Death Goals & Tunic` stays one act.
- A remark about a tribute, covers or "by" somebody stays: "Meshuggah (UK Tribute)" is stored like that. So the act does
  not become the original.
- Announcements such as "+20 more" are left out. An act with "TBA" or "TBC" is left out until that word is gone.
- The usual English sentences for a cancellation, a postponement or a move hold the check for a review, if they stand on
  one of the five pages: "have to cancel", "will no longer take place", "has moved to", "no ArcTanGent in 2027". The
  number 2028 holds it too. "Has just moved to a new site" does not.
- Tickets are left out. The recipe does not prove an ordinary ticket.

## Known limits

- The recipe knows forms of sentences, not their meaning. "ArcTanGent is now in September" would pass until the dates of
  the header or of `/about` change. A notice that stands only in the news or in a picture is not seen.
- `/info/dates-and-times` says "from Wednesday 18th till Saturday 21st August 2026". The year is an error of the site:
  18 August is a Wednesday in 2027, not in 2026. The recipe does not read this page.
- `/info/getting-to-atg` will get new details about the gates. If the festival address there changes its form, the check
  fails, the published facts stay, and the recipe needs a revision.
- The site has buttons for the days. The recipe does not store days.

## Near names

Compared with the public addresses of 24 December 2026. No act nearly equals an artist by the rule of the importer.

- Same name in the catalogue: Neurosis, Russian Circles, Brutus, Faetooth, Slift, The Ocean, Conjurer, Death Goals &
  Tunic, Sadness, Holy Fawn, IAN, Psychonaut. These artists are used.
- MØL has the old address `m-l` and Múr has `m-r`. The names are equal, so these artists are used too.

The other 47 acts are new. `Details`, `Elder`, `Kong`, `Pancho` and `THANK` can later meet another band with the same name.

## Questions for the owner

1. May the operation accept "UK" as the name of the country? Without it this request cannot be sent, see above.
2. The town. The address and the sentence say Moreton-in-Marsh, so the request has it. The site also says that the farm
   (Todenham Manor Farm) is about four miles from that town. Is `Moreton-in-Marsh` right for the catalogue?

## Proof

The refusal `evidenceCountry`, the complete operation with "(United Kingdom)" added to the passage only in the test, the
first check, a repeat, a later check with three times as many acts and 25 changed copies of the pages ran on 25 December
2026 on a disposable database. Each program alone also had to react to 16 sentences and to a heading of
an earlier year. The pages were saved with ordinary requests. `robots.txt` allows them. No request went to the live
service except for reading public pages.
