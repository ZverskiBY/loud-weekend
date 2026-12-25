// Each page has the days and the place in its header line. /line-up/ has one card for each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// One sentence at most. The point in "24. Juli" does not end it.
const PART = "(?:\\d\\.|[^.!?]){0,80}";
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|abbruch|abgebrochen|entf[aä]ll|entfiel|gestrichen|insolven|\\baus für (?:das|den|unser)\\b",
    "ausf[aä]ll|auszufallen|ausgefallen\\b|aussetz|ausgesetzt|\\bpaus(?:e\\b|ier)|festivalpause",
    `\\b(?:f(?:ällt|allen|iel(?:en)?)|setz(?:t|en)(?! sich))\\b${PART}\\baus\\b(?! de[mnr]\\b)`,
    `\\bsag(?:en|t)\\b${PART}\\bab\\b(?! (?:sofort|jetzt|heute|\\d))`,
    "verschieb|verschob|verleg|(?:ersatz|nachhol)termin|nachgeholt|umgezogen|\\b20(?:2[89]|3\\d)\\b",
    "\\bneue[nrs]? (?:termin|datum|ort|standort|location|gelände)\\b|\\bzieh(?:t|en)\\b[^.!?,]{0,40}\\bum\\b",
    `\\b(?:nicht|erst)\\b${PART}\\b(?:statt|durchgeführt|durchführen|veranstaltet)`,
    "\\b(?:kein|no) (?!ander|other)(?:\\S+ ){0,2}(?:festival|open[ -]air|deichbrand|amphi)\\b",
    "cancel|postpon|reschedul|called off|new dates?\\b",
    `(?:not|n['’]t|no longer)\\b${PART}(?:tak(?:e|ing) place|go(?:ing)? ahead|be held|happen)`,
  ].join("|"),
  "iu",
);
/** "Secret Headliner", "T.B.A.", "+ 40 more" and "Weitere Acts folgen" name no act. */
const PLACEHOLDER = new RegExp(
  [
    "^[^\\p{L}\\d]*$|\\bt\\.? ?b\\.? ?[acd]\\b|^n\\. ?n\\.?$|to be (?:announced|confirmed)|coming soon|stay tuned",
    "\\b(?:folg(?:t|en)|weitere[nrs]?|demnächst|uvm)\\b|u\\. ?v\\. ?[am]\\.|in kürze|\\bwird noch\\b|bekannt ?ge",
    "^\\P{L}*(?:(?:und|and|plus|bald|noch|viele?[sr]?|many|much)\\P{L}+)*(?:mehr|more|andere|others)" +
      "(?: (?:acts?|bands?|artists?|künstler|namen?|names?|infos|to come|soon)\\b.*)?\\P{L}*$",
    "^(?:very |ein |a )?(?:geheime[rs]?|mystery|secret|special|surprise) " +
      "(?:acts?|bands?|gast|gäste|guests?|gigs?|headliners?|sets?|shows?)\\b",
    "überraschung|^(?:co-?)?headliner\\b",
  ].join("|"),
  "iu",
);
// "Queen (US Tribute)" is not Queen. A name with such a remark stays whole.
const ANOTHER_ACT =
  "tribut|cover|revival|revue|homm?age|experience|orchest|symphon|perform|play|spiel|musi[ck]|proje[ck]t|show";
/** Any other remark at the end goes: "(UK)", "[Live]". */
const REMARK = new RegExp(`(\\S)(?: [([](?![^)\\]]*(?:${ANOTHER_ACT}))[^()[\\]]*[)\\]])+$`, "iu");

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** "15. – 18.07.2027" and "Cuxhaven/Nordholz" */
function readDates(html, editionYear) {
  const [days, place] = [...html.matchAll(/Stage__metaText">([^<]*)</g)].map(([, text]) => text);
  const line = /^(\d{1,2})\. – (\d{1,2})\.(\d{2})\.(\d{4})$/.exec(days);
  check(line && place === "Cuxhaven/Nordholz", "The header line changed");
  const [, first, last, month, year] = line;
  check(Number(year) === editionYear, "The header line shows another edition");
  const date = (day) => [year, month, day.padStart(2, "0")].join("-");
  return { startDate: date(first), endDate: date(last) };
}

/** Every card has the first day today, so a day only shows that the card belongs to this edition. */
function readActs(html, { startDate, endDate }) {
  const cards = cheerio.load(html)('.m-lineup__card[data-category-name="Konzert"]').toArray();
  const names = cards.map(({ attribs }) => {
    const { "data-search": name = "", "data-day": day } = attribs;
    check(!day || (startDate <= day && day <= endDate), "An act plays on another day");
    return name.replace(/\s+/g, " ").trim().replace(REMARK, "$1");
  });
  const acts = [...new Set(names)].filter((name) => !PLACEHOLDER.test(name));
  check(acts.length && acts.every(Boolean), "The cards of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [home, news, lineupPage] = documents;
  // Drawings, pictures and scripts make up most of a page.
  const pages = documents.map(({ body }) =>
    body.replace(/<(script|style|svg|picture)\b[^]*?<\/\1>/g, "").replace(/&shy;|\u00ad/g, ""),
  );
  check(
    pages[0].includes(`<title>DEICHBRAND Festival ${editionYear}</title>`),
    "The home page shows another edition",
  );
  const [dates, ...others] = pages.map((html) => readDates(html, editionYear));
  check(
    others.every((other) => JSON.stringify(other) === JSON.stringify(dates)),
    "Two pages show different days",
  );
  const stopped = pages.some((html) =>
    STOPPED.test(html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")),
  );
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "deichbrand-festival",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...dates,
      // The news says that the bill grows until the festival, so it stays open.
      status: "partial",
      lineup: readActs(pages[2], dates),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(news, "startDate", "endDate", "status"),
        ...evidence(lineupPage, "lineup"),
      ],
      warnings: stopped ? [NOTICE] : [],
    },
  };
}
