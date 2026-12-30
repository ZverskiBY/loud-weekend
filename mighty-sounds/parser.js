// /rocnik/2027 describes the edition as data for search engines: its days, its town and all its acts.
// The home page states the days and the town in the line below its heading. Both have to agree.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "A name has an addition that the recipe does not know";
// Czech and English news about a cancellation, a postponement or a move. " … " is up to six other words.
const STOPPED = new RegExp(
  [
    // "je zrušen", "se ruší", "odkládáme", but not "rušný" or "vzrušující"
    "(?<!\\p{L})(?:z?ruš(?!n|iv)|od(?:lož(?!te)|klád|vol(?:án(?!í)|a[lt]|áv)|pad(?:á|l|ne)))|stornov",
    "(?<!\\p{L})(?:po|od)s(?:un(?:out|u[tlj]| termín)|ouv)|stěhuj|insolven|bankrot",
    "přesun|přesouv|přelož|překlád|pozastav|na neurčito|o rok později|(?<!\\p{L})pauz(?:a|u|ír)",
    "ne(?:koná|kona[jl]|uskuteč|proběhne|odehraj|uspořád|pořádá)",
    "(?<!\\p{L})ne(?:bud|mů|moh|lze)\\p{L}* … (?:kon(?:at|án)|uskuteč|pořád(?:at|án)|proběh)",
    "(?:mighty sounds|festival|ročník) … nebude(?!\\p{L})",
    "(?:nebude|žádn\\p{L}+) (?:mighty|festival|ročník)",
    "(?:nov|změn|jin|náhradn|pozděj)\\p{L}* (?:termín|dat(?:um|a|u)(?!\\p{L}))",
    "cancel|postpon|reschedul|called off|new (?:dates?|venue)(?!\\p{L})|mov(?:es|ed|ing) to",
    "(?:not|(?:wo|ca)n['’]t) … (?:tak(?:e|ing) place|happen|go(?:ing)? ahead|be held)",
  ]
    .join("|")
    .replaceAll(" … ", " (?:\\S+ ){0,6}"),
  "iu",
);
// An entry without a name has one of these words, or no other words than the fillers.
const OPEN =
  /(?<!\p{L})(?:tb[acd]|brzy|již|oznám\p{L}*|upřesn\p{L}*|dopln\p{L}*|announced|confirmed)(?!\p{L})/u;
const FILLERS = new Set(
  (
    "a ještě další dalších více mnoho nová nové nový tajná tajné tajný speciální překvapení host hosté jméno " +
    "jména kapela kapely kapel interpret interpreti headliner headlineři headliners act acts artist artists " +
    "band bands guest guests name names and more many come coming soon stay tuned secret special surprise " +
    "mystery show to be"
  ).split(" "),
);

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** The visible text without the club concerts of the same organizer, which stand on the home page too. */
function readText({ body }) {
  const source = body
    .replace(/<!--[^]*?-->|<\/?(?:b|em|i|strong|wbr)\b[^>]*>|&shy;/g, "")
    .replace(/<(script|style|noscript)\b[^]*?<\/\1>|<a\b[^>]*href="\/akce\/[^]*?<\/a>/g, " ")
    .replace(/<[^>]*>/g, " ");
  return cheerio.load(source, null, false).text().replace(/\s+/g, " ").trim();
}

/** The next year on a page of this edition is a hint of a postponement. */
const isStopped = (text, year) =>
  STOPPED.test(text) || text.split(/\D+/).includes(String(year + 1));

/** The data of the edition: {"@type":"MusicFestival","name":"Mighty Sounds 2027", …} */
function readFestival({ body }, year) {
  const html = cheerio.load(/<main\b[^>]*>[^]*?<\/script>/.exec(body)?.[0] ?? "");
  const data = JSON.parse(html('script[type="application/ld+json"]').text() || "{}");
  check(
    data["@type"] === "MusicFestival" && data.name === `Mighty Sounds ${year}`,
    "The page shows another edition",
  );
  return data;
}

/** "25. – 27. 6. 2027 Tábor – Czech Republic" */
function readLine({ body }, year) {
  const [tag = ""] = /<h2 class="hero-subline"[^>]*>[^]*?<\/h2>/.exec(body) ?? [];
  const line =
    /^(\d\d?)\. ?[-–] ?(\d\d?)\. ?(\d\d?)\. ?(\d{4}),? (\p{Lu}[\p{L} -]*\p{L}) [-–] /u.exec(
      cheerio.load(tag, null, false).text().replace(/\s+/g, " "),
    );
  check(line, "The date line changed");
  const [, first, last, month, shown, city] = line;
  check(Number(shown) === year, "The date line shows another edition");
  const date = (day) => [shown, month.padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { startDate: date(first), endDate: date(last), city };
}

/** Cut a country or the kind of a set in brackets. Every other remark stays a part of the name. */
function cleanName(name) {
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(name) ?? [];
  // "(TBC)" is no country.
  const isCountry = remark.split(/[ ,/&-]+/).every((code) => /^(?!TB)[A-Z]{2,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|acoustic|solo)$/i.test(remark);
  if (act && (isCountry || isSet)) return cleanName(act);
  return name.replace(/ [-–] (?:an? )?tribute to .*$/i, "");
}
/** "Queen (tribute)" is a name of its own. "Queen – 50 years" and "Queen, Kiss" are none: a person has to look. */
const isUnclear = (name) =>
  (/[([+|:]|, | [-–—/]/.test(name) || /(?<!\p{L})(?:performing|plays|annivers)/iu.test(name)) &&
  !/tribute|revival|cover/i.test(name);

function isAct(name) {
  const label = name.toLowerCase().replace(/(?<!\p{L})(\p{L})\.(?=\p{L}(?!\p{L}))/gu, "$1");
  const words = label.match(/\p{L}+/gu) ?? [];
  if (!words.length) return /\d/.test(label);
  return !OPEN.test(label) && words.some((word) => !FILLERS.has(word));
}

function parse({ editionYear, documents }) {
  const [entry, home] = documents;
  const {
    startDate,
    endDate,
    location,
    eventStatus = "EventScheduled",
    performer,
  } = readFestival(entry, editionYear);
  const facts = readLine(home, editionYear);
  check(
    startDate === facts.startDate &&
      endDate === facts.endDate &&
      location.address.split(",")[0] === facts.city,
    "The two pages differ",
  );
  const names = performer.map((act) => cleanName(act.name.replace(/\s+/g, " ").trim()));
  const lineup = [...new Set(names)].filter(isAct);
  check(lineup.length, "The page has no acts");
  // A name can say "zrušeno" too, and the data have the names of all pages.
  const stopped =
    !eventStatus.endsWith("EventScheduled") ||
    [readText(entry), readText(home), ...names].some((text) => isStopped(text, editionYear));
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "mighty-sounds",
      sourceUrl: entry.url,
      fetchedAt: entry.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The organizer adds three bands at a time, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city"),
        ...evidence(entry, "status", "lineup"),
      ],
      warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    },
  };
}
