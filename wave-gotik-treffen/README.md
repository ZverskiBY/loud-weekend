# Wave-Gotik-Treffen 2027, Germany

14–17 May 2027, Leipzig, 95 acts. Read on 24 December 2026. `robots.txt` forbids only the forum, the pictures and
`/cgi-bin/`. The recipe reads none of them.

## What the recipe reads

| Page | Parser | Verifier |
| --- | --- | --- |
| `https://www.wave-gotik-treffen.de/info/info.php` | "Das 34. Wave-Gotik-Treffen 2027 findet vom 14. Mai - 17. Mai 2027 in Leipzig statt." | has to agree with the English page |
| `/english/info/info.php` | | "The 34th Wave-Gotik-Treffen 2027 will be from 14th May 2027 until 17th May 2027 in Leipzig/Germany." |
| `/bands.php` | names in the German list | has to agree with the English list |
| `/english/bands.php` | | names in the source text of the English list |

- The lists name no year. They belong to 2027, because the archive in the menu ends with 2026 and the list changed
  after that festival (today: 21 December 2026).
- The page says how many acts the list has. Another number stops the check, so no act gets lost without notice.
- The list strikes a cancelled act out and writes no word about it. The programs leave such an act out and raise a
  warning with its name. The number may count it or not.
- The country in brackets ends a name: "Suld ( MGL ) Throat Singing & Murin Khuur Special" is stored as `Suld`. Remarks,
  days and stages behind the country are left out. So is a bracket before it: `John Stenersen`, not "(Wardruna)".
- An entry with a word like "tribute", "cover" or "revival" is left out, because the list does not say whose act it is.
- Labels without an act are left out, for example "N.N. ( D )" and "Überraschungsgast ( D )".
- The line-up is partial. The recipe only adds acts. It never removes one and never marks the bill as final.
- The two news pages (`info.php`) hold a heading and the sentence with the dates, and nothing else. Archived copies of
  2020, 2021, 2025 and 2026 look the same. Any other text or a picture there raises a warning, whatever it says.
- The usual German and English ways to cancel or move a festival raise a warning on each of the four pages, and so does
  the year 2028.
- After a warning the importer waits for a review.
- Tickets are left out. The recipe does not prove an ordinary ticket.

## Known limits

- An act without a country in brackets stops the check, because nothing else separates its name from a remark. A missing
  space before the bracket is fine. The list of 2024 had one: "Nitzer Ebb(GB)".
- A struck act holds every later check, new acts included. In April 2026 four acts were struck out. An editor first
  takes the act off the bill with a festival draft (`docs/admin-access.md`). Then a new revision of both programs sets
  `KNOWN_CANCELLATIONS` to the number of struck acts, and the checks go on. If an act is struck out before this request
  is sent, set the number at once, because nothing is published yet.
- Harmless news next to the dates also holds the checks until it is gone.
- On the two lists the programs know words, not meanings. A cancellation in unusual words only there passes unnoticed.
- The start page is not read. It only says "WGT 2027".
- The first check publishes the line-up, and that queues a playlist as for every other festival.

## Before you send it: the name EXT!ZE

The page writes `EXT!ZE`. The live catalogue has `Extize` (`artists/extize`, M'era Luna). The two addresses differ too
much for the near match of the first check, so it would create a second artist `ext-ze`. If both are the same band, add
the alias on the host first. The test ran with this alias, and the festival then shows `Extize`.

```sh
npm run artists:add-alias -- --slug=extize --alias='EXT!ZE' --actor=operator --evidence=https://www.wave-gotik-treffen.de/bands.php
```

## Names in the live catalogue

- No act nearly matches an existing address in the sense of the first check, so none holds it.
- Similar addresses of other artists: `mono` (Mono No Aware) and `white-lion` (White Lies). They are different acts.
- 6 acts have an artist with exactly this address: Alienare, Diary Of Dreams, Girls Under Glass, Heldmaschine,
  Hell Boulevard and Tanzwut. The other 88 are new.
- `Nebala featuring Christopher Juul`, `Antipole & Pedro Code`, `Eric Fish & Friends` and similar entries stay one act.

## Questions for the owner

1. May the operator add the alias `EXT!ZE` as above?
2. Each struck act needs an editor and a new revision, as above. The other way is to leave struck acts out without a
   warning. The checks then go on, but an act that is already published stays on the site as if it played. The recipe
   takes the first way. Is that right?
3. The archive of 2026 also names readers, actors and choirs, for example Dr. Mark Benecke and the Gewandhauschor. The
   list does not mark them. They will probably appear in 2027 too and then become artists. Is that fine?

## Proof

The complete operation, the first check, a repeat, 23 changed copies of the pages and two later line-ups (one with three
times as many acts) ran on a disposable database. Both programs also read the lists of 2024, 2025 and
2026 in the Internet Archive alike (168, 142 and 161 acts). The pages were saved with ordinary requests. No
request went to the live service, except reading public artist pages to compare names.
