# Durbuy Rock Festival 2027, Belgium

28–29 May 2027, Bomal-sur-Ourthe, 9 acts. Read on 30 December 2026 and again on 31 December, unchanged. The festival
has its own issue, #1475, so the size rule of #1121 does not apply.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.durbuyrock.be/infos/` | village from the first sentence, days from the prices | village from the postal address, days with their weekdays |
| `/programmation/` | days and year from the headings, acts from the cells of the timetable | the same from the plain text, and each weekday has to fit the year |
| `/wp-json/wp/v2/posts?…` | names in bold capitals that the title or a list repeats | names in capitals of the title or of a list that are bold too |

- **Dates.** The programme says "Vendredi 28 MAI 2027" and "Samedi 29 MAI 2027". `/infos/` has a price for "Vendredi 28
  mai" and "Samedi 29 mai". The home page says "30ème édition : 28 & 29 MAI 2027".
- **Acts.** Today all 22 slots of the programme say "TBA". The organizer announces the acts in its news. The last
  address is the official list of these news as JSON, the same articles as on `/accueil/news/`. One request replaces a
  request for each article. It asks for the category "News" since 1 August 2026.
- A name counts only if it stands in bold capitals **and** in the title of its article or in a list such as "Quatre
  nouveaux noms viennent enrichir le line-up : …". So "QUEENS OF THE STONE AGE", which one article only mentions, is
  not an act.
- The names of a list may stand in one bold text, in several ones or on several lines. "ALPHA ET BETA" in capitals can
  be one band or two, so the check waits for a review.
- As soon as a slot has a name instead of "TBA", the recipe adds it. A name that the news already had stays one act.
- **Order.** The oldest article comes first, so AMARANTHE and STRATOVARIUS, the two headliners, open the list. New names
  from the programme follow in its order. The importer adds acts at the end and does not sort the others again.
- **Tremplin.** The names of articles that mention this competition are left out, with its bands and the two acts that
  support it (GET THE SHOT, DIDIER SUPER). So are the names of an article with another year in its title. A slot with
  the word "Tremplin" is left out too. A winner is added when the programme shows the name without this word.
- The line-up is partial. The recipe only adds acts. It never removes one and never marks the bill as final.
- `lineupPage` is `excerpt`, because the news do not name every act yet. See Cancer Bats below.
- **Cancellation.** Both programs search the two whole pages, also outside the text, and the news for usual French and
  English words ("annulé", "reporté", "postposé", "n’aura pas lieu") and for the year 2028. The check then waits for a
  review. The programs search in two different ways. If only one of them finds something, the check fails. The
  published facts stay in both cases.
- **Remarks.** A country ("FR") or the kind of a set ("live") is cut. "QUEEN TRIBUTE" keeps its whole name. With
  any other addition the check waits for a review: another remark in brackets, "+", "STRATOVARIUS – 30 ans de VISIONS".
- Tickets are left out. The recipe does not prove an ordinary ticket.

`robots.txt` closes only `/wp-admin/`. The JSON list has the header `X-Robots-Tag: noindex`, as in every WordPress. It
asks search engines not to show the address and does not forbid reading it.

## Why the recipe does not start at the home page

The site uses the plugin qTranslate-XT 3.6.2. By default it sends a visitor of the home page to the language of the
browser. The importer prefers English and follows no redirect. This was tried on 31 December 2026 with a request that
prefers English: the home page answers 302 to `/en/`. The three addresses of the recipe answer 200 in French.

## Known limits

- **Cancer Bats** is only a picture at the top of the home page (`header-Cancer-Bats.png`). No text of the pages that
  were read names this band, so the recipe does not have it. It follows with its article or its slot.
- **Fabio Lione.** The article about Stratovarius also says that this singer will celebrate 30 years of "Legendary
  Tales". His name is not in capitals there, and it is not clear whether he has a slot of his own. The recipe leaves
  him out. The catalogue has `fabio-lione-s-dawn-of-victory`.
- **Filled slots.** Nobody has seen one for 2027. A band page of 2026 has the title "BUKOWSKI (FR)", so the test uses
  this form. If a slot gets a name only as a picture, it stays open for the recipe.
- An article about another event with its name in bold capitals in the title and in the text would add this name as an
  act. Usual words such as "TICKETS", "SOLD OUT" or "BONNE ANNÉE" are left out.
- "ALPHA, BETA & GAMMA" would become ALPHA and one act "BETA & GAMMA". The site wrote "et" until now.
- Two lines in one slot of the programme would become one name. Today each slot has one line.
- A name that is not in capitals ("Soilwork") is not read from the news. It follows with its slot.
- If `/infos/` loses the prices with the days, the checks fail. The published facts stay.
- **Words.** The programs know many usual sentences, but not every one. A cancellation in other words or only in a
  picture is not found. A harmless sentence with such a word, or with 2028, holds the check.

## Names

Compared with the 2,286 public artist addresses of the live catalogue. No act nearly matches another artist, so none
holds the first check.

- AMARANTHE, STRATOVARIUS, ORDEN OGAN, TRUCKFIGHTERS, CONJURER, WYATT E and MONDO GENERATOR have the same address in the
  catalogue and keep their spelling there, for example "Wyatt E.".
- SIDILARSEN and DELAIN are new and are stored as the site writes them, in capitals.

## Question for the owner

It does not block the request. The postal address on `/infos/` says "B-6941 Bomal-sur-Ourthe", a village near the
medieval town of Durbuy. The request uses the village, as the official page writes it. Do you want "Durbuy" instead?
Then `city` has to change in `festival.json` and in both programs.

## Before you send it

- The passage of the request joins two pages: "30ème édition : 28 & 29 MAI 2027" is on the home page, the sentence about
  the place is on `/infos/`.
- The first check publishes the line-up, and that queues a playlist as for every other festival.

## Proof

The complete operation, the first check, a repeat, 23 changed copies of the pages and a later check with six times as
many acts ran on 31 December 2026 on a disposable database. Both programs also ran with 27 usual sentences about a
cancellation and with 9 harmless ones. With 54 acts each program needed about two seconds, start of the engine
included, of the allowed five. The pages were saved with ordinary requests, ten in all. A second reviewer read the pages
once more and changed the programs and the tests. The live service got only a request for one public artist page.
