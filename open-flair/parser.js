// The top bar of every page states the dates and the town. /2027/artists has one card for each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// One sentence at most. The point in "4. August" does not end it.
const PART = "(?:\\d\\.|[^.!?]){0,80}";
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|ausf[aä]ll|auszufallen|ausgefallen\\b|entf[aä]ll|entfiel|gestrichen|insolven",
    "verschieb|verschob|verleg|\\bpaus(?:e\\b|ier)|ersatztermin|neue[nrs] (?:termin|datum)\\b",
    `\\bf(?:ällt|allen|iel(?:en)?)\\b${PART}\\baus\\b(?! de[mnr]\\b)`,
    `nicht statt|\\bf[ai]nd(?:e[nt])?\\b${PART}\\b(?:nicht|erst)\\b${PART}\\bstatt\\b`,
    `\\b(?:nicht|erst)\\b${PART}(?:statt(?:ge|zu)?f[aiu]nd|durch(?:ge)?führ|veranstalte[nt]\\b)`,
    `\\bdurchführung\\b${PART}\\bnicht\\b|\\b2028\\b`,
    "\\b(?:kein|no) (?!ander|other)(?:\\S+ )?(?:festival|open flair)\\b",
    "cancel|postpon|reschedul|called off|moved to|new dates?\\b",
    `(?:not|n['’]t|no longer)\\b${PART}(?:tak(?:e|ing) place|go(?:ing)? ahead|be held|happen)`,
  ].join("|"),
  "iu",
);
const ACTS = "(?:acts?|artists?|bands?|gast|gäste|guests?|headliner|künstler|namen?|names?|shows?)";
const LATER = "(?:tb[acd]|t b [acd]|n n|coming soon|demnächst|folg(?:t|en)|in kürze)";
const PLACEHOLDER = new RegExp(
  `^(?:${[
    `(?:${ACTS} |line up )?${LATER}\\b.*|headliner|stay tuned.*|wird noch .*|to be (?:announced|confirmed)`,
    `(?:ein |a )?(?:(?:geheime[rs]?|mystery|secret|special|surprise) |überraschungs)${ACTS}(?: ${LATER}.*)?`,
    `(?:(?:und|and|noch|viele|many) )*(?:mehr|more|weitere)(?: (?:${ACTS}|${LATER}|to come|soon)\\b.*)?`,
  ].join("|")})$`,
  "u",
);
/** Only the words count: "...und viele mehr", "5 weitere Acts" and "N.N." */
const isPlaceholder = (name) =>
  PLACEHOLDER.test(
    name
      .toLowerCase()
      .replace(/[^\p{L}]+/gu, " ")
      .trim(),
  );
const MONTHS =
  "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(" ");
const read = (node) => node.text().replace(/\s+/g, " ").trim();
const withoutScripts = ({ body }) => body.replace(/<script\b[^]*?<\/script>/g, "");
const plain = (page) => read(cheerio.load(withoutScripts(page).replace(/<[^>]*>/g, " ")));
/** Only a country, a way to play or a day is a remark. "Queen (Tribute)" is not Queen, so it stays whole. */
const REMARK = new RegExp(
  "(.)(?: [([](?:\\p{L}{1,3}|live|solo|akustik|acoustic|unplugged|dj[ -]?set|" +
    "(?:\\p{L}+tag|mittwoch)(?:, \\p{L}*bühne)?)[)\\]])+$",
  "iu",
);
const actName = (name) => name.replace(REMARK, "$1");

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** "04.-08. August 2027" and "Eschwege, Germany" */
function readBar(html, editionYear) {
  const days = /^(\d{2})\.-(\d{2})\. (\p{L}+) (\d{4})$/u.exec(read(html(".next-date")));
  const place = /^(\p{Lu}[\p{L} -]+), Germany$/u.exec(read(html(".next-location")));
  check(days && place, "The top bar changed");
  const [, first, last, month, year] = days;
  check(Number(year) === editionYear, "The top bar shows another edition");
  const number = String(MONTHS.indexOf(month) + 1).padStart(2, "0");
  const date = (day) => `${year}-${number}-${day}`;
  return { startDate: date(first), endDate: date(last), city: place[1] };
}

/** Only the section "Musik". The site keeps cabaret, children's shows and the rest in sections of their own. */
function readActs(html, editionYear) {
  const title = `Open Flair Festival ${editionYear}`;
  check(read(html("h1")) === title, "The artists page shows another edition");
  const names = html("h3#music")
    .nextUntil("h3")
    .find('[id^="artist-"]')
    .toArray()
    .map((card) => read(html(card).find("h5.card-title")));
  check(names.length && names.every(Boolean), "The artist cards changed");
  return [...new Set(names.map(actName))].filter((name) => !isPlaceholder(name));
}

function parse({ editionYear, documents }) {
  const [home, artists, news] = documents;
  const [homePage, artistsPage] = [home, artists].map((page) => cheerio.load(withoutScripts(page)));
  const facts = readBar(homePage, editionYear);
  const repeated = readBar(artistsPage, editionYear);
  check(JSON.stringify(facts) === JSON.stringify(repeated), "The two pages differ");
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "open-flair",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The organizer announces more acts, so the bill stays open.
      status: "partial",
      lineup: readActs(artistsPage, editionYear),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city"),
        // The verifier reads the dates in this announcement.
        ...evidence(news, "startDate", "endDate", "status"),
        ...evidence(artists, "lineup"),
      ],
      warnings: documents.some((page) => STOPPED.test(plain(page))) ? [NOTICE] : [],
    },
  };
}
