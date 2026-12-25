// /about states the days, the farm and the town in one sentence. The site loads the acts for its button
// "ALL" from an address of its own, and the address of each act spells its name.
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
const MONTHS =
  "January February March April May June July August September October November December";
const SENTENCE = new RegExp(
  "The festival takes place on (\\d{1,2})[a-z]{2} [-–] (\\d{1,2})[a-z]{2} (\\w+) (\\d{4}) " +
    "on the [a-z ]*(\\p{Lu}[\\p{L} ]+) in (\\p{Lu}[\\p{L} -]+), UK\\.",
  "u",
);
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
    .replace(/<!--[^]*?-->|<(script|style|svg)\b[^]*?<\/\1>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ");

/**
 * The name of each card as the site writes it, with the last part of its address. The document has nothing but
 * cards. Any other text could be a heading of an earlier year, so it counts as a card without a name.
 */
function readCards({ body }) {
  const cards = body.split("</a>").filter((card) => card.trim());
  return cards.map((card) => {
    const [, address, name = ""] =
      /^\s*<a href="[^"]*\/line-up\/([^"/]+)\/?" class="line-up-show__box\b[^]*<p>([^<]*)<\/p>\s*$/.exec(card) ?? [];
    return { address, name: cheerio.load(name).text().replace(/\s+/g, " ").trim() };
  });
}

/**
 * One card can keep the address of an earlier act (Ronker has "hexcut"), and "ø" has no plain form here.
 * But if most addresses spell something else, the text of the cards is no longer the name.
 */
function spelled(cards) {
  const letters = (text) =>
    cleanName(text)
      .normalize("NFD")
      .toLowerCase()
      .replace(/\band\b|[^a-z\d]/g, "");
  const same = cards.filter(({ address, name }) => letters(address) === letters(name));
  return same.length >= cards.length * 0.8;
}

/** Cut a remark or a country at the end. */
function cleanName(name) {
  const end = /[)\]]$/.test(name) ? /^(.+?) ?[([]([^()[\]]*)[)\]]$/ : /^(.+?) [-–—] (.+)$/;
  const [, act, remark] = end.exec(name) ?? [];
  return !act || TRIBUTE.test(remark) ? name : cleanName(act);
}

function parse({ documents }) {
  const [, about, travel, lineUp, list] = documents;
  const [excerpt, first, last, month, year, farm, city] = SENTENCE.exec(plain(about)) ?? [];
  const address = `${farm}, ${city}`;
  const cards = readCards(list);
  if (
    !excerpt ||
    !plain(travel).includes(address) ||
    !cards.length ||
    !cards.every((card) => card.address && card.name) ||
    !spelled(cards)
  )
    return { status: "withheld" };
  const number = String(MONTHS.split(" ").indexOf(month) + 1).padStart(2, "0");
  const [startDate, endDate] = [first, last].map(
    (day) => `${year}-${number}-${day.padStart(2, "0")}`,
  );
  const names = cards.map(({ name }) => name).filter((name) => !UNCONFIRMED.test(name));
  const lineup = [...new Set(names.map(cleanName))].filter(isAct);
  // A claim quotes at most 2,000 characters.
  const bill = lineup.join(", ").slice(0, 1000);
  const claim = ({ stepId: role }, field, value, text) => ({ field, value, role, excerpt: text });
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
      claim(about, "startDate", startDate, excerpt),
      claim(about, "endDate", endDate, excerpt),
      claim(about, "city", city, excerpt),
      claim(travel, "city", city, address),
      claim(lineUp, "status", "partial", bill),
      claim(lineUp, "lineup", lineup, bill),
      claim(list, "lineup", lineup, bill),
    ],
  };
}
