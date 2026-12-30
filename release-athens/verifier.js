// Reads the source text. /en/lineup/: the year from the big heading, each act from the link to its page, whose
// address has to fit the name. /en/: each night from the text of its link, whose weekday has to fit the date.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark that the recipe does not know";
// " … " stands for up to eight other words. The Greek words have no accents, as in visible.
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
// A name with a word like OPEN, or of FILLERS alone, is no act: "Headliner TBA", "More acts coming soon".
const OPEN = /^(?:tb[acd]|headliners?|announced|unannounced|placeholder)$/;
const FILLERS = new Set(
  (
    "act acts and another artist artists band bands be come coming confirmed date dates day dj friday guest " +
    "guests line lineup many more mystery name names new night other others saturday secret set show soon special " +
    "stage stay sunday support surprise to tuned up very"
  ).split(" "),
);
/** Only a text with "&" has something to decode. */
const plain = (source) =>
  (source.includes("&") ? cheerio.load(source, null, false).text() : source)
    .replace(/[\u00ad\u200b]/g, "")
    .replace(/\s+/g, " ")
    .trim();
/** The text with the descriptions of the page and its pictures, without accents. A bold word does not split it. */
const visible = ({ body }) =>
  plain(
    body
      .replace(/<(script|style|svg|noscript)\b[^]*?<\/\1>|<!--[^]*?-->/g, " ")
      .replace(/<[^>]* (?:alt|content)="([^"]*)"[^>]*>/g, " $1 ")
      .replace(/<\/?(?:b|em|i|span|strong|wbr)\b[^>]*>/g, "")
      .replace(/<[^>]*>/g, " "),
  )
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
/** The next year on a page of this edition hints at a postponement. */
const isStopped = (text, year) =>
  STOPPED.test(text) || new RegExp(`\\b${Number(year) + 1}\\b`).test(text);

const DAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
/** "Tuesday 1 June 2027" as "2027-06-01", or no date if this day is no Tuesday. */
function readNight(text) {
  const [quote, weekday, day, month, year] = /([A-Z][a-z]+) (\d{1,2}) ([A-Z][a-z]+) (\d{4})/.exec(
    text,
  );
  const time = new Date(Date.UTC(Number(year), MONTHS.indexOf(month.slice(0, 3)), Number(day)));
  const date = DAYS[time.getUTCDay()] === weekday && time.toISOString().slice(0, 10);
  return { date, quote };
}

// "(UK)", "(USA/DE)", "(live)", "DJ set" and " + Special Guests" are no part of a name. " - A Tribute to …"
// explains one.
const CUT = [
  / ?[([][A-Z]{2,3}(?: ?[,/&-] ?[A-Z]{2,3})*[)\]]$/,
  / ?[([](?:live|live set|dj[ -]?set|acoustic|solo)[)\]]$/i,
  / dj[ -]?set$/i,
  / [-–] (?:an? )?tribute to .*$/i,
  / (?:[+&]|and|plus|with) (?:(?:more|special|surprise|very) )*(?:guests?|more|others|support|tb[acd])$/i,
];
function cleanName(name) {
  const act = CUT.reduce((rest, form) => rest.replace(form, ""), name);
  return act && act !== name ? cleanName(act) : name;
}
/** "Queen (Tribute)" stays a name of its own. A person has to look at every other remark. */
const isUnclear = (name) => / [-–—|] |.[([](?![^)\]]*(?:tribute|cover))[^)\]]*[)\]]$/i.test(name);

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

/** Each longer word of a name has to stand in the address of its page: "Fontaines D.C." in "fontaines-dc-2027". */
function fits(name, address) {
  const words =
    name
      .replace(/ (?:[([]|[-–—|] ).*/, "")
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .match(/[a-z\d]+/g) ?? [];
  const longer = words.filter((word) => word.length > 2);
  return (longer.length ? longer : words.slice(0, 1)).every((word) => address.includes(word));
}

/** The texts of the links to pages of this kind, with the last part of each address. */
function readLinks({ body }, kind) {
  const form = new RegExp(`<a [^>]*href="[^"]*/${kind}/([^/"]+)/"[^>]*>([^]*?)</a>`, "g");
  return [...body.matchAll(form)].map(([, address, content]) => ({
    address,
    text: plain(content.replace(/<[^>]*>/g, " ")),
  }));
}

/** "Boy Harsher 01.06.2027" */
function readAct({ address, text }) {
  const [, label, day, month, year] = /^(.+) (\d\d)\.(\d\d)\.(\d{4})$/.exec(text) ?? [];
  if (!label) return {};
  const name = cleanName(label);
  const date = (!isAct(name) || fits(name, address)) && [year, month, day].join("-");
  return { name, date, quote: text };
}

/** The first and the last night, if all of them belong to this year. */
function readRange(nights, year) {
  if (!nights.length || !nights.every(({ date }) => date && date.startsWith(`${year}-`))) return;
  const [first, ...rest] = nights.toSorted((a, b) => a.date.localeCompare(b.date));
  return [first, rest.pop() ?? first];
}

function parse({ documents }) {
  const [entry, home] = documents;
  const year = /<h1>Lineup (\d{4})<\/h1>/.exec(entry.body)?.[1];
  // The picture of an act is a link of its own without a text.
  const acts = readLinks(entry, "artist")
    .filter(({ text }) => text)
    .map(readAct);
  const nights = readLinks(home, "event").filter(({ text }) => / \d{4}\b/.test(text));
  const range = readRange(acts, year);
  const repeated = readRange(
    nights.map(({ text }) => readNight(text)),
    year,
  );
  const lineup = [...new Set(acts.map(({ name }) => name))].filter((name) => name && isAct(name));
  if (!range || !repeated || !lineup.length) return { status: "withheld" };
  if (range.some(({ date }, index) => date !== repeated[index].date)) return { status: "withheld" };
  const stopped = documents.some((page) => isStopped(visible(page), year));
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const dates = (page, [first, last]) => [
    claim(page, "startDate", first.date, first.quote),
    claim(page, "endDate", last.date, last.quote),
  ];
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    claims: [
      ...dates(entry, range),
      claim(entry, "status", "partial", `Lineup ${year}`),
      // An excerpt has at most 2,000 characters.
      claim(entry, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
      ...dates(home, repeated),
    ],
  };
}
