// The header of every page has the days. /line-up/ has one card with the name of each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const STOPPED = [
  /cancel|postpon|re-?schedul|rearrang|suspend|abandoned|scrapped|fallow|insolven|liquidation|come to an end/i,
  /\bcall\w* (?:\S+ ){0,3}off\b|\bon hold\b|\b(?:year|20\d\d) (?:off|out)\b|take a break|difficult decision/i,
  // "will no longer take place", "is not happening", "will not return in 2027", "unable to hold the festival"
  /(?:not|n.t|no longer|unable to)(?: \S+){0,4}? (?:tak(?:e|ing) place|go(?:ing)? (?:ahead|forward)|happen|proceed)/i,
  /(?:not|n.t|no longer)(?: \S+){0,4}? (?:be held(?! \w+ble)|(?:back|run|return)\w* (?:in|this|next))\b/i,
  /\b(?:not able|unable) to (?:\S+ )?(?:hold|stage|run|host|deliver)\b/i,
  // "There will be no festival in 2027", "The festival is off"
  /\bno (?:arctangent|atg|festival|edition)\b|\b(?:arctangent|atg|festival)(?: \d{4})? is (?:now )?(?:off|over)\b/i,
  // "has moved to September", but not "has moved to a new site"
  /\b(?:mov(?:e|ed|ing)|delayed|pushed|put back)\b(?! to a new (?:site|venue|home))(?: \S+){0,6}? (?:to|until)\b/i,
  /\bnew dates?\b|\bdates? ha(?:s|ve) (?:\S+ )?changed\b|\bnow (?:be held|tak(?:e|ing) place)\b/i,
];
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
// "HEADLINER TBA" and "NAME (TBC)": nothing is confirmed yet.
const UNCONFIRMED =
  /\bt\.?b\.?[acd]\b|\bto be (?:announced|confirmed|revealed|added|decided)\b|unconfirmed|awaiting conf/i;
const AMOUNT =
  "and|plus|over|many|much|lots|loads|tons|plenty|some|several|a few|a lot|a whole|dozens|hundreds|\\d+s?";
// Announcements of more names, acts without a name, days and stages.
const PLACEHOLDERS = [
  // "+20 more", "PLUS 150 MORE BANDS", "AND MUCH MORE", "+ 50 OTHERS"
  /^\W+(?:more|others)\b/i,
  new RegExp(`^\\W*(?:${AMOUNT})\\b\\S*(?: \\S+){0,3} (?:more|others|rest)\\b`, "i"),
  // "MORE", "MORE GREAT NAMES", "ACT TO FOLLOW", "STILL TO COME"
  /^more(?: soon)?\W*$|^more (?:\S+ ){0,3}(?:names|guests|coming)\b|\bto (?:come|follow)\W*$/i,
  // "300+ BANDS", "FULL LINE UP SOON"
  /\b(?:acts|artists|bands|headliners?|line.?up|announce\w*|(?:coming|revealed) soon|stay tuned)\b/i,
  /^\W*(?:(?:and|plus|very|secret|special|surprise|mystery) )*(?:act|band|guest|set|support|other)s?\W*$/i,
  /^(?:mon|tues|wednes|thurs|fri|satur|sun)day(?: \d{1,2}(?:st|nd|rd|th)(?: \p{L}+)?(?: \d{4})?)?$/iu,
  / stage$/i,
];
const isAct = (name) => !PLACEHOLDERS.some((form) => form.test(name));
// These words stay behind the name. Without them a tribute would become the original artist.
const TRIBUTE = /\btrib|\bcover|homage|experience|\b(?:songs|music|hits) of\b|\bby\b/i;
/** The next year on a page also means a move: "See you in 2028". */
const isStopped = (text, year) =>
  text.includes(String(year + 1)) || STOPPED.some((form) => form.test(text));
const read = (node) => node.text().replace(/\s+/g, " ").trim();
// The scripts and drawings are longer than the content. The spaces keep the words of two elements apart.
const load = ({ body }) =>
  cheerio.load(body.replace(/<(script|style|svg)\b[^]*?<\/\1>/g, "").replaceAll("<", " <"));

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Cut a remark or a country at the end. */
function cleanName(name) {
  const [, act, remark] =
    /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(name) ?? /^(.+?) [-–—] (.+)$/.exec(name) ?? [];
  return act && !TRIBUTE.test(remark) ? cleanName(act) : name;
}

/** "18 - 21 AUG 27 COTSWOLDS, UK" */
function readHeader(html, editionYear) {
  check(read(html("head > title")) === "ArcTanGent", "The page shows another festival");
  const line = /^(\d{1,2}) [-–] (\d{1,2}) ([A-Z]{3})[A-Z]* (?:20)?(\d{2}) .+, UK$/.exec(
    read(html(".AT-001__event-info")),
  );
  const month = line && MONTHS.indexOf(line[3].toLowerCase()) + 1;
  check(month, "The date in the header changed");
  check(2000 + Number(line[4]) === editionYear, "The header shows another edition");
  const date = (day) =>
    [editionYear, String(month).padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { startDate: date(line[1]), endDate: date(line[2]) };
}

/** "ArcTanGent Festival, Todenham Manor Farm, Moreton-in-Marsh, Gloucestershire, GL56 9NW" */
function readTown(html) {
  const address = /ArcTanGent Festival, [^,]+, (\p{Lu}[\p{L} -]+), \p{L}+, [A-Z\d]+ [A-Z\d]+/u;
  const line = address.exec(read(html("main")));
  check(line, "The festival address changed");
  return line[1];
}

function readActs(html) {
  const cards = html('#lineup > a[href*="/line-up/"]').toArray();
  // A heading between the cards could start the acts of an earlier year.
  check(html("#lineup").children().length === cards.length, "The bill has more than the cards");
  const labels = cards.map((card) => read(html(card).children("p")));
  const names = labels.filter((label) => !UNCONFIRMED.test(label)).map(cleanName);
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && acts.every(Boolean), "The cards of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [home, about, travel, lineUp, list] = documents;
  // The last document has only the cards, without the header.
  const pages = [home, about, travel, lineUp].map(load);
  const [dates, ...repeated] = pages.map((html) => JSON.stringify(readHeader(html, editionYear)));
  check(
    repeated.every((others) => others === dates),
    "The pages have different dates",
  );
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "arctangent",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...JSON.parse(dates),
      city: readTown(pages[2]),
      // The site promises more than 100 acts, so the bill stays open.
      status: "partial",
      lineup: readActs(pages[3]),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(about, "startDate", "endDate", "city"),
        ...evidence(travel, "city"),
        ...evidence(lineUp, "status", "lineup"),
        ...evidence(list, "lineup"),
      ],
      warnings: pages.some((html) => isStopped(read(html("body")), editionYear)) ? [NOTICE] : [],
    },
  };
}
