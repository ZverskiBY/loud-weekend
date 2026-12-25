// Reads what a visitor sees: the days and the town on the home page, the names on the cards of the full list.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const STOPPED = new RegExp(
  [
    // "elhalasztjuk", "el kell halasztanunk", "törölve", but not "törölköző"
    "elmarad(?!hatatlan)|kimarad|halaszt(?!hatatlan)|töröl(?!köz)|törlés|lemond|lefúj|elnapol|eltol|csúsz(?:ik|tat)",
    // "le kell mondanunk", "fújtuk le", "el fog maradni"
    "(?<!\\p{L})le (?:\\S+ ){1,3}(?:mond|fúj)|(?:mond|fúj)\\p{L}* le(?!\\p{L})",
    "(?<!\\p{L})el (?:\\S+ ){1,3}(?:marad|napol(?!aj)|tol)|leállít|felfüggeszt",
    "(?<!\\p{L})át(?: \\S+){0,2} ?(?:helyez|ütemez|tes?sz|tett|tenn|rak|kerül)",
    "(?:helyez|ütemez|tes?sz|tett|rak)\\p{L}* át(?!\\p{L})|(?:megtart|megrendez)\\p{L}* (?:\\S+ ){0,2}nem(?!\\p{L})",
    "(?<!\\p{L})nem (?:\\S+ ){0,3}(?:(?:meg)?(?:rendez(?!vény|ő)|valós[uí])|megtart|jön létre|kerül sor)",
    "(?<!\\p{L})nem tart\\p{L}* meg|(?:nem lesz|nincs) (?:\\S+ ){0,2}(?:fezen|fesztivál)",
    "(?:fezen|fesztivál)(?: \\d{4}| idén| sajnos)* nem lesz|szünetel|szünetet tart|meghiúsul|megszűn|kihagyj",
    "(?:új|más|másik|későbbi|módosult|változott) (?:időpont|dátum)|későbbre|új helyszín(?:re|en)",
    "(?:időpont|dátum)(?:ja )?(?:megvált|módos|vált)|megváltoz\\p{L}* (?:\\S+ ){0,2}(?:időpont|dátum)",
    // The next year: "2028-ban találkozunk"
    "(?<!\\d)2028(?!\\d)|cancel|postpon|reschedul|called off|moved to|new dates?(?!\\p{L})",
    "(?:not|n['’]t)(?: \\S+){0,3} (?:tak(?:e|ing) place|go(?:ing)? ahead|be held)",
  ].join("|"),
  "iu",
);
// These words show a placeholder wherever they stand: "Headliner - hamarosan"
const LATER =
  "tb[acd]|t b [acd]|to be (?:announced|confirmed)|coming soon|hamarosan|nemsokára|később|" +
  "(?:headliner|bejelent)\\p{L}*|(?:egyeztetés|szervezés) alatt";
// "További nevek januárban", "És még többen"
const START =
  "(?:és )?(?:további|újabb|még több|még többen|még sokan)|(?:and )?(?:many )?more (?:acts|artists|bands|names)|" +
  "and more|more to come";
// A name with nothing but such words is a placeholder too: "Meglepetés!", "Titkos fellépő"
const FILLER =
  "(?:titkos|meglepetés|sztárvendég|vendég|fellépő|előadó|zenekar|további|újabb|érkez)\\p{L}*|" +
  "név|nevek|sokan|mások|jön|jönnek|secret|special|surprise|mystery|many|" +
  "(?:act|artist|band|guest|name)s?";
const SMALL = "a|az|és|egy|is|még|több|sok|más|új|and|more";
const PLACEHOLDER = new RegExp(
  `(?:^| )(?:${LATER})(?: |$)|^(?:${START})(?: |$)|` +
    `^(?=(?:.* )?(?:${FILLER})(?: |$))(?:(?:${FILLER}|${SMALL})(?: |$))+$`,
  "u",
);
/** Only the letters count: "TBA 2", "T.B.A." and "Meglepetés!" */
const words = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, " ")
    .trim();
const isPlaceholder = (name) => /^[?.…\s]+$/.test(name) || PLACEHOLDER.test(words(name));
const MONTHS =
  "január február március április május június július augusztus szeptember október november december";
const read = (node) => node.text().replace(/\s+/g, " ").trim();
const visible = ({ body }) =>
  read(cheerio.load(body.replace(/<(script|style|svg)\b[^]*?<\/\1>|<[^>]*>/g, " ")).root());

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Only a part of each page gets a document tree. The tree of a whole page would take most of the time. */
function part({ body }, start, end) {
  const from = body.indexOf(start);
  check(from >= 0, `A page has no ${start} any more`);
  return cheerio.load(body.slice(from, body.indexOf(end, from)));
}

/** "2027. június 17-19." above "FEZEN 2027 - First Field, Székesfehérvár" */
function readHome(page, editionYear) {
  const html = part(page, "<main", "</header>");
  const line = read(html("main > header p").first());
  const days = /^(\d{4})\. (\p{L}+) (\d{1,2})-(\d{1,2})\.$/u.exec(line);
  const title = /^FEZEN (\d{4}) - [^,]+, (\p{Lu}\p{L}+)$/u.exec(read(html("h1")));
  check(days && title, "The top of the home page changed");
  const [, year, month, first, last] = days;
  const number = MONTHS.split(" ").indexOf(month) + 1;
  check(number, "The name of the month changed");
  check(Number(year) === editionYear && title[1] === year, "The home page shows another edition");
  const date = (day) => [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { line, facts: { startDate: date(first), endDate: date(last), city: title[2] } };
}

/** Cut a country or a remark, but not "(Queen tribute)": without it the act would look like the original. */
const cleanName = (name) =>
  name.replace(/(.) [([](?![^)\]]*(?:tribute|revival|emlék|cover))[^()[\]]*[)\]]$/iu, "$1");

function readActs(page, editionYear) {
  const html = part(page, "<main", "<footer");
  const label = read(html("main > header p").first());
  check(label === `Fellépők ${editionYear}`, "The list of the acts shows another edition");
  const acts = html("[data-lineup-grid] [data-artist]")
    .toArray()
    .map((card) => ({
      name: cleanName(read(html(card).find('a[href*="/lineup/"]'))),
      days: html(card).attr("data-days"),
    }))
    .filter(({ name }) => !isPlaceholder(name));
  check(acts.length && acts.every(({ name }) => name), "The cards of the acts changed");
  check(
    acts.every(({ days }) => /\d/.test(days)),
    "An act has no day",
  );
  return [...new Set(acts.map(({ name }) => name))];
}

function parse({ editionYear, documents }) {
  const [home, acts] = documents;
  const texts = documents.map(visible);
  const { line, facts } = readHome(home, editionYear);
  check(
    texts.every((text) => text.includes(`, ${facts.city} ${line} `)),
    "The bottom of a page names other days",
  );
  const lineup = readActs(acts, editionYear);
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "fezen",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The page says that new names come every week, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city"),
        ...evidence(acts, "startDate", "endDate", "city", "status", "lineup"),
      ],
      warnings: [...texts, ...lineup].some((text) => STOPPED.test(text)) ? [NOTICE] : [],
    },
  };
}
