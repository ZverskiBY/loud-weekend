// Reads the source text. The days and the year come from the description of the logo, which all three pages have.
// /program/list: each act from the heading in the link to its page, whose address has to fit the name.
// /faq: the town after the name of the park. /: only the logo and the news.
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
const DAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
// A name with a word like OPEN, or of FILLERS alone, is no act: "Headliner TBA", "Many more to come".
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
/** The text with the descriptions of the page and its pictures. A bold word does not split it. */
const visible = ({ body }) =>
  plain(
    body
      .replace(/<(script|style|svg|template)\b[^]*?<\/\1>|<!--[^]*?-->/g, " ")
      .replace(/<[^>]* (?:alt|content)="([^"]*)"[^>]*>/g, " $1 ")
      .replace(/<\/?(?:b|em|i|span|strong|wbr)\b[^>]*>/g, "")
      .replace(/<[^>]*>/g, " "),
  );
/** The next year on a page of this edition hints at a postponement. */
const isStopped = (text, year) =>
  STOPPED.test(text) || new RegExp(`\\b${Number(year) + 1}\\b`).test(text);

/** aria-label="Best Kept Secret Festival - June 11,12,13 2027" */
function readLogo({ body }) {
  const label =
    /aria-label="Best Kept Secret Festival - ([A-Z][a-z]+) (\d{1,2}),(?:\d{1,2},)?(\d{1,2}) (\d{4})"/;
  const [quote, month, first, last, year] = label.exec(body) ?? [];
  if (!quote) return;
  const date = (day) =>
    new Date(Date.UTC(Number(year), MONTHS.indexOf(month.slice(0, 3)), Number(day)));
  const [startDate, endDate] = [first, last].map((day) => date(day).toISOString().slice(0, 10));
  return { quote: quote.slice(12, -1), year, startDate, endDate };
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

/** Each longer word of a name has to stand in the address of its page: "she's green" in "she-s-green". */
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

/** The links to the pages of the acts. Before the heading stands the day, for example "Saturday". */
function readActs({ body }, { startDate, endDate }) {
  const days = [];
  for (let time = Date.parse(startDate); time <= Date.parse(endDate); time += 86400000)
    days.push(DAYS[new Date(time).getUTCDay()]);
  const [, list = ""] = body.split('<ol class="act-list">');
  const links = [...list.matchAll(/<a [^>]*href="\/bands\/([^"]*)"[^>]*>([^]*?)<\/a>/g)];
  const names = links.map(([, address, content]) => {
    const [, before, heading] = /^([^]*?)<h3\b[^>]*>([^]*?)<\/h3>/.exec(content) ?? [];
    const texts = [before, heading].map((source) => plain((source ?? "").replace(/<[^>]*>/g, " ")));
    const name = cleanName(texts[1]);
    const isValid = days.includes(texts[0].split(" ")[0]) && (fits(name, address) || !isAct(name));
    return isValid ? name : "";
  });
  return names.every(Boolean) ? [...new Set(names)].filter(isAct) : [];
}

function parse({ documents }) {
  const [programme, faq] = documents;
  const [logo, ...repeated] = documents.map(readLogo);
  if (!logo || repeated.some((other) => other?.quote !== logo.quote)) return { status: "withheld" };
  const { quote, year, startDate, endDate } = logo;
  const place = /\bat Beekse Bergen, (\p{Lu}[\p{L}-]+)\./u.exec(faq.body);
  const lineup = readActs(programme, logo);
  if (!place || !lineup.length) return { status: "withheld" };
  const stopped = documents.some((page) => isStopped(visible(page), year));
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const dates = (page) => [
    claim(page, "startDate", startDate, quote),
    claim(page, "endDate", endDate, quote),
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
      ...dates(programme),
      claim(programme, "status", "partial", quote),
      // An excerpt has at most 2,000 characters.
      claim(programme, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
      ...dates(faq),
      claim(faq, "city", place[1], place[0]),
    ],
  };
}
