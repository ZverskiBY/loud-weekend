// The home page states the days and the town in its description, /ueber-uns/ in its first sentence.
// /kuenstler/ has one card with a picture and the name of each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark in brackets that the recipe does not know";
const PICTURE = "An act has a picture of another edition";
// One sentence at most. The point in "4. Juli" or "St.Gallen" does not end it.
const PART = "(?:\\d\\.|\\bSt\\.|[^.!?]){0,120}";
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|abgeblasen|abgebrochen|abbruch|gestrichen|insolven|konkurs|schweren herzens",
    "aussetz|ausgesetzt|entf[aä]ll|entfiel|ausf[aä]ll|auszufallen|ausgefallen\\b",
    `\\b(?:f(?:ällt|allen|iel(?:en)?)|setz(?:t|en)(?! sich))\\b${PART}\\baus\\b(?! de[mnr]\\b)`,
    `\\bsag(?:en|t)\\b${PART}\\bab\\b(?! (?:sofort|jetzt|heute|\\d))`,
    `pausier|(?:festival|zwangs)pause|\\b(?:macht|legt|machen|legen)\\b${PART}\\bpause\\b`,
    "verschieb|verschob|verleg(?:t|en|ung)|(?:ersatz|nachhol)termin|nachgeholt|umgezogen",
    `\\bneue[nrs]? (?:termine?|datum|ort|standort|gelände)\\b|\\bzieh(?:t|en)\\b${PART}\\bum\\b`,
    `\\b(?:nicht|erst)\\b${PART}\\b(?:statt|durch(?:ge|zu)?f|veranstalte)|\\bnicht (?:mehr )?geben\\b`,
    "\\b(?:keine?n?|no) (?:\\S+ ){0,2}?\\S*(?:festival|open ?air|oasg|ausgabe)\\b",
    "cancel|postpon|reschedul|called off|new dates?\\b",
    `(?:\\bnot|n['’]t|no longer)\\b${PART}(?:tak(?:e|ing) place|happen|go(?:ing)? ahead|be held)`,
  ].join("|"),
  "iu",
);
const MONTHS =
  "januar februar märz april mai juni juli august september oktober november dezember".split(" ");
// An entry with a word like OPEN, or of FILLERS alone, is no act: "Headliner TBA", "und viele mehr".
const OPEN =
  /^(?:tb[acd]|headliner|überraschung.*|geheim.*|folgt|folgen|platzhalter|placeholder)$/u;
const FILLERS = new Set(
  (
    "act acts and announced artist artists band bands be bald bekannt bekanntgegeben coming confirmed demnächst dj " +
    "gast gäste guest guests in kürze many mehr more mystery nn noch secret set show soon special support surprise " +
    "to und uvm viele weitere werden wird"
  ).split(" "),
);
const read = (node) => node.text().replace(/\s+/g, " ").trim();
// Scripts and pictures are most of a page and take time.
const load = ({ body }) =>
  cheerio.load(body.replace(/<(script|style|svg|video)\b[^]*?<\/\1>|<img\b[^>]*>/g, ""));

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** The visible text with the descriptions of the page and its pictures. A later year hints at a postponement. */
function isStopped({ body }, editionYear) {
  const source = body
    .replace(/<(script|style|svg)\b[^]*?<\/\1>/g, " ")
    .replace(/<[^>]* (?:alt|content)="([^"]*)"[^>]*>/g, " $1 ")
    .replace(/<\/?(?:b|em|i|span|strong|wbr)\b[^>]*>/g, "")
    .replace(/<[^>]*>/g, " ");
  const text = read(cheerio.load(source, null, false).root()).replace(/[\u00ad\u200b]/g, "");
  const later = new RegExp(`\\b(?:${editionYear + 1}|${editionYear + 2})\\b`);
  return STOPPED.test(text) || later.test(text);
}

function isoDate(day, month, year) {
  const number = MONTHS.indexOf(month.toLowerCase()) + 1;
  check(number, "The name of a month changed");
  return [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
}

function readFacts([, first, last, month, year, city], editionYear) {
  check(Number(year) === editionYear, "A date line shows another edition");
  return { startDate: isoDate(first, month, year), endDate: isoDate(last, month, year), city };
}

/** The description of the home page: "… vom 05.-07. August 2027 am Alten Rhein Lustenau!" */
function readHome(html, editionYear) {
  const title = read(html("head > title"));
  const years = title.match(/\b20\d\d\b/g) ?? [];
  check(title.startsWith("SZENE OPENAIR FESTIVAL 20"), "The page title changed");
  check(
    new Set(years).size === 1 && Number(years[0]) === editionYear,
    "The title has another year",
  );
  const line =
    /\bvom (\d{1,2})\. ?[-–] ?(\d{1,2})\. (\p{L}+) (\d{4}) am Alten Rhein (?:in )?(\p{Lu}\p{L}+)/u;
  const days = line.exec(html('meta[name="description"]').attr("content"));
  check(days, "The description of the home page changed");
  return readFacts(days, editionYear);
}

/** "Das Szene Openair in Lustenau findet 2027 vom 05. bis 07. August statt." */
function readAbout(html, editionYear) {
  const line =
    /^Das Szene Openair in (\p{Lu}\p{L}+) findet (\d{4}) vom (\d{1,2})\. bis (\d{1,2})\. (\p{L}+) statt\./u;
  const texts = html("h1 ~ p").toArray();
  const days = texts.map((text) => line.exec(read(html(text)))).find(Boolean);
  check(days, "The date line of the page about the festival changed");
  const [text, city, year, first, last, month] = days;
  return readFacts([text, first, last, month, year, city], editionYear);
}

/** Cut a country or the kind of a set in brackets. "Queen (Tribute)" stays a name of its own. */
function cleanName(label) {
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(label) ?? [];
  const isCountry = remark.split(/ ?[,/&-] ?/).every((code) => /^[A-Z]{2,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|acoustic|solo)$/i.test(remark);
  if (act && (isCountry || isSet)) return cleanName(act);
  return label.replace(/ [-–] (?:an? )?tribute to .*$/i, "");
}
const isUnclear = (name) => /.[([](?![^)\]]*(?:tribute|cover))[^)\]]*[)\]]$/i.test(name);

function isAct(name) {
  const words =
    name
      .toLowerCase()
      .replaceAll(".", "")
      .match(/[\p{L}\d]+/gu) ?? [];
  const text = words.filter((word) => !/^\d+$/.test(word));
  if (!text.length) return words.length > 0;
  return !text.some((word) => OPEN.test(word)) && !text.every((word) => FILLERS.has(word));
}

/** The picture and the name of each act. "30 JAHRE" before a name is its anniversary. */
function readActs(html) {
  check(read(html("h1.elementor-heading-title")) === "Künstler", "The page of the acts changed");
  const names = html("article.category-bands h2.elementor-portfolio-item__title")
    .toArray()
    .map((title) => cleanName(read(html(title)).replace(/^\d+ Jahre /i, "")));
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && names.every(Boolean), "The cards of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [entry, about, artists] = documents;
  const pages = documents.map(load);
  const facts = readHome(pages[0], editionYear);
  check(
    JSON.stringify(facts) === JSON.stringify(readAbout(pages[1], editionYear)),
    "The two pages state different days or towns",
  );
  const lineup = readActs(pages[2]);
  const stopped = documents.some((document) => isStopped(document, editionYear));
  // "Szene-Openair-2027_LEAP-no-credits.png" names its edition. An older one can mean an old card.
  const pictures = [...artists.body.matchAll(/\/Szene-Openair-(\d{4})_/gi)];
  const isMixed = pictures.some(([, edition]) => Number(edition) !== editionYear);
  const evidence = ({ url, observedAt }, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: url, observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "szene-openair",
      sourceUrl: entry.url,
      fetchedAt: entry.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The home page says "und viele mehr", so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(entry, "startDate", "endDate", "city"),
        ...evidence(about, "startDate", "endDate", "city"),
        ...evidence(artists, "status", "lineup"),
      ],
      warnings: [
        ...(stopped ? [NOTICE] : []),
        ...(lineup.some(isUnclear) ? [REMARK] : []),
        ...(isMixed ? [PICTURE] : []),
      ],
    },
  };
}
