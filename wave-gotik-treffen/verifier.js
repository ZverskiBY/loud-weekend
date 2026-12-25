// The source text of the English pages, compared with the German ones: the sentence with the dates in
// /english/info/info.php and the acts in /english/bands.php.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const NEWS = "The news page says more than the dates";
/** The list strikes a cancelled act out. An editor cancels it in the catalogue, then a revision counts it here. */
const KNOWN_CANCELLATIONS = 0;
// The list does not say whose act a tribute is.
const TRIBUTE = /\btribut|\bcover|\brevival|\bhomm?age/i;
// One sentence at most. The point in "4. August" does not end it.
const PART = "(?:\\d\\.|[^.!?]){0,80}";
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|ausf[aä]ll|auszufallen|ausgefallen\\b|entf[aä]ll|entfiel|gestrichen|insolven",
    "verschieb|verschob|verleg|\\bpaus(?:e\\b|ier)|ersatztermin|neue[nrs] (?:termin|datum)\\b",
    `\\bf(?:ällt|allen|iel(?:en)?)\\b${PART}\\baus\\b(?! de[mnr]\\b)`,
    `nicht statt|\\bf[ai]nd(?:e[nt])?\\b${PART}\\b(?:nicht|erst)\\b${PART}\\bstatt\\b`,
    `\\b(?:nicht|erst)\\b${PART}(?:statt(?:ge|zu)?f[aiu]nd|durch(?:ge)?führ|veranstalte[nt]\\b)`,
    `\\bdurchführung\\b${PART}\\bnicht\\b|\\b2028\\b`,
    "\\b(?:kein|no) (?!ander|other)(?:\\S+ )?(?:festival|treffen|wave|wgt)\\b",
    "cancel|postpon|reschedul|called off|moved to|new dates?\\b",
    `(?:not|n['’]t|no longer)\\b${PART}(?:tak(?:e|ing) place|go(?:ing)? ahead|be held|happen)`,
  ].join("|"),
  "iu",
);
const ACTS = "(?:acts?|artists?|bands?|gast|gäste|guests?|headliner|künstler|namen?|names?|shows?)";
const LATER = "(?:tb[acd]|t b [acd]|n n|coming soon|demnächst|folg(?:t|en)|in kürze)";
const PLACEHOLDER = new RegExp(
  `^(?:${[
    `(?:${ACTS} |line up )?${LATER}\\b.*|headliner|stay tuned.*|wird noch .*|to be (?:announced|confirmed)`,
    `(?:ein |a )?(?:(?:geheime[rs]?|mystery|secret|special|surprise) |überraschungs)${ACTS}(?: ${LATER}.*)?`,
    `(?:(?:und|and|noch|viele|many) )*(?:mehr|more|weitere)(?: (?:${ACTS}|${LATER}|to come|soon)\\b.*)?`,
  ].join("|")})$`,
  "u",
);
/** Only the words count: "...und viele mehr", "5 weitere Acts" and "N.N." */
const isPlaceholder = (name) =>
  PLACEHOLDER.test(
    name
      .toLowerCase()
      .replace(/[^\p{L}]+/gu, " ")
      .trim(),
  );
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const DAY = "(\\d{1,2})(?:st|nd|rd|th) (\\p{L}+) (\\d{4})";
const SENTENCE = new RegExp(
  `The \\d+\\w\\w Wave-Gotik-Treffen (\\d{4}) will be from ${DAY} until ${DAY} in (\\p{L}+)/Germany\\.`,
  "u",
);
// "34<span class="smallsup">th</span>" is one word, so the tags leave no space here.
const plain = ({ body }, gap = "") =>
  cheerio
    .load(body.replace(/<script\b[^]*?<\/script>|<[^>]*>/g, gap))
    .text()
    .replace(/\s+/g, " ");

/** The part between the menu and the footer has one heading and the dates, and nothing else. */
function hasNews({ body }) {
  const [, main = "?"] = / id="maincontent"[^>]*>([^]*?)<div class="wgtfooter">/.exec(body) ?? [];
  const rest = main.replace(/<h1\b[^]*?<\/h1>/, "").replace(/<h2\b[^]*?<\/h2>/, "");
  return /<img\b/.test(rest) || plain({ body: rest }).trim() !== "";
}

/** The name ends at the first bracket, a country or a remark. A bracket at the start belongs to the name. */
function readActs({ body }) {
  const [, list = ""] = /<section class="artist-overview">([^]*?)<\/section>/.exec(body) ?? [];
  const acts = list
    .split('<div class="artist"')
    .slice(1)
    .map((act) => ({
      line: act.replace(/^[^>]*>|<[^>]*>/g, "").replace(/\s+/g, " "),
      isStruck: /line-through|<(?:s|del|strike)\b/.test(act),
    }))
    .filter(({ line }) => !TRIBUTE.test(line))
    .map(({ line, isStruck }) => ({ name: /^ ?(\(?[^(]+)\(/.exec(line)?.[1].trim(), isStruck }));
  if (!acts.every(({ name }) => name)) return { lineup: [], cancelled: [] };
  const names = (isStruck) => {
    const found = acts.filter((act) => act.isStruck === isStruck).map(({ name }) => name);
    const decoded = cheerio.load(found.join("\n")).text().split("\n");
    return [...new Set(decoded)].filter((name) => name && !isPlaceholder(name));
  };
  return { lineup: names(false), cancelled: names(true) };
}

function parse({ documents }) {
  const [info, englishInfo, bands, englishBands] = documents;
  const texts = documents.map((page) => plain(page));
  const [sentence, year, first, firstMonth, firstYear, last, lastMonth, lastYear, city] =
    SENTENCE.exec(texts[1]) ?? [];
  const german = new RegExp(
    `Wave-Gotik-Treffen ${year} findet vom ${first}\\. \\p{L}+ - ${last}\\. \\p{L}+ ${year} in ${city} statt`,
    "u",
  ).exec(texts[0]);
  const acts = readActs(englishBands);
  const { lineup, cancelled } = acts;
  // The archive ends with the last edition, and the list changed after it (Whit Monday is never after 14 June).
  const archived = /"\/english\/past\.php\?reqYear=(\d{4})"/.exec(englishBands.body)?.[1];
  const changed = /Last change: (\d{4}-\d{2}-\d{2})/.exec(texts[3])?.[1] ?? "";
  if (
    !german ||
    firstYear !== year ||
    lastYear !== year ||
    Number(archived) !== year - 1 ||
    changed <= `${archived}-06-14` ||
    !lineup.length ||
    JSON.stringify(readActs(bands)) !== JSON.stringify(acts)
  )
    return { status: "withheld" };
  const warnings = [];
  if (documents.some((page) => STOPPED.test(plain(page, " ")))) warnings.push(NOTICE);
  if ([info, englishInfo].some(hasNews)) warnings.push(NEWS);
  if (cancelled.length > KNOWN_CANCELLATIONS)
    warnings.push(`The list strikes out ${cancelled.join(", ")}`);
  const date = (day, month) => {
    const number = MONTHS.indexOf(month.slice(0, 3).toLowerCase()) + 1;
    return [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
  };
  const facts = { startDate: date(first, firstMonth), endDate: date(last, lastMonth), city };
  const claims = ({ stepId: role }, values, excerpt) =>
    Object.entries(values).map(([field, value]) => ({ field, value, role, excerpt }));
  // An excerpt has at most 2,000 characters.
  const names = lineup.join(", ").slice(0, 1000);
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      ...claims(info, { ...facts, status: "partial" }, german[0]),
      ...claims(englishInfo, facts, sentence),
      ...claims(bands, { lineup }, names),
      ...claims(englishBands, { lineup }, names),
    ],
    warnings,
  };
}
