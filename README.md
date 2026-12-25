# Onboarding requests for Loud Weekend

Requests for the `onboardFestival` operation, one folder for each festival. They belong to the issues #1120 to #1124 of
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

| State | Festivals |
| --- | --- |
| Ready | amphi-festival, bospop, cabaret-vert, deichbrand-festival, fezen, hills-of-rock, ilosaarirock, kuopiorock, nos-alive, off-festival, open-flair, paaspop, party-san, rebellion-festival, vestrock, vina-rock, wave-gotik-treffen |
| Waits for a code change, because the site names the country only as "DE", "UK" or "ČR" | taubertal-festival, arctangent, metalfest-open-air |

The official pages were read on 24 and 25 December 2026. The saved copies used for the tests are not part of this branch.
