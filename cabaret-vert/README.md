# Cabaret Vert 2027, France

19–22 August 2027, Charleville-Mézières, eight acts. Read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://cabaretvert.com/` | days, year and town from the countdown, the same days in the page title | days and year from the running banner, year and town from the page description |
| `/programmation/` | the same days in the page title, names from the text of the cards | days from the day filter, names from the titles of the links |

What proves the dates: "Les 19.20.21.22 Août 2027" (countdown), "Le festival revient du 19 au 22 août 2027" (banner) and
the filter "Jeu. 19 août, Ven. 20 août, Sam. 21 août, Dim. 22 août". The filter has no year, but its weekdays fit 2027.
The title of `/programmation/` also has the days and the year.

**The programme page still carries parts of 2025.** Its description says "Retrouvez toute la programmation du Cabaret
Vert 2025 !". The addresses of the day filter are `jeu-14-aout` to `dim-17-aout`, which are the days of 2025, and only
their labels show 2027. So the day on a card does not prove the year of an act. If an act of an earlier edition stays on
the page or comes back, both programs accept it without a warning. Today this is not the case: the eight acts are also
the "Premiers noms" on the home page for 2027.

- Each act needs a day of the festival, for example "Sam. 21 août". Another day stops the check, and an act without a
  day holds it for a review. This does not find an old act, see above. The days and the genres are not stored.
- The line-up is partial. The site says "la suite de la prog 2027 arrive bientôt". The recipe only adds acts. It never
  removes one and never marks the bill as final.
- `lineupPage` is `full`: `/programmation/` is the page of the organizer for the complete bill. Today it has the same
  eight names as the home page.
- The usual French and English words for a cancellation, a postponement or a move raise a warning on both pages, for
  example "annuler", "reporter", "report de l’édition", "n’aura pas lieu" or "nouvelle date". Accents, capitals, soft
  hyphens and HTML entities make no difference. The importer then waits for a review. One cancelled act has the same
  effect.
- Old blocks stay in the source as comments. Both programs skip them.
- Tickets are left out. The recipe does not prove an ordinary ticket.

## Names

- Only harmless remarks are cut: a country such as "(UK)", "(LIVE)" and "(DJ SET)".
- **A remark about a tribute or a cover band stays in the name**, for example `METALLICA (TRIBUTE SHOW)`. The page does
  not say whether the words before it are the band or the original artist.
- Any other remark after a dash or in brackets holds the check for a review, because it can hide a tribute:
  "METALLICA (PAR SAMM)". The recipe then needs a revision.
- Placeholders such as "ARTISTE À VENIR", "À ANNONCER" and "ET BIEN D’AUTRES" are left out.
- The site writes every name in capitals. An artist that the catalogue knows keeps its spelling. A new one is stored
  as written, for example `LOLA YOUNG`.
- **Near names** (compared with the 1,243 artist addresses of the live catalogue on 24 December 2026): one. `ANGÈLE`
  is already there at the address `ang-le`, and the present rule gives `angele`. The stored name is the same, so the
  importer takes the known artist. This does not hold the first check, and the test has this case. Exactly the same
  address: Fontaines D.C. and Electric Callboy.

## Known limits

- The page shows at most 100 acts at once. The button "Load More" gets the rest with a script, and the recipe does not
  follow it. With more than 100 acts the recipe misses some until it also reads the pages of the stages, for example
  `/programmation/zanzibar/`. Nothing is removed in that case.
- A cancellation in unusual words or only in a picture raises no warning. A placeholder in unusual words would be read
  as an act. If only one of the two programs knows the wording, the check fails and nothing is published.
- The countdown and the banner are fixed places of the recipe. If the organizer removes one, the check fails, the
  published facts stay, and the recipe needs a revision.

## Questions for the owner

1. **Country.** Of the nine pages that were read, only the legal notice names France. The passage in `festival.json`
   therefore joins quotes from two official pages with […]: the title and the countdown of the home page (name, year,
   town) and "Site du festival Cabaret Vert", "la législation applicable en France" from `/mentions-legales/`.
   `evidenceUrl` is the home page. Is this enough as evidence?
2. **Profile.** Two of the eight acts are rock or metal: Fontaines D.C. ("Rock indé") and Electric Callboy ("Techno
   metal"). The first check publishes all eight and queues a playlist. Should Loud Weekend have this festival with the
   complete bill?

## Before you send it

The catalogue has French festivals, so `firstOfCountry` is left out. The alias "Le Cabaret Vert" comes from the page
description and only helps to find duplicates.

## Proof

The complete operation, the first check, a repeat, 18 changed copies of the pages and two later checks with more acts
(the last one with 103) ran on 25 December 2026 on a disposable database. So did the case of a nearly
equal name: it holds the first check, and the festival stays hidden. Both programs also read 30 notices, 31 labels of
acts and four unknown remarks in the engine of the importer. The pages were saved with ordinary requests. The live
service got only requests for public pages.
