// The German pages: /info/info.php has the dates and the town in one sentence, /bands.php has one line for each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const NEWS = "The news page says more than the dates";
/** The list strikes a cancelled act out. An editor cancels it in the catalogue, then a revision counts it here. */
const KNOWN_CANCELLATIONS = 0;
const STRUCK = 's, del, strike, [style*="line-through"]';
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
const MONTHS =
  "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(" ");
const SENTENCE =
  /^Das \d+\. Wave-Gotik-Treffen (\d{4}) findet vom (\d+)\. (\p{L}+) - (\d+)\. (\p{L}+) (\d{4}) in (\p{L}+) statt\.$/u;
const read = (node) => node.text().replace(/\s+/g, " ").trim();
const withoutScripts = ({ body }) => body.replace(/<script\b[^]*?<\/script>/g, "");
const plain = (page) => read(cheerio.load(withoutScripts(page).replace(/<[^>]*>/g, " ")));

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function readEdition(html, editionYear) {
  const sentence = SENTENCE.exec(read(html("#maincontent h2").first()));
  check(sentence, "The sentence with the dates changed");
  const [, edition, first, firstMonth, last, lastMonth, year, city] = sentence;
  check(edition === year && Number(year) === editionYear, "The page shows another edition");
  const date = (day, month) =>
    [year, String(MONTHS.indexOf(month) + 1).padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { startDate: date(first, firstMonth), endDate: date(last, lastMonth), city };
}

/** A news page has one heading and the dates. Anything else could be a cancellation in unknown words. */
function hasNews(html) {
  html("#maincontent").find("h1, h2").slice(0, 2).remove();
  return read(html("#maincontent")) !== "" || html("#maincontent img").length > 0;
}

/** The list names no year. It belongs to the edition after the last one in the archive and changed after that one. */
function checkList(html, editionYear) {
  check(read(html("#maincontent h1")) === "Bands und Künstler", "The heading of the list changed");
  const [, archived] = /\?reqYear=(\d{4})$/.exec(html('a[href^="/past.php"]').attr("href")) ?? [];
  const change = /^Letzte Änderung: (\d{2})\.(\d{2})\.(\d{4})$/.exec(read(html("#lastchange")));
  check(change, "The list has no date");
  const [, day, month, year] = change;
  // The festival takes place at Whitsun, and Whit Monday is never later than 14 June.
  const changed = `${year}-${month}-${day}` > `${editionYear - 1}-06-14`;
  check(Number(archived) === editionYear - 1 && changed, "The list belongs to another edition");
}

/** "Nebala featuring Christopher Juul ( Heilung ) ( DK ) -": the country ends the name. Remarks and days follow it. */
function actName(line) {
  const [, name] = /^(.+?) ?\( ?[A-Z]{1,3}(?: ?[/,+&-] ?[A-Z]{1,3})* ?\)/.exec(line) ?? [];
  check(name, "An act has no country");
  return name.replace(/(.) \([^()]*\)$/, "$1");
}

function readActs(html) {
  const entries = html("section.artist-overview .artist")
    .toArray()
    .map((act) => html(act));
  const isStruck = (act) => act.is(STRUCK) || act.find(STRUCK).length > 0;
  const playing = entries.filter((act) => !isStruck(act));
  const stated = /haben (\d+) Künstler ihren Auftritt/.exec(read(html("#maincontent")))?.[1];
  // The number left the cancelled acts out in 2024 and 2026.
  const counts = [playing.length, entries.length];
  check(
    playing.length && counts.includes(Number(stated)),
    "The list has another number of acts than it says",
  );
  const names = (acts) => {
    const lines = acts.map(read).filter((line) => !TRIBUTE.test(line));
    return [...new Set(lines.map(actName))].filter((name) => !isPlaceholder(name));
  };
  return { lineup: names(playing), cancelled: names(entries.filter(isStruck)) };
}

function parse({ editionYear, documents }) {
  const [info, englishInfo, bands, englishBands] = documents;
  const [infoPage, englishPage, bandsPage] = [info, englishInfo, bands].map((page) =>
    cheerio.load(withoutScripts(page)),
  );
  checkList(bandsPage, editionYear);
  const facts = readEdition(infoPage, editionYear);
  const { lineup, cancelled } = readActs(bandsPage);
  const warnings = [];
  if (documents.some((page) => STOPPED.test(plain(page)))) warnings.push(NOTICE);
  if ([infoPage, englishPage].some(hasNews)) warnings.push(NEWS);
  if (cancelled.length > KNOWN_CANCELLATIONS)
    warnings.push(`The list strikes out ${cancelled.join(", ")}`);
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "wave-gotik-treffen",
      sourceUrl: info.url,
      fetchedAt: info.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The organizer adds more acts to the list, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(info, "startDate", "endDate", "city", "status"),
        // The verifier reads the English pages.
        ...evidence(englishInfo, "startDate", "endDate", "city"),
        ...evidence(bands, "lineup"),
        ...evidence(englishBands, "lineup"),
      ],
      warnings,
    },
  };
}
