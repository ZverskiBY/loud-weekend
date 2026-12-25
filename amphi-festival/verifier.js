// Reads the source text: days and town in the structured data of both pages, "XXI. Amphi-Festival -
// Tanzbrunnen Köln vom 24. bis 25. Juli 2027", and the acts in the rows of the timetable.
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
// Words that announce acts but name none.
const FILLER = new Set(
  (
    "a acts act and andere announced artist artists bald band bands be bekannt bekanntgegeben co coming come " +
    "confirmed demnächst der die ein eine folgen folgt gast gegeben geheime geheimer guest guests gäste headliner " +
    "headliners in infos kürze künstler many mehr more much mystery name namen names nn noch others plus secret set " +
    "show soon special stay surprise tba tbc tbd to tuned und uva uvm very viel viele vieles vielen weitere weiterer " +
    "werden wird überraschung überraschungsact überraschungsband überraschungsgast überraschungsgäste"
  ).split(" "),
);
/** "T.B.A. 2" and "... und viele mehr" have no other word. One word is enough in "20 weitere Highlights". */
function isPlaceholder(name) {
  // "t.b.a.", "n.n." and "u.v.m." are words as well.
  const plain = name.toLowerCase().replace(/\b([tnu])\. ?([bnv])\b\.? ?(?:([acdm])\b)?/g, "$1$2$3");
  const words = plain.match(/\p{L}+|^\d+$/gu) ?? [];
  return (
    words.every((word) => FILLER.has(word)) ||
    words.some((word) => /^(?:tb[acd]|weiterer?|folgt|folgen|überraschung.*)$/.test(word))
  );
}
// "Queen (US Tribute)" is not Queen. A name with such a remark stays whole.
const ANOTHER_ACT =
  "tribut|cover|revival|revue|homm?age|experience|orchest|symphon|perform|play|spiel|musi[ck]|proje[ck]t|show";
/** Only a remark of one word or a known one goes. With a longer one the programs differ, and a person decides. */
const REMARK = new RegExp(
  `(\\S)(?: [([](?!\\S*(?:${ANOTHER_ACT}))(?:[^\\s()[\\]]+|dj set|\\p{L}+ premiere)[)\\]])+$`,
  "iu",
);
const MONTHS =
  "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(" ");
const decode = (html) => cheerio.load(html).text().replace(/\s+/g, " ").trim();
/** The whole page with its structured data, its sharing text and the descriptions of its pictures. */
function sourceText({ body }) {
  const html = body.replace(/<(script|style)\b(?![^>]*ld\+json)[^]*?<\/\1>/g, " ");
  const hidden = [...html.matchAll(/ (?:alt|content|title)="([^"]*)"/g)].map(([, text]) => text);
  return decode([html.replace(/<[^>]*>/g, " "), ...hidden].join(" . ")).replace(/\u00ad/g, "");
}

function readEdition({ body }) {
  const [, json] = /<script type="application\/ld\+json"[^>]*>([^]*?)<\/script>/.exec(body);
  const site = JSON.parse(json)["@graph"].find((item) => item["@type"] === "WebSite");
  const line =
    /Amphi-Festival - Tanzbrunnen (\p{Lu}\p{L}+) vom (\d{1,2})\. bis (\d{1,2})\. (\p{L}+) (\d{4})$/u.exec(
      site.description,
    );
  const month = line && MONTHS.indexOf(line[4]) + 1;
  if (!month) return;
  const [excerpt, city, first, last, , year] = line;
  const date = (day) =>
    [year, ...[String(month), day].map((part) => part.padStart(2, "0"))].join("-");
  return { excerpt, city, startDate: date(first), endDate: date(last), year: Number(year) };
}

/** One table for each day: its class has the day, and the link of each row has the act. */
function readTimetable({ body }) {
  const tables = body.match(/js-isotope-day-\d{8}">[^]*?<\/table>/g) ?? [];
  const names = tables
    .flatMap((table) => [...table.matchAll(/<td class="col-md-5">\s*<a [^>]*?title="([^"]*)"/g)])
    .map(([, title]) => decode(title).replace(REMARK, "$1"))
    .filter((name) => !isPlaceholder(name));
  const days = tables.map((table) =>
    table.slice(15, 23).replace(/(\d{4})(\d\d)(\d\d)/, "$1-$2-$3"),
  );
  return { days, lineup: [...new Set(names)].sort() };
}

function parse({ documents }) {
  const [home, program] = documents;
  const edition = readEdition(home);
  const { days, lineup } = readTimetable(program);
  if (!edition || JSON.stringify(edition) !== JSON.stringify(readEdition(program)))
    return { status: "withheld" };
  const { excerpt, city, startDate, endDate, year } = edition;
  if (!lineup.length || days.some((day) => day < startDate || endDate < day))
    return { status: "withheld" };
  const claim = ({ stepId: role }, field, value, text) => ({ field, value, role, excerpt: text });
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: documents.some((page) => STOPPED.test(sourceText(page))) ? [NOTICE] : [],
    claims: [
      claim(home, "city", city, excerpt),
      claim(home, "status", "partial", excerpt),
      claim(program, "startDate", startDate, excerpt),
      claim(program, "endDate", endDate, excerpt),
      // An excerpt has at most 2,000 characters.
      claim(program, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
    ],
  };
}
