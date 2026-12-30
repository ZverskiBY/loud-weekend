// /program/list: the days from the page title, the year from the title for sharing, a card with the name and
// the day of each act. /faq: the days and the town from the answer to "Time and place". /: only the news, because
// a cancellation would stand there first.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark that the recipe does not know";
// " … " stands for up to eight other words.
const STOPPED = new RegExp(
  [
    "cancel|postpon|reschedul|scrapped|suspended|delayed|pushed back|further notice|hiatus|fallow|insolven",
    "call(?:ed|ing) … off\\b|\\b(?:on hold|paus(?:e|ing) the|bankrupt)",
    "\\b(?:new|another|different) (?:dates?|venue|location)\\b",
    "\\bmov(?:es?|ed) to (?:\\d|another|a (?:new|later|different)|(?:january|february|march|april|may|june|july|" +
      "august|september|october|november|december)\\b)",
    "(?:\\b(?:can)?not|n['’]t|no longer|unable to) … (?:tak(?:e|ing) place|go(?:ing)? ahead|happen|be back)\\b",
    "(?:\\b(?:can)?not|n['’]t|no longer|unable to) … (?:be (?:held(?! (?:li|resp))|organi[sz]ed)|(?<!the )return)\\b",
    "(?:\\bnot|n['’]t) (?:be )?(?:happening|returning|coming back)\\b",
    "\\bno (?:\\S+ )?(?:festival|edition|best kept secret)\\b|\\bskip(?:s|ping)? (?:20|this|a year)",
    "\\btak(?:es?|ing) an? (?:\\S*year )?(?:year off|break)\\b(?! from)",
    "annule|afgelast|afgeblazen|uitgesteld|uitstel|(?:verplaatst|verhuist) naar|nieuwe datum|\\bjaar over\\b",
    "\\bniet … (?:door(?:gaan)?|plaats(?:vinden)?)\\b|\\bgeen (?:\\S+ )?editie",
  ]
    .join("|")
    .replaceAll(" … ", " (?:\\S+ ){0,8}?"),
  "iu",
);
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const DAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
// A name with a word like OPEN, or of FILLERS alone, is no act: "Headliner TBA", "Many more to come".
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
  cheerio.load(body.replace(/<(script|style|svg|template)\b[^]*?<\/\1>|<img\b[^>]*>/g, ""));

/** The visible text with the descriptions of the page and its pictures. The next year hints at a postponement. */
function isStopped({ body }, editionYear) {
  const source = body
    .replace(/<(script|style|svg|template)\b[^]*?<\/\1>|<!--[^]*?-->/g, " ")
    .replace(/<[^>]* (?:alt|content)="([^"]*)"[^>]*>/g, " $1 ")
    .replace(/<\/?(?:b|em|i|span|strong|wbr)\b[^>]*>/g, "")
    .replace(/<[^>]*>/g, " ");
  const text = read(cheerio.load(source, null, false).root());
  return STOPPED.test(text) || new RegExp(`\\b${editionYear + 1}\\b`).test(text);
}

function readDays(year, month, first, last) {
  const number = String(MONTHS.indexOf(month.toLowerCase().slice(0, 3)) + 1).padStart(2, "0");
  const [startDate, endDate] = [first, last].map(
    (day) => `${year}-${number}-${day.padStart(2, "0")}`,
  );
  return { startDate, endDate };
}

/** "Line-up - List • Best Kept Secret • JUNE 11-12-13", and the title "2027" for sharing. */
function readTitle(html, editionYear) {
  const line = /• Best Kept Secret • (\p{L}+) (\d{1,2})-(?:\d{1,2}-)?(\d{1,2})$/u.exec(
    read(html("head > title")),
  );
  check(line, "The page title changed");
  const year = html('meta[property="og:title"]').attr("content");
  check(year === String(editionYear), "The programme belongs to another edition");
  const [, month, first, last] = line;
  return readDays(year, month, first, last);
}

/** "Best Kept Secret returns 11, 12, & 13 June 2027 at Beekse Bergen, Hilvarenbeek." */
function readAnswer(html) {
  const line =
    /Best Kept Secret returns (\d{1,2}),[\d, ]*& (\d{1,2}) (\p{L}+) (\d{4}) at Beekse Bergen, (\p{Lu}[\p{L}-]+)\./u;
  const answer = line.exec(read(html("main")));
  check(answer, "The answer to the time and the place changed");
  const [, first, last, month, year, city] = answer;
  return { city, ...readDays(year, month, first, last) };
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

/** A name needs a letter or a digit. The catalogue has no address for any other one, such as "@". */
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

function readActs(html, { startDate, endDate }) {
  const first = new Date(startDate).getUTCDay();
  const length = (Date.parse(endDate) - Date.parse(startDate)) / 86400000;
  const names = html(".act-list__item")
    .toArray()
    .map((card) => {
      const days = html(card).find(".act-performance__day").toArray();
      const offsets = days.map((day) => (DAYS.indexOf(read(html(day))) - first + 7) % 7);
      check(offsets.length && offsets.every((day) => day <= length), "An act plays on another day");
      return cleanName(read(html(card).find(".act__title")));
    });
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && names.every(Boolean), "The cards of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [entry, faq] = documents;
  const [programme, answers] = [entry, faq].map(load);
  const days = readTitle(programme, editionYear);
  const { city, ...repeated } = readAnswer(answers);
  check(JSON.stringify(days) === JSON.stringify(repeated), "The two pages have other days");
  const lineup = readActs(programme, days);
  const stopped = documents.some((page) => isStopped(page, editionYear));
  const evidence = ({ url, observedAt }, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: url, observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "best-kept-secret",
      sourceUrl: entry.url,
      fetchedAt: entry.observedAt,
      observedEditionYears: [editionYear],
      ...days,
      city,
      // The last card says "Many more to come", so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(entry, "startDate", "endDate", "status", "lineup"),
        ...evidence(faq, "startDate", "endDate", "city"),
      ],
      warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    },
  };
}
