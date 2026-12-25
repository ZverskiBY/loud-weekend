// /info lists the four days and the address. The line-up in the order A to Z has to name the same acts.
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
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const WEEKDAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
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
const plain = ({ body }) =>
  body
    .replace(/<!--[^]*?-->|<(script|style)\b[^]*?<\/\1>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ");

/** The lines of the first paragraph behind a heading of /info. */
function linesBehind({ body }, heading) {
  const [, text] = new RegExp(`${heading}[^]*?<p>([^]*?)</p>`).exec(body) ?? [];
  return (text ?? "").split(/<br[^>]*>/).map((line) => line.trim());
}

/** "Thursday 5th August 2027", one line for each day */
function readDay(line) {
  const [, weekday, day, month, year] =
    /^(\w+day) (\d{1,2})[a-z]{2} (\w+) (\d{4})$/.exec(line) ?? [];
  const number = MONTHS.indexOf(month?.slice(0, 3).toLowerCase()) + 1;
  if (!number) return;
  const time = Date.UTC(year, number - 1, day);
  if (WEEKDAYS[new Date(time).getUTCDay()] === weekday) return time;
}

/**
 * The year of the last heading before the list, and the names as the page writes them. An entry in another list
 * could be an act of an earlier year.
 */
function readList({ body }) {
  const [before, list = "", ...others] = body.split('<ul class="lineup-list">');
  const [, year] = /^[^>]*>Line ?up (\d{4})\b/i.exec(before.split(/<h\d/).at(-1)) ?? [];
  const items = [...list.split("</ul>")[0].matchAll(/<li class="lineup-list__item">([^<]*)<\/li>/g)];
  const alone = !others.length && body.split("lineup-list__item").length - 1 === items.length;
  const names = items.map(([, name]) => cheerio.load(name).text().replace(/\s+/g, " ").trim());
  return { year, names: alone ? names : [] };
}

/** Cut the word for a second set, then a remark or a country. */
function cleanName(label) {
  const name = label.replace(/ (?:acoustic|(?:acoustic|alt|solo|unplugged) set)$/i, "");
  const end = /[)\]]$/.test(name) ? /^(.+?) ?[([]([^()[\]]*)[)\]]$/ : /^(.+?) [-–—] (.+)$/;
  const [, act, remark] = end.exec(name) ?? [];
  return !act || TRIBUTE.test(remark) ? name : cleanName(act);
}

function parse({ documents }) {
  const [, info, lineUp, alphabet] = documents;
  const lines = linesBehind(info, "When is it\\?");
  const days = lines.map(readDay);
  const following = days.every((day, index) => day && day === days[0] + index * 86400000);
  const address = linesBehind(info, "Where is it\\?");
  const { year, names } = readList(lineUp);
  const sorted = readList(alphabet);
  const complete =
    year === sorted.year && [...names].sort().join("\n") === sorted.names.sort().join("\n");
  if (!following || !address.at(-1).endsWith(", UK") || !names.length || !complete)
    return { status: "withheld" };
  const [startDate, endDate] = [days[0], days.at(-1)].map((day) =>
    new Date(day).toISOString().slice(0, 10),
  );
  if (!startDate.startsWith(`${year}-`)) return { status: "withheld" };
  const city = address.at(-3);
  const confirmed = names.filter((name) => !UNCONFIRMED.test(name));
  const lineup = [...new Set(confirmed.map(cleanName))].filter(isAct);
  // A claim quotes at most 2,000 characters.
  const bill = lineup.join(", ").slice(0, 1000);
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    editionInterval: { startDate, endDate },
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: documents.some((page) => isStopped(plain(page), Number(year))) ? [NOTICE] : [],
    claims: [
      claim(info, "startDate", startDate, lines[0]),
      claim(info, "endDate", endDate, lines.at(-1)),
      claim(info, "city", city, address.join(", ")),
      claim(lineUp, "status", "partial", `Line up ${year}`),
      claim(lineUp, "lineup", lineup, bill),
      claim(alphabet, "lineup", lineup, bill),
    ],
  };
}
