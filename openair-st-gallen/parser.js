// The home page states the days in its title and, with the town, in its description. /line-up/ repeats the days in
// its description and has one card with the name, the day and the stage of each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark in brackets that the recipe does not know";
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

/** "1. bis 4. Juli 2027" */
function readDays(text, editionYear) {
  const days = /\b(\d{1,2})\. bis (\d{1,2})\. (\p{L}+) (\d{4})\b/u.exec(text);
  check(days, "A date line changed");
  const [, first, last, month, year] = days;
  check(Number(year) === editionYear, "A date line shows another edition");
  return { startDate: isoDate(first, month, year), endDate: isoDate(last, month, year) };
}

/** The title and both descriptions have to state the same days. The site writes "St.Gallen" without a space. */
function readFacts(home, bill, editionYear) {
  const title = read(home("head > title"));
  const [about, repeated] = [home, bill].map((html) =>
    html('meta[name="description"]').attr("content"),
  );
  check(title.startsWith("OpenAir St.Gallen - "), "The page title changed");
  const [facts, ...others] = [title, about, repeated].map((text) => readDays(text, editionYear));
  check(
    others.every((days) => JSON.stringify(days) === JSON.stringify(facts)),
    "The pages state different days",
  );
  const town = /\bin (St\. ?)?(\p{Lu}[\p{L}-]+) findet vom \d/u.exec(about);
  check(town, "The description has no town");
  return { ...facts, city: (town[1] ? "St. " : "") + town[2] };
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

/** "Sonntag, 4. Juli 2027 | Sitterbühne". Two small stages have no day yet. */
function readActs(html, { startDate, endDate }, editionYear) {
  check(read(html("h1")) === `Artists ${editionYear}`, "The line-up shows another edition");
  const names = html(".line-up-item")
    .toArray()
    .map((card) => {
      const when = read(html(card).find(".line-up-item__day-time-stage"));
      const days = [...when.matchAll(/(\d{1,2})\. (\p{L}+) (\d{4})/gu)];
      const dates = days.map(([, day, month, year]) => isoDate(day, month, year));
      check(
        dates.every((date) => startDate <= date && date <= endDate),
        "An act plays on another day",
      );
      return cleanName(read(html(card).find(".tile-label")));
    });
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && names.every(Boolean), "The cards of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [entry, page] = documents;
  const [home, bill] = documents.map(load);
  const facts = readFacts(home, bill, editionYear);
  const lineup = readActs(bill, facts, editionYear);
  const stopped = documents.some((document) => isStopped(document, editionYear));
  const evidence = ({ url, observedAt }, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: url, observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "openair-st-gallen",
      sourceUrl: entry.url,
      fetchedAt: entry.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The site never calls the bill complete, so it stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(entry, "startDate", "endDate", "city"),
        ...evidence(page, "startDate", "endDate", "status", "lineup"),
      ],
      warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    },
  };
}
