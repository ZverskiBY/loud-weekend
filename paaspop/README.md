# Paaspop 2027, Netherlands

26–28 March 2027, Schijndel, 96 acts. Read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.paaspop.nl/` | days and year from the page title | days, year and town from the texts of the menu |
| `/veelgestelde-vragen` | town from the answer about the place | days and year from the answer "Datum", town from the postal address |
| `/line-up` | year from the page title, names from the headings of the cards | year from the page description, names from the descriptions of the pictures |

What proves the dates: "Paaspop 2027 | 26, 27 & 28 maart" (title), "Kies je ticket voor 26, 27 en 28 maart 2027"
(menu) and "Datum: 26 t/m 28 maart 2027" (answers).

- Only the lists under "All" count. The 16 acts above them are the same acts a second time.
- The site shows at most 100 acts in one list. The next ones go to further lists, which are empty today. The recipe
  reads them too.
- Each act needs a day of the festival: `VR`, `ZA` or `ZO`. Another day stops the check, and an act without a day
  holds it for a review. The days and the stages are not stored.
- The line-up is partial. The page says "MANY MORE TO COME" and "En er volgt nog veel meer...". The recipe only adds
  acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`, because the menu calls this page "de volledige Paaspop line-up".
- The usual Dutch and English words for a cancellation, a postponement or a move raise a warning on each of the three
  pages, for example "annuleren", "vindt niet plaats", "afgeblazen", "stellen … uit" or "nieuwe datum". The importer
  then waits for a review. One cancelled act has the same effect.
- Tickets are left out. The recipe does not prove an ordinary ticket.

## Names

- **Tribute bands** keep their own name, and none of them becomes the original artist. Judged by the names, because the
  page does not label them: ACinDC, COLDPLACE XL, JOY DIVISION UNDERCOVER, Morgan Wallen Tribute, PINK FLOYD IN
  SYMPHONY, Rage Against The System, Sons of Roses, TRIBUTE TO THE DOORS, VÖLKERBALL, WRECKING CRUE. The test
  catalogue had the original artists.
- Only harmless remarks are cut: "Live Met Band", a country such as "(BE)", "(live)", "(DJ set)" and a description
  like "– een muzikale ode aan 50 jaar Paaspop". So "Tino Martin Live Met Band" is stored as `Tino Martin`.
- **A remark about a tribute or a cover band stays in the name**, for example `Pink Floyd (Tribute Show)`. The page does
  not say whether the words before it are the band or the original artist.
- Any other remark after a dash or in brackets holds the check for a review, because it can hide a tribute:
  "Pink Floyd – door Floyd Reloaded". The recipe then needs a revision.
- Placeholders such as "TBA", "Mystery guest", "Nog bekend te maken" and "Many more to come" are left out.
- The site writes 29 names in capitals, and a new artist is stored as written.
- **Near names** (compared with the 1,243 artist addresses of the live catalogue on 24 December 2026): none. Exactly
  the same address: Fat Dog, Floor Jansen, Getdown Services, John Coffey, Milolaathetlukken, Perturbator, Skindred,
  The Bausa, The Opposites, The Rumjacks. `Amelie Lens` is new. The catalogue has only
  `amelie-lens-pres-aura`, which is not a near name.

## Known limits

- The texts of the menu and of the answers are fixed places of the recipe. If the organizer rewrites one, the check
  fails, the published facts stay, and the recipe needs a revision.
- A cancellation in unusual words or only in a picture raises no warning. A placeholder in unusual words would be read
  as an act. If only one of the two programs knows the wording, the check fails and nothing is published.
- An act without a picture text also stops the check, because the verifier reads the names there.
- Some entries are shows or groups of acts, for example `ADF Presents: ADF Samski, Carel & ADF Antje` and
  `FRANK LAMMERS & BIG BAND SCHIJNDEL`. They are not split.

## Questions for the owner

1. **Town.** All official texts and the address "De Heikampen 5482 ZR Schijndel" say Schijndel, so the request has it.
   The municipality is Meierijstad. The site names it once, in an answer about lost property. For no town at all,
   remove `city` from `festival.json` and from both programs.
2. **Profile.** Only a part of the 96 acts is rock or metal, for example Mastodon, Skindred and Perturbator. The first
   check publishes all 96 and queues a playlist. Should Loud Weekend have this festival with the complete bill?

## Before you send it

The passage in `festival.json` consists of three quotes from `/veelgestelde-vragen`, joined with […]: the page title,
the place and "Iedereen in Nederland is verplicht […]". No single sentence there has the name, the year and the country.
The catalogue has Dutch festivals, so `firstOfCountry` is left out.

## Proof

The complete operation, the first check, a repeat, 19 changed copies of the pages and two later checks with more acts
(the last one with 296) ran on 25 December 2026 on a disposable database. Both programs also read 31
notices, 41 labels of acts and six unknown remarks in the engine of the importer. Each program needs one to
two seconds of the allowed five, also with 288 acts. The pages were saved with ordinary requests. The live service got
only requests for public pages.
