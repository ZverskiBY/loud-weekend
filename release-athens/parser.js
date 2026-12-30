// Release Athens is a series of single nights: the edition lasts from the first to the last announced one.
// /en/lineup/ has a card with the name and the night of each act, /en/ has a card for each night.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark that the recipe does not know";
// " … " stands for up to eight other words. The Greek words have no accents, as in readText.
const STOPPED = new RegExp(
  [
    "cancel|postpon|reschedul|scrapped|suspended|delayed|pushed back|further notice|hiatus|fallow|insolven",
    "call(?:ed|ing) … off\\b|\\b(?:on hold|paus(?:e|ing) the|bankrupt)",
    "\\b(?:another|different) (?:dates?|venue|location)\\b",
    "\\bmov(?:es?|ed) to (?:\\d|another|a (?:new|later|different)|(?:january|february|march|april|may|june|july|" +
      "august|september|october|november|december)\\b)",
    "(?:\\b(?:can)?not|n['’]t|no longer|unable to) … (?:tak(?:e|ing) place|go(?:ing)? ahead|happen|be back)\\b",
    "(?:\\b(?:can)?not|n['’]t|no longer|unable to) … (?:be (?:held(?! (?:li|resp))|organi[sz]ed)|(?<!the )return)\\b",
    "(?:\\bnot|n['’]t) (?:be )?(?:happening|returning|coming back)\\b",
    "\\bno (?:\\S+ )?(?:festival|edition|release athens)\\b|\\bskip(?:s|ping)? (?:20|this|a year)",
    "\\btak(?:es?|ing) an? (?:\\S*year )?(?:year off|break)\\b(?! from)",
    "ακυρ|αναβαλλ|αναβολ|αναβληθ|αναστελλ|αναστολη|ματαιω[νθσ]|μετατιθ|μεταφερ(?:εται|ονται|θηκ)",
    "δεν? (?:θα )?(?:γινει|διεξα(?:χθ|γεται)|πραγματοποι(?:ηθ|ειται)|διοργανωθ|λαβει χωρα)",
  ]
    .join("|")
    .replaceAll(" … ", " (?:\\S+ ){0,8}?"),
  "iu",
);
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
// A name with a word like OPEN, or of FILLERS alone, is no act: "Headliner TBA", "More acts coming soon".
const OPEN = /^(?:tb[acd]|headliners?|announced|unannounced|placeholder)$/;
const FILLERS = new Set(
  (
    "act acts and another artist artists band bands be come coming confirmed date dates day dj friday guest " +
    "guests line lineup many more mystery name names new night other others saturday secret set show soon special " +
    "stage stay sunday support surprise to tuned up very"
  ).split(" "),
);
/** The text of a node without invisible characters. */
const read = (node) =>
  node
    .text()
    .replace(/[\u00ad\u200b]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function check(condition, message) {
  if (!condition) throw new Error(message);
}

// Scripts and pictures are most of a page and take time.
const load = ({ body }) =>
  cheerio.load(body.replace(/<(script|style|svg|noscript)\b[^]*?<\/\1>|<img\b[^>]*>/g, ""));

/** The visible text with the descriptions of the page and its pictures, without accents. */
function readText({ body }) {
  const source = body
    .replace(/<(script|style|svg|noscript)\b[^]*?<\/\1>|<!--[^]*?-->/g, " ")
    .replace(/<[^>]* (?:alt|content)="([^"]*)"[^>]*>/g, " $1 ")
    .replace(/<\/?(?:b|em|i|span|strong|wbr)\b[^>]*>/g, "")
    .replace(/<[^>]*>/g, " ");
  return read(cheerio.load(source, null, false).root())
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}
/** The next year on a page of this edition hints at a postponement. */
function isStopped(page, editionYear) {
  const text = readText(page);
  return STOPPED.test(text) || new RegExp(`\\b${editionYear + 1}\\b`).test(text);
}

/** The days of a page from the first to the last one, for example ["2027-06-01", "2027-07-24"]. */
function readRange(nights, editionYear) {
  const days = [...nights].sort();
  check(days.length, "The page has no nights");
  check(
    days.every((day) => day.startsWith(`${editionYear}-`)),
    "A night belongs to another edition",
  );
  return [days[0], days[days.length - 1]];
}

/** "Tuesday 1 June 2027" */
function readNight(text) {
  const [, day, month, year] = /^\p{L}+ (\d{1,2}) (\p{L}+) (\d{4})$/u.exec(text) ?? [];
  const number = MONTHS.indexOf(month?.toLowerCase().slice(0, 3)) + 1;
  check(number, "The date of a night changed");
  return [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
}

const GUESTS =
  / (?:[+&]|and|plus|with) (?:(?:more|special|surprise|very) )*(?:guests?|more|others|support|tb[acd])$/i;
/** Cut a country, the kind of a set and " + Special Guests". "Queen (Tribute)" stays a name of its own. */
function cleanName(label) {
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(label) ?? [];
  const isCountry = remark.split(/ ?[,/&-] ?/).every((code) => /^[A-Z]{2,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|acoustic|solo)$/i.test(remark);
  if (act && (isCountry || isSet)) return cleanName(act);
  const name = label
    .replace(/ [-–] (?:an? )?tribute to .*$/i, "")
    .replace(GUESTS, "")
    .replace(/ dj[ -]?set$/i, "");
  return name === label ? name : cleanName(name);
}
const isUnclear = (name) => / [-–—|] |.[([](?![^)\]]*(?:tribute|cover))[^)\]]*[)\]]$/i.test(name);

/** A name needs a letter or a digit. The catalogue has no address for any other one. */
function isAct(name) {
  const words =
    name
      .toLowerCase()
      .replaceAll(".", "")
      .match(/[\p{L}\p{N}]+/gu) ?? [];
  const text = words.filter((word) => !/^\d+$/.test(word));
  if (!text.length) return words.length > 0;
  return !text.some((word) => OPEN.test(word)) && !text.every((word) => FILLERS.has(word));
}

/** "Boy Harsher" above "01.06.2027". The last card, "More acts coming soon", is no link. */
function readCards(html) {
  return html("a.ribbon-caption-title")
    .toArray()
    .map((link) => {
      const card = html(link).children("span").first();
      const night = card.find(".title-date").remove();
      const [, day, month, year] = /^(\d\d)\.(\d\d)\.(\d{4})$/.exec(read(night)) ?? [];
      check(year, "An act has no night");
      return { name: cleanName(read(card)), night: [year, month, day].join("-") };
    });
}

function parse({ editionYear, documents }) {
  const [entry, home] = documents;
  const [lineupPage, homePage] = documents.map(load);
  const title = read(lineupPage("head > title"));
  check(
    title.startsWith(`Lineup ${editionYear} `) && title.endsWith("Release Athens"),
    "The page title shows another edition",
  );
  const cards = readCards(lineupPage);
  const range = readRange(
    cards.map(({ night }) => night),
    editionYear,
  );
  const nights = homePage(".line-up-section .card-date")
    .toArray()
    .map((date) => readNight(read(homePage(date))));
  check(
    JSON.stringify(range) === JSON.stringify(readRange(nights, editionYear)),
    "The two pages have another first or last night",
  );
  const names = cards.map(({ name }) => name);
  const lineup = [...new Set(names)].filter(isAct);
  check(lineup.length && names.every(Boolean), "The cards of the acts changed");
  const stopped = documents.some((page) => isStopped(page, editionYear));
  const evidence = ({ url, observedAt }, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: url, observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "release-athens",
      sourceUrl: entry.url,
      fetchedAt: entry.observedAt,
      observedEditionYears: [editionYear],
      startDate: range[0],
      endDate: range[1],
      // The home page announces new dates and more artists, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(entry, "startDate", "endDate", "status", "lineup"),
        ...evidence(home, "startDate", "endDate"),
      ],
      warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    },
  };
}
