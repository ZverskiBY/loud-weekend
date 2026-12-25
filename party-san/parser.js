// Each page states the days and the place in its picture banner. /bands-2027 has one card for each act,
// /news lists the acts under "Billing 2027". An act counts as soon as both pages link to it.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// A cancellation, a postponement or a move. " … " stands for up to twelve other words.
const STOPPED = new RegExp(
  [
    "absag|abgesagt|abzusagen|abgeblasen|gestrichen|aussetz|insolven|schweren herzens",
    "verschieb|verschob|verleg(?:t|en|ung)|(?:ersatz|nachhol|neue[nr]? )termin|nachgeholt",
    "entfäll|entfiel|entfallen|ausfall|ausfäll|ausgefallen\\b|\\b(?:fällt|fiel) … aus\\b",
    "pausier|(?:festival|zwangs)pause|\\b(?:macht|legt|machen|legen) … pause\\b",
    "\\b(?:nicht|erst) … (?:statt|durch(?:ge|zu)?f|veranstaltet)|\\bnicht (?:mehr )?geben\\b",
    "\\b(?:keine?n?|no) (?!ander)(?:\\S+ ){0,2}?\\S*(?:festival|party\\.san|open air|ausgabe)\\b(?![- ]ticket)",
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
const UNREAD = /<(script|style)\b[^]*?<\/\1>|<img\b[^>]*>/g;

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

/** "05.-07. August 2027" above "Schlotheim, Flugplatz Obermehler", the same on several pictures. */
function readBanner(html, editionYear) {
  const only = (selector, form) => {
    const texts = html(selector)
      .toArray()
      .map((slide) => read(html(slide)))
      .filter((text) => form.test(text));
    check(new Set(texts).size === 1, "The banner changed");
    return form.exec(texts[0]);
  };
  const days = /^(\d{1,2})\. ?- ?(\d{1,2})\. (\p{L}+) (\d{4})$/u;
  const [, first, last, month, year] = only("h1.carousel-item-header", days);
  const [, city] = only("h2.carousel-item-subheader", /^(\p{Lu}[\p{L} -]*\p{L}), Flugplatz/u);
  const number = MONTHS.indexOf(month.toLowerCase()) + 1;
  check(number && Number(year) === editionYear, "The banner shows another edition");
  const date = (day) => [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { startDate: date(first), endDate: date(last), city };
}

/** A remark in brackets is not a part of the name. "NAME (Tribute)" could mean the original artist. */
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

function readActs(bands, news, editionYear) {
  const own = `a[href^="/banddetail/${editionYear}-"]`;
  const billing = news(".tx-psoabilling-pi1").filter(
    (_, list) => read(news(list).find("h1")) === `Billing ${editionYear}`,
  );
  const announced = new Set(
    billing
      .find(own)
      .toArray()
      .map((act) => news(act).attr("href")),
  );
  const names = bands(`main .card h3 ${own}`)
    .toArray()
    .filter((act) => announced.has(bands(act).attr("href")))
    .map((act) => readName(read(bands(act))));
  const acts = [...new Set(names)].filter((name) => !isPlaceholder(name));
  check(acts.length && names.every(Boolean), "The cards or the billing changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [entry, page] = documents;
  const [bands, news] = documents.map(load);
  const title = `Bands ${editionYear} - Party.San Metal Open Air`;
  check(read(bands("head > title")) === title, "The page shows another edition");
  const facts = readBanner(bands, editionYear);
  check(
    JSON.stringify(facts) === JSON.stringify(readBanner(news, editionYear)),
    "The two pages differ",
  );
  const evidence = (document, ...fields) =>
    fields.map((field) => ({
      field,
      sourceUrl: document.url,
      observedAt: document.observedAt,
    }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "party-san",
      sourceUrl: entry.url,
      fetchedAt: entry.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The organizer announces the bands in waves, so the bill stays open.
      status: "partial",
      lineup: readActs(bands, news, editionYear),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(entry, "startDate", "endDate", "city", "status", "lineup"),
        ...evidence(page, "startDate", "endDate", "city", "lineup"),
      ],
      warnings: documents.some((page) => isStopped(page, editionYear)) ? [NOTICE] : [],
    },
  };
}
