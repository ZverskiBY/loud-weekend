// The banner of the home page and the heading of the ticket page show the days. /cs/kapely has one logo for each act.
// That page also keeps the acts of 2026 inside a comment. A document tree has no comments among its elements.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// One sentence at most. The point in "11. června" does not end it.
const PART = "(?:\\d\\.|[^.!?]){0,60}";
const STOPPED = new RegExp(
  [
    // "je zrušen", "se ruší", "rušíme", but not "vzrušující", "rušný" or "podložka"
    "(?<!\\p{L})(?:z?ruš(?!n|iv)|od(?:lož(?!te)|klád|sun|souv|volán(?!í)|volal|pad(?:á|l|ne)))",
    "přesun|přesouv|přelož|překlád|stěhuj|pos(?:un|ouv)(?!k|\\p{L}* hranic)|pozastav|pozdrž|(?<!\\p{L})vynech",
    "ne(?:koná|kona[jl]|usku|proběh|odehraj|uspořád|pořádá)|anulov|pauz(?:u|ír)",
    `(?<!\\p{L})ne(?:bud|mů|moh|lze)\\p{L}*${PART}(?:kon(?:at|án)|uskuteč|pořád(?:at|án)|proběh|odehrá)`,
    "(?:konat|uskutečnit|pořádat|proběhnout) (?:se )?ne(?:bud|mů|moh)",
    "(?:metalfest|festival|ročník)(?: open air| v roce| \\d{4}| letos| bohužel)* nebude(?! (?:chybět|jen|nikdo))",
    "(?:nebude|žádný) (?:metalfest|festival|ročník)(?!\\p{L})|na neurčito|o rok později|až za rok|stornov",
    "(?:nov|změn|jin|náhradn|pozděj)\\p{L}* (?:termín|dat(?:um|a|u)(?!\\p{L})|míst\\p{L}* konání)",
    "(?:termín|datum)\\p{L}* (?:\\S+ ){0,3}z?měn|mění\\p{L}* (?:se )?(?:termín|datum|místo)",
    // The next year: "uvidíme se v roce 2028"
    "(?<!\\d)2028(?!\\d)|cancel|postpon|reschedul|called off|moved to|new dates?(?!\\p{L})",
    `(?:not|n['’]t)${PART}(?:tak(?:e|ing) place|go(?:ing)? ahead|be held)`,
  ].join("|"),
  "iu",
);
// These words show a placeholder wherever they stand: "Headliner TBA", "Kapela bude oznámena"
const LATER =
  "tb[acd]|t b [acd]|to be (?:announced|confirmed)|coming soon|brzy|" +
  "(?:headliner|oznám|odhal|upřesn|zveřejn|dopln|připravuj)\\p{L}*";
// "Další jména v lednu", "And more"
const START =
  "(?:a )?(?:mnoho |řada )?další(?:ch)?|a více|(?:and )?(?:many )?more (?:acts|artists|bands|names)|" +
  "and more|more to come";
// A name with nothing but such words is a placeholder too: "Tajný host", "Speciální host večera"
const FILLER =
  "(?:tajn|tajemn|speciáln|překvapen|další|kapel|interpret|jmén)\\p{L}*|" +
  "hosté|mnoho|řada|secret|special|surprise|mystery|many|" +
  "(?:act|artist|band|guest|name)s?";
// HOST and MORE are also bands, so these words alone do not count.
const SMALL =
  "a|i|and|host|more|více|již|už|ještě|nov\\p{L}|jeden|jedna|večer\\p{L}*|pátek|sobota|neděle";
const PLACEHOLDER = new RegExp(
  `(?:^| )(?:${LATER})(?: |$)|^(?:${START})(?: |$)|` +
    `^(?=(?:.* )?(?:${FILLER})(?: |$))(?:(?:${FILLER}|${SMALL})(?: |$))+$`,
  "u",
);
/** Only the letters count: "TBA 2", "T.B.A." and "Překvapení!" */
const words = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, " ")
    .trim();
const isPlaceholder = (name) => /^[?.…\s]+$/.test(name) || PLACEHOLDER.test(words(name));
const read = (node) => node.text().replace(/\s+/g, " ").trim();
const visible = ({ body }) =>
  read(
    cheerio.load(body.replace(/<!--[^]*?-->|<(script|style)\b[^]*?<\/\1>|<[^>]*>/g, " ")).root(),
  );

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Only a part of each page gets a document tree. The tree of a whole page would take most of the time. */
function part({ body }, start, end) {
  const from = body.indexOf(start);
  check(from >= 0, `A page has no ${start} any more`);
  return cheerio.load(body.slice(from, body.indexOf(end, from)));
}

/** "11.-13.06.2027" */
function readDays(text, editionYear) {
  const days = /^(\d{1,2})\.-(\d{1,2})\.(\d{2})\.(\d{4})$/.exec(text);
  check(days, "The date line changed");
  const [, first, last, month, year] = days;
  check(Number(year) === editionYear, "The date line shows another edition");
  const date = (day) => [year, month, day.padStart(2, "0")].join("-");
  return { startDate: date(first), endDate: date(last) };
}

/** Cut a country or a remark, but not "(Queen tribute)": without it the act would look like the original. */
const cleanName = (name) =>
  name.replace(/(.) [([](?![^)\]]*(?:tribute|revival|cover))[^()[\]]*[)\]]$/iu, "$1");

function readActs(html) {
  const names = html(".band-item .band-logo img")
    .toArray()
    .map((logo) => (html(logo).attr("title") ?? "").replace(/\s+/g, " ").trim());
  check(names.length && names.every(Boolean), "The logos of the acts changed");
  return [...new Set(names.map(cleanName))].filter((name) => !isPlaceholder(name));
}

function parse({ editionYear, documents }) {
  const [home, tickets, bands] = documents;
  const slides = part(home, '<section class="intro_section', "</section>");
  const banner = slides(".intro-layer").filter(
    (_, layer) => read(slides(layer).find("h2")) === "METALFEST OPEN AIR",
  );
  const [days, place] = banner
    .find("p.small-text")
    .toArray()
    .map((line) => read(slides(line)));
  // "Amfiteátr Lochotín - Plzeň"
  const city = / - (\p{Lu}\p{L}+)$/u.exec(place)?.[1];
  check(banner.length === 1 && city, "The banner of the home page changed");
  const dates = readDays(days, editionYear);
  const heading = /^\S+ - METALFEST OPEN AIR (\S+)$/.exec(
    read(part(tickets, '<h2 class="section_header', "</h2>")("h2")),
  );
  check(heading, "The heading of the ticket page changed");
  const repeated = readDays(heading[1], editionYear);
  check(JSON.stringify(dates) === JSON.stringify(repeated), "The two pages have other days");
  const title = read(part(bands, "<title>", "</title>")("title"));
  const list = part(bands, '<div class="card band-item"', "<footer");
  check(
    /^(?:Potvrzené kapely|Confirmed bands) \|/.test(title) &&
      read(list(".full_hashtag")) === `MOA${editionYear}`,
    "The page of the acts shows another edition",
  );
  const lineup = readActs(list);
  const texts = documents.map(visible);
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "metalfest-open-air",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...dates,
      city,
      // The ticket page says that more acts will follow, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city"),
        ...evidence(tickets, "startDate", "endDate", "city"),
        ...evidence(bands, "status", "lineup"),
      ],
      warnings: [...texts, ...lineup].some((text) => STOPPED.test(text)) ? [NOTICE] : [],
    },
  };
}
