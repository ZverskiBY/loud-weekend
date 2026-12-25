// The header of every page has the days and the town. /line-up has one list item for each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const STOPPED = [
  /cancel|postpon|re-?schedul|rearrang|suspend|abandoned|scrapped|fallow|insolven|liquidation|come to an end/i,
  /\bcall\w* (?:\S+ ){0,3}off\b|\bon hold\b|\b(?:year|20\d\d) (?:off|out)\b|take a break|difficult decision/i,
  // "will no longer take place", "is not happening", "will not return in 2027", "unable to hold the festival"
  /(?:not|n.t|no longer|unable to)(?: \S+){0,4}? (?:tak(?:e|ing) place|go(?:ing)? (?:ahead|forward)|happen|proceed)/i,
  /(?:not|n.t|no longer)(?: \S+){0,4}? (?:be held(?! \w+ble)|(?:back|run|return)\w* (?:in|this|next))\b/i,
  /\b(?:not able|unable) to (?:\S+ )?(?:hold|stage|run|host|deliver)\b/i,
  // "There will be no festival in 2027", "The festival is off"
  /\bno (?:rebellion|festival|edition)\b|\b(?:rebellion|festival)(?: \d{4})? is (?:now )?(?:off|over)\b/i,
  // "has moved to September", but not "has moved to a new site"
  /\b(?:mov(?:e|ed|ing)|delayed|pushed|put back)\b(?! to a new (?:site|venue|home))(?: \S+){0,6}? (?:to|until)\b/i,
  /\bnew dates?\b|\bdates? ha(?:s|ve) (?:\S+ )?changed\b|\bnow (?:be held|tak(?:e|ing) place)\b/i,
];
const MONTHS =
  "january february march april may june july august september october november december";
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

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/**
 * "SLALOM D ACOUSTIC" is a second set of SLALOM D: the page of the acoustic stage lists it without that word.
 * "UK SUBS (Last Ever Rebellion Show)" and "THE DARTS -  US" end with a remark or a country.
 * "RAMONES (UK TRIBUTE)" stays as it is.
 */
function cleanName(label) {
  const name = label.replace(/ (?:acoustic|(?:acoustic|alt|solo|unplugged) set)$/i, "");
  const [, act, remark] =
    /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(name) ?? /^(.+?) [-–—] (.+)$/.exec(name) ?? [];
  return act && !TRIBUTE.test(remark) ? cleanName(act) : name;
}

/** "5th - 8th August 2027" with "winter gardens", "blackpool" and "uk" */
function readHeader(html, editionYear) {
  const header = html(".block--header header");
  const line = /^(\d{1,2})[a-z]{2} - (\d{1,2})[a-z]{2} (\p{L}+) (\d{4})$/u.exec(
    read(header.find("h2")),
  );
  const [, town, country] = header
    .find(".block--header__location li")
    .toArray()
    .map((item) => read(html(item)));
  const month = line && MONTHS.split(" ").indexOf(line[3].toLowerCase()) + 1;
  check(month && town && country === "uk", "The header changed");
  check(Number(line[4]) === editionYear, "The header shows another edition");
  const date = (day) => [line[4], String(month).padStart(2, "0"), day.padStart(2, "0")].join("-");
  return {
    startDate: date(line[1]),
    endDate: date(line[2]),
    city: town[0].toUpperCase() + town.slice(1),
  };
}

function readActs(html, editionYear) {
  check(/^line ?up\b/i.test(read(html("head > title"))), "This is not the line-up");
  // One list, directly behind the heading with its year. A second one could have the acts of an earlier year.
  const parts = html("#maincontent").find("h1, h2, h3, h4, h5, h6, .lineup-list").toArray();
  const place = parts.findIndex((part) => html(part).is(".lineup-list"));
  const [, year] = /^Line ?up (\d{4})\b/i.exec(read(html(parts[place - 1]))) ?? [];
  check(html(".lineup-list").length === 1, "The page has another number of lists");
  check(Number(year) === editionYear, "The bill has another edition");
  const labels = html(parts[place])
    .children("li")
    .toArray()
    .map((item) => read(html(item)));
  const names = labels.filter((label) => !UNCONFIRMED.test(label)).map(cleanName);
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && acts.every(Boolean), "The list of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [home, info, lineUp, alphabet] = documents;
  // The spaces keep the words of two elements apart.
  const pages = documents.map(({ body }) => cheerio.load(body.replaceAll("<", " <")));
  const [facts, ...repeated] = pages.map((html) => JSON.stringify(readHeader(html, editionYear)));
  check(
    repeated.every((others) => others === facts),
    "The pages have different dates",
  );
  check(
    pages[0]('footer img[alt="Rebellion Festivals"]').length === 1,
    "The home page shows another festival",
  );
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "rebellion-festival",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...JSON.parse(facts),
      // The page calls its bill "Early Confirmations", so it stays open.
      status: "partial",
      lineup: readActs(pages[2], editionYear),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(info, "startDate", "endDate", "city"),
        ...evidence(lineUp, "status", "lineup"),
        ...evidence(alphabet, "lineup"),
      ],
      warnings: pages.some((html) => isStopped(read(html("body")), editionYear)) ? [NOTICE] : [],
    },
  };
}
