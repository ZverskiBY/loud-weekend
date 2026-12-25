// The home page states the place and the days in one line. /bands/ has one card for each act with its
// name, its stage and its day.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// A cancellation, a postponement or a move. " … " stands for up to twelve other words.
const STOPPED = new RegExp(
  [
    "absag|abgesagt|abzusagen|abgeblasen|gestrichen|aussetz|insolven|schweren herzens",
    "verschieb|verschob|verleg(?:t|en|ung)|(?:ersatz|nachhol|neue[nr]? )termin|nachgeholt",
    "entfäll|entfiel|entfallen|ausfall|ausfäll|ausgefallen\\b|\\b(?:fällt|fiel) … aus\\b",
    "pausier|(?:festival|zwangs)pause|\\b(?:macht|legt|machen|legen) … pause\\b",
    "\\b(?:nicht|erst) … (?:statt|durch(?:ge|zu)?f|veranstaltet)|\\bnicht (?:mehr )?geben\\b",
    "\\b(?:keine?n?|no) (?!ander)(?:\\S+ ){0,2}?\\S*(?:festival|taubertal|open air|ausgabe)\\b(?![- ]ticket)",
    "cancel|postpon|reschedul|called off|\\b(?:not|won.t) … (?:tak(?:e|ing) place|happen|go(?:ing)? ahead)",
  ]
    .join("|")
    .replaceAll(" … ", "\\S? (?:\\S+ ){0,12}?"),
  "iu",
);
const MONTHS =
  "januar februar märz april mai juni juli august september oktober november dezember".split(" ");
// An entry that is no act, in small letters without signs: "", "tba", "noch mehr bands".
const PLACEHOLDER = new RegExp(
  [
    "^$|(?:^| )t ?b ?[acd]\\b|^n ?n$|^u ?v ?m$|^(?:weitere|geheim|platzhalter|placeholder)",
    "^(?:noch|mehr|bald|demnächst|in kürze|coming soon|stay tuned)\\b|^more (?:acts|bands|to come)\\b",
    "^(?:and |und |many |viele )*(?:more|mehr|weitere)$|^(?:und |viele )+(?:mehr|weitere)",
    "^(?:secret|surprise|special|mystery) (?:act|band|gast|guest|set|show)s?\\b|^surprise$",
    "überraschung|\\bheadliner\\b|\\bfolg(?:t|en)\\b|^(?:act|artist|band|gast|guest)(?: \\d+)?$",
    "\\b(?:be|wird|werden) (?:\\S+ )*(?:announced|confirmed|bekannt|angekündigt|verkündet)",
  ].join("|"),
  "u",
);
const read = (node) => node.text().replace(/\s+/g, " ").trim();
const UNREAD = /<(script|style|svg)\b[^]*?<\/\1>|<img\b[^>]*>/g;

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Only the title and the part between the navigation and the footer. A small page needs less time. */
function load({ body }) {
  const title = /<title>[^<]*<\/title>/.exec(body)?.[0];
  const content = body.slice(body.indexOf("</header>"), body.lastIndexOf("<footer"));
  return cheerio.load(title + content.replace(UNREAD, ""));
}

/** A bold word or a soft hyphen does not split the text, every other tag does. */
function isStopped({ body }, editionYear) {
  const source = body
    .replace(UNREAD, " ")
    .replace(/<\/?(?:a|b|em|i|span|strong|u|wbr)\b[^>]*>/g, "")
    .replace(/<[^>]*>/g, " ");
  const letters = cheerio
    .load(source)
    .text()
    .normalize("NFC")
    .replace(/[\u00ad\u200b]/g, "");
  const text = letters.replace(/\s+/g, " ");
  // The next year on a page of this edition is a hint of a postponement.
  return STOPPED.test(text) || new RegExp(`\\b${editionYear + 1}\\b`).test(text);
}

function isoDate(year, month, day) {
  const number = MONTHS.indexOf(month.toLowerCase()) + 1;
  check(number, "Unknown month");
  return [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
}

/** "Rothenburg ob der Tauber / 5. bis 8. August 2027" */
function readLine(html, editionYear) {
  const form = /^(\p{Lu}[\p{L} ]+) \/ (\d{1,2})\. bis (\d{1,2})\. (\p{L}+) (\d{4})$/u;
  const lines = html("p")
    .toArray()
    .map((line) => form.exec(read(html(line))))
    .filter(Boolean);
  check(lines.length === 1, "The line with the place and the days changed");
  const [, city, first, last, month, year] = lines[0];
  check(Number(year) === editionYear, "The home page shows another edition");
  return { startDate: isoDate(year, month, first), endDate: isoDate(year, month, last), city };
}

/** A remark in brackets is not a part of the name. "Name (Tribute)" could mean the original artist. */
function readName(label) {
  check(!/[([][^)\]]*tribute(?! to\b)/i.test(label), "A tribute needs a person");
  return label
    .replace(/(?: [([][^()[\]]*[)\]])+$/, "")
    .replace(/ [-–] (?:an? )?tribute to .*$/i, "");
}

const isPlaceholder = (name) =>
  PLACEHOLDER.test(
    name
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\d]+/gu, " ")
      .trim(),
  );

/** "Samstag, 7. August", perhaps with the year. A new act may have no day yet. */
function readDay(text, editionYear) {
  if (!text) return;
  const day = /^(?:\p{L}+, )?(\d{1,2})\. (\p{L}+)(?: (\d{4}))?$/u.exec(text);
  check(day, "The day of an act changed");
  return isoDate(day[3] ?? editionYear, day[2], day[1]);
}

/** "Die Ärzte" above "Taubertal Stage" and the day. */
function readActs(html, editionYear, { startDate, endDate }) {
  const names = html(`a[href*="/bands_${editionYear}/"]`)
    .toArray()
    .map((link) => {
      const card = html(link);
      const date = readDay(read(card.find("h4")), editionYear);
      check(!date || (startDate <= date && date <= endDate), "An act plays on another day");
      return readName(read(card.find("h3")));
    });
  const acts = [...new Set(names)].filter((name) => !isPlaceholder(name));
  check(acts.length && names.every(Boolean), "The artist cards changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [home, bands] = documents;
  const [homePage, bandsPage] = documents.map(load);
  check(
    read(homePage("head > title")).startsWith(`Taubertal-Festival ${editionYear} – `) &&
      read(bandsPage("head > title")) === `Bands ${editionYear} – Line-up Taubertal-Festival`,
    "A page title shows another edition",
  );
  const facts = readLine(homePage, editionYear);
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "taubertal-festival",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // Both pages say that more acts follow, so the bill stays open.
      status: "partial",
      lineup: readActs(bandsPage, editionYear, facts),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city", "status"),
        ...evidence(bands, "lineup"),
      ],
      warnings: documents.some((page) => isStopped(page, editionYear)) ? [NOTICE] : [],
    },
  };
}
