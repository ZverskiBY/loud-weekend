// The titles of the English and the Bulgarian home page have the days. The English page has one card for
// each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark in brackets that the recipe does not know";
const STOPPED = [
  // "called the festival off", "has been moved to 2028", "won't be taking place", "there will be no festival"
  /cancel|postpon|reschedul|scrapped|suspended|delayed|pushed back|put off|further notice|hiatus|fallow year/i,
  /\bcall(?:ed|ing)? (?:\S+ ){0,3}off\b|\bmov(?:es?|ed) (?:\S+ ){0,3}(?:to|from)\b|\b(?:is|are|['’]re) moving\b/i,
  /\b(?:new|another|different|later) (?:dates?|venue|location)\b|\bchange of (?:dates?|venue|location)\b/i,
  /\b(?:is|be) no (?:\S+ )?(?:festival|edition|hills of rock)|\bno (?:festival|edition|hills of rock) (?:in|this|20)/i,
  /\bskip(?:s|ping)? (?:a year|this (?:year|summer)|20)|\btak(?:es?|ing) (?:a|this) (?:break|year)\b/i,
  /(?:not|n['’]t|no longer|unable to)\b[^.!?]{0,60}\b(?:tak(?:e|ing) place|go(?:ing)? ahead|happen|proceed)/i,
  /(?:not|n['’]t|no longer|unable to)\b[^.!?]{0,60}\b(?:organi[sz]ed?|returns?|be back|h[eo]ld(?! \S+[ai]ble))\b/i,
  // "няма да се проведе", "отпада", "се мести за септември", "нова дата"
  /отмен|отмян|анулир|отлож|отлаг|премест|пренас|прекрат|отпад(?:а|н)|пауза|фалит/i,
  /няма да (?:го |я )?(?:има|бъде)(?!\p{L})|(?<!\p{L})(?:не|няма да|не може да) се (?:пров|състо|случ|организ)/iu,
  /(?<!\p{L})(?:мести(?:м|те)?(?!\p{L})|без (?:издание|фестивал)|пропуска(?:ме|т)? (?:20|изданието|тази))/iu,
  /(?<!\p{L})(?:нов[аио]|друг[аио]|промяна (?:на|в)) (?:дат|локаци|място)/iu,
];
/** The next year says the same without these words, for example "See you in 2028!". */
const isStopped = (words, year) =>
  STOPPED.some((form) => form.test(words)) || words.split(/\D+/).includes(String(Number(year) + 1));
// Announcements and acts without a name have one of the words in OPEN, or no other words than the fillers.
const OPEN =
  /(?<!\p{L})(?:tb[acd]|to be (?:announced|confirmed|revealed)|очаквай(?:те)?|предстои|предстоят)(?!\p{L})/u;
const FILLERS = new Set(
  (
    "act acts all and announced announcement announcements artist artists band bands be come coming confirmed " +
    "dj djs extra further group groups guest guests headliner headliners later local many more mystery name " +
    "names new next other others revealed secret set sets show soon special stay surprise to tuned unknown " +
    "артист артисти банда банди гост гости група групи други и изненада изпълнител изпълнители имена име местна " +
    "много най нови още повече скоро следва следващ специален специални съвсем таен тайна хедлайнер хедлайнери"
  ).split(" "),
);
/** "Headliner soon", "T.B.A." and "Special guests TBA" are no acts. */
function isAct(name) {
  const label = name.toLowerCase().replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1");
  const words = label.match(/\p{L}+/gu) ?? [];
  if (!words.length) return /[^\s.?…–-]/.test(label);
  return !OPEN.test(label) && words.some((word) => !FILLERS.has(word));
}
const MONTHS = {
  en: "january february march april may june july august september october november december",
  bg: "януари февруари март април май юни юли август септември октомври ноември декември",
};
const read = (node) => node.text().replace(/\s+/g, " ").trim();
// Scripts, styles and pictures are more than half of a page and take time.
const load = ({ body }) =>
  cheerio.load(body.replace(/<(script|style|svg)\b[^]*?<\/\1>|<img\b[^>]*>/g, ""));

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** "Hills of Rock 2027 – 22-25 July, Plovdiv Rowing Canal - Hills of Rock" */
function readTitle(html, editionYear) {
  const title = read(html("head > title"));
  const line = /^Hills of Rock (\d{4}) – (\d{1,2})-(\d{1,2}) (\p{L}+), (.+) - Hills of Rock$/u.exec(
    title,
  );
  check(line, "The page title changed");
  const [, year, first, last, month, place] = line;
  const names = MONTHS[html("html").attr("lang").slice(0, 2)].split(" ");
  const number = names.indexOf(month.toLowerCase()) + 1;
  check(number && Number(year) === editionYear, "The page title shows another edition");
  const date = (day) => [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { startDate: date(first), endDate: date(last), place };
}

/** Cut a country or the kind of a set in brackets. Every other remark stays a part of the name. */
function cleanName(name) {
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(name.trim()) ?? [];
  const isCountry = remark.split(/ ?[,/&-] ?/).every((code) => /^[A-Z]{2,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|acoustic|solo)$/i.test(remark);
  return act && (isCountry || isSet) ? cleanName(act) : name.trim();
}
/** "Queen (tribute show)" is a name of its own. Another remark can mean the same, so a person has to look. */
const isUnclear = (name) =>
  /.[([](?!(?:[^()[\]]* )?(?:tribute|cover))[^()[\]]*[)\]]$/i.test(name);
/** The site writes "Slash feat. …" and "Slash featuring …" for one act. The long form keeps it one artist. */
const longForm = (name) => name.replace(/ (?:feat|ft)\.? /i, " featuring ");

/** "Thu 22.07", the stage and the name in one or more lines. */
function readActs(html, { startDate, endDate }) {
  html(".hor27-nm br").replaceWith(" ");
  const names = html("#hor27-lineup .hor27-art:not(.hor27-more)")
    .toArray()
    .map((card) => {
      const day = /^\p{L}+ (\d{2})\.(\d{2})$/u.exec(read(html(card).find(".hor27-chip.day")));
      check(day, "An act has no day");
      const date = `${startDate.slice(0, 4)}-${day[2]}-${day[1]}`;
      check(startDate <= date && date <= endDate, "An act plays on another day");
      const lines = html(card).find(".hor27-nm span").toArray();
      return longForm(cleanName(lines.map((line) => read(html(line))).join(" ")));
    });
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && names.every(Boolean), "The cards of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [home, bulgarian] = documents;
  const pages = documents.map(load);
  const [{ place, ...dates }, other] = pages.map((html) => readTitle(html, editionYear));
  check(
    dates.startDate === other.startDate && dates.endDate === other.endDate,
    "The two languages have other days",
  );
  const city = /^(\p{Lu}\p{L}+) Rowing Canal$/u.exec(place);
  check(city, "The place in the page title changed");
  const lineup = readActs(pages[0], dates);
  const stopped = pages.some((html) => isStopped(read(html("body")), editionYear));
  const evidence = ({ url, observedAt }, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: url, observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "hills-of-rock",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...dates,
      city: city[1],
      // The site announces more bands, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city", "status", "lineup"),
        ...evidence(bulgarian, "startDate", "endDate"),
      ],
      warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    },
  };
}
