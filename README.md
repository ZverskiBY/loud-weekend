# Onboarding requests for Loud Weekend

Requests for the `onboardFestival` operation, one folder for each festival. They belong to the issues #1120 to #1124 and #1475 of
[KirDE/loud-weekend](https://github.com/KirDE/loud-weekend). This branch is not meant to be merged: the catalogue facts
come from the official pages through the review of the importer, not from a repository.

Each folder has `festival.json`, `parser.js`, `verifier.js` and a `README.md`. The readme says what is read from which
page, what proves the dates, which limits are known, and what to do before the request is sent.

Send a request as described in
[Bring a new festival online](https://github.com/KirDE/loud-weekend/blob/main/docs/festival-onboarding.md):

```sh
jq --rawfile source parser.js --rawfile verification verifier.js \
  '.recipe.recipe += { source: $source, verification: $verification }' festival.json
```

| State on 31 December 2026 | Festivals |
| --- | --- |
| Sent by the maintainer on 27 December | amphi-festival, arctangent, bospop, deichbrand-festival, fezen, hills-of-rock, ilosaarirock, kuopiorock, metalfest-open-air, nos-alive, off-festival, open-flair, paaspop, party-san, rebellion-festival, taubertal-festival, vestrock, vina-rock, wave-gotik-treffen |
| Ready | amplifire-festival, best-kept-secret, durbuy-rock-festival, mighty-sounds, openair-st-gallen, release-athens, szene-openair |
| Waits for at least 20 announced acts | cabaret-vert |
| Waits for a proof of the country | ruhrpott-rodeo |

The official pages were read between 24 and 31 December 2026; the readme of each folder has the day. The saved copies
used for the tests are not part of this branch.
