# NOS Alive 2027, Portugal

8–10 July 2027, Algés, 28 acts. Read on 24 December 2026.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://nosalive.com/` | words for a cancellation | "regressa nos dias 8, 9 e 10 de julho ao Passeio Marítimo de Algés" in the page description |
| `/primeiro-dia/`, `/segundo-dia/`, `/terceiro-dia/` | day in the heading, name and day on each card | day and place in the page title, name on each card and in the address of the act |
| `/myles-smith-confirmado-no-palco-nos-no-dia-10-de-julho/` | "Em 2027, … do festival, que regressa ao Passeio Marítimo de Algés, de 8, 9 e10 de julho." | the days and the place in this sentence |

- **Year.** The day pages name no year. The parser takes it from the news item of 9 October 2026. The verifier takes it from
  the file name of the logo (`NA27_Logo`) on all five pages. The edition of 2026 had other days (9–11 July).
- Every card needs the day of its page. The longest word of its name has to stand in the address of the act. If the file
  name of its picture has an edition (`NA27_SITE_BANNER_…`), it has to be this one.
- Remarks in brackets, "tributo a …" and "DJ Set" are cut. "Queen (Tributo)" stops the check.
- Cards without a name are left out, such as "Mais artistas em breve", "Novos nomes em breve" and "Artista surpresa". The
  parser knows their forms. The verifier refuses a card that has only words of an announcement. If they disagree, or if
  a card has a doubtful word (`bilhete`, `cartaz`, `passatempo`), the check stops and the published facts stay.
- Acts of "Palco Comédia" and "Palco Literário" are left out, because comedians and writers are no music acts. These
  stages have no names yet.
- The line-up is partial. The recipe only adds acts. It never removes one and never marks the bill as final.
- `lineupPage` is `full`, because the three day pages together are the line-up of the site.
- The usual Portuguese words for a cancellation, a postponement or a move raise a warning, and the importer waits for a
  review. "NOS Alive’28" or "para setembro" stops the check.
- Tickets are left out.

## Known limits

- The news item is a fixed page of the recipe. If the organizer removes it or moves the festival, the check fails, the
  published facts stay, and the recipe needs a revision. The same happens with a new file name of the logo.
- One card without a day or with another name in its address stops the check until the page or the recipe is corrected.
- The day of each act is only checked. The recipe does not publish it.
- A cancellation in very unusual words or only in a picture is not noticed. News about an act that cancels also raises
  the warning.
- One of the 28 pictures (Violet Grohl) has no edition in its file name. A card of 2026 with such a picture and with the
  day 9 or 10 July would be read. The pages have none today.

## Near names

The 28 names were compared with the live catalogue on 24 December 2026. There is no near match. 22 acts have the same name
as an existing artist, apart from capital letters. `Beirut`, `Alta Avenue`, `Dream Boat`, `Trinix`, `Seu Jorge` and
`Branko` are new.

## Questions for the owner

1. **Town.** The site names only the "Passeio Marítimo de Algés". The municipality Oeiras appears just as a partner logo,
   so the request has `Algés`. For another town, change `city` in `festival.json` and both programs. For no town at all,
   remove it there.
2. **Evidence.** No single page that was read has the name, 2027, Portugal and Algés. The first two quotes of the passage
   come from the news item about sombr (`evidenceUrl`). The third one, with Algés, comes from the news item about Myles
   Smith. Is this fine?

## Proof

The complete operation, the first check, a repeat, 22 changed copies of the pages and a later check with 94 acts ran on
a disposable database on 25 December 2026. The word rules also ran with a longer list of wordings.
`robots.txt` allows these pages. They were saved with one ordinary request each. `page/news-2027.json` holds the text of
the two news items of the passage, from the public news interface of the site. The live service only got requests for
public pages.
