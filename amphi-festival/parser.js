// /programm/line-up/ has one card for each act below the heading of its day.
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
const read = (node) => node.text().replace(/\s+/g, " ").trim();
/** All text of a page. A notice can stand above the menu too. */
const visible = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&shy;|\u00ad/g, "")
    .replace(/\s+/g, " ");

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** "Line-Up - Amphi Festival 2027 - Tanzbrunnen Köln" */
function readCity(html, page, editionYear) {
  const title = /<title>([^<]+) - Amphi Festival (\d{4}) - Tanzbrunnen (\p{Lu}\p{L}+)</u.exec(html);
  check(title?.[1] === page, "The page title changed");
  check(Number(title[2]) === editionYear, "The page title shows another edition");
  return title[3];
}

/** The mark "*" of a first show at this festival goes, and so does the remark in "Name (UK)". */
const readName = (link) => read(link).replace(/ ?\*$/, "").replace(REMARK, "$1");

function readDays(program) {
  // The timetable below the cards repeats every act twice.
  const section = /<div [^>]*id="cards">[^]*?(?=<div [^>]*id="list">)/.exec(program);
  check(section, "The line-up page changed");
  const html = cheerio.load(section[0]);
  const days = html("h2")
    .toArray()
    .map((heading) => {
      const day = /^\p{L}+ (\d{2})\.(\d{2})\.(\d{4})$/u.exec(read(html(heading)));
      check(day, "The heading of a day changed");
      const links = html(heading).parent().find(".act a.stretched-link").toArray();
      return {
        date: `${day[3]}-${day[2]}-${day[1]}`,
        names: links.map((link) => readName(html(link))),
      };
    });
  const names = days.flatMap((day) => day.names);
  check(names.length === html(".act").length, "An act has no day");
  return { dates: days.map(({ date }) => date).sort(), names };
}

/** "24.-25.7.2027 | Tanzbrunnen Köln" above the current news. The next news may not have it. */
function readHomeLine(home) {
  const line = /(\d{1,2})\.-(\d{1,2})\.(\d{1,2})\.(\d{4}) \|/.exec(home);
  if (!line) return [];
  const [first, last, month] = line.slice(1, 4).map((part) => part.padStart(2, "0"));
  return [first, last].map((day) => [line[4], month, day].join("-"));
}

function parse({ editionYear, documents }) {
  const pages = documents.map(({ body }) =>
    body.replace(/<(script|style)\b[^]*?<\/\1>/g, "").replace(/&nbsp;|\u00a0/g, " "),
  );
  const [home, program] = pages;
  const city = readCity(home, "Startseite", editionYear);
  check(city === readCity(program, "Line-Up", editionYear), "Two pages name different towns");
  const { dates, names } = readDays(program);
  const [startDate, endDate] = [dates[0], dates.at(-1)];
  check(startDate < endDate && startDate.startsWith(`${editionYear}-`), "The days changed");
  const [first = startDate, last = endDate] = readHomeLine(home);
  check(first === startDate && last === endDate, "Two pages show different days");
  // The site sorts the acts of each day by name. One order for all acts does not change with set times.
  const lineup = [...new Set(names)].filter((name) => !PLACEHOLDER.test(name)).sort();
  check(lineup.length && lineup.every(Boolean), "The cards of the acts changed");
  const stopped = pages.some((html) => STOPPED.test(visible(html)));
  const evidence = ({ url, observedAt }, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: url, observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "amphi-festival",
      sourceUrl: documents[0].url,
      fetchedAt: documents[0].observedAt,
      observedEditionYears: [editionYear],
      startDate,
      endDate,
      city,
      // More acts can follow, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(documents[0], "city", "status"),
        ...evidence(documents[1], "startDate", "endDate", "lineup"),
      ],
      warnings: stopped ? [NOTICE] : [],
    },
  };
}
