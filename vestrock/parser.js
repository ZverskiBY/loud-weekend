// The header of every page has the date line. The English and the Dutch list have one card for each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "A name has a remark in brackets that the recipe does not know";
const STOPPED = [
  // "schuift door", "stellen wij het festival uit", "gaat helaas niet door", "vindt dit jaar niet plaats"
  /annul|cancel|postpon|afgelast|aflast|afgeblazen|afblazen|geschrapt|schrappen|vervalt|vervallen|opgeschort/i,
  /uitgesteld|uitstel|verplaats|verhui[sz]|schuift|schuiven|schoven|verzet naar|(?:nieuwe|andere|latere) dat(?:a|um)/i,
  /later moment|nader order|overgeslagen|overslaan|tussenjaar|pauze|onmogelijk|failliet|faillissement|stekker/i,
  /\b(?:gelast(?:en)?|bla(?:as|zen))\b[^.!?]{0,60}\baf\b|\bstel(?:t|len)\b[^.!?]{0,60}\buit\b/i,
  /\bsla(?:at|an)\b[^.!?]{0,40}\bover\b|\bkomt er (?:\S+ ){0,3}n[ií][eé]t\b|vestrock stopt|stopt ermee|houdt op/i,
  /\bn[ií][eé]t (?:\S+ ){0,2}door|\bgeen (?:vestrock|festival|doorgang|(?:\S+ ){0,2}editie)/i,
  /\bn[ií][eé]t\b[^.!?]{0,60}\b(?:plaats|gehouden|houden|georganiseerd|organiseren|haalbaar|lukken)/i,
  // "called the festival off", "is moved to 2028", "will not take place", "there is no VESTROCK"
  /reschedul|scrapped|suspended|delayed|pushed (?:back|to)|put off|new date|later date|further notice/i,
  /\bcall(?:ed|ing)? (?:\S+ ){0,3}off\b|\bmov(?:e|ed|ing) (?:\S+ ){0,3}to\b|\btak(?:es?|ing) a break|hiatus/i,
  /\bno (?:vestrock|festival|(?:\S+ ){0,2}edition)|\bskip(?:s|ping)? (?:a |this |20)|fallow year|year off/i,
  /(?:not|n['’]t|no longer|unable to)\b[^.!?]{0,60}\b(?:tak(?:e|ing) place|go(?:ing)? ahead|held|hold|happen)/i,
  /(?:not|n['’]t|no longer|unable to)\b[^.!?]{0,60}\b(?:organi[sz]e|host|proceed)/i,
];
/** A later year says the same without these words, for example "Tot in 2028!". */
const isStopped = (words, year) =>
  STOPPED.some((form) => form.test(words)) || words.split(/\D+/).includes(String(year + 1));
const MONTHS =
  "januari februari maart april mei juni juli augustus september oktober november december";
// Announcements and acts without a name have one of these words, or no other words than the fillers.
const OPEN =
  /\b(?:tb[acd]|n[nt]b|volgt|volgen|binnenkort|bekend(?:gemaakt)?|aangekondigd|announced|winnaar)\b/;
const FILLERS = new Set(
  (
    "aan aangevuld act acts andere anderen artiest artiesten band bands bepalen bevestigen een één en enkele " +
    "extra geheim geheime headliner headliners kondigen laatste later lineup lokale maken meer naam nader namen " +
    "nieuwe nog onder optreden programma speciale te veel vele verrassing verrassingsact verrassingsoptreden " +
    "voorbehoud worden wordt vrijdag zaterdag zondag and announcement artist artists be come coming confirmed " +
    "guest guests local many more mystery name names other others secret set soon special stay surprise to tuned " +
    "unknown friday saturday sunday"
  ).split(" "),
);
/** "Geheime act", "T.B.A.", "Headliner TBA" and "Nog enkele namen" are no acts. */
function isAct(name) {
  const label = name.toLowerCase().replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1");
  const words = label.match(/\p{L}+/gu) ?? [];
  if (!words.length) return /\d/.test(label);
  return !OPEN.test(label) && words.some((word) => !FILLERS.has(word));
}
/** Cut a country or the kind of a set in brackets. Every other remark stays a part of the name. */
function cleanName(name) {
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(name) ?? [];
  const isCountry = remark.split(/[ ,/&-]+/).every((code) => /^[A-Z]{2,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|acoustic|solo)$/i.test(remark);
  return act && (isCountry || isSet) ? cleanName(act) : name;
}
/** "Queen (tributeband)" is a name of its own. Another remark can mean the same, so a person has to look. */
const isUnclear = (name) => /[([]/.test(name) && !/tribute|cover/i.test(name);
// Only text goes to cheerio: a document tree of every page would take seconds with a longer bill.
const text = (source) =>
  cheerio
    .load(source.replace(/<[^>]*>/g, " "), null, false)
    .text()
    .replace(/\s+/g, " ")
    .trim();
const visible = ({ body }) => text(body.replace(/<(script|style|noscript)\b[^]*?<\/\1>/g, " "));

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** "28 - 29 - 30 mei 2027", in Dutch on the English pages too. */
function readDates({ body }, editionYear) {
  const line =
    /<div class="page-header__date">\s*(\d{1,2}) - (?:\d{1,2} - )*(\d{1,2}) (\p{L}+) (\d{4})\s*</u.exec(
      body,
    );
  check(line, "The date line changed");
  const [, first, last, month, year] = line;
  const number = MONTHS.split(" ").indexOf(month.toLowerCase()) + 1;
  check(number && Number(year) === editionYear, "The date line shows another edition");
  const date = (day) => [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { startDate: date(first), endDate: date(last) };
}

function readActs({ body }, { startDate, endDate }) {
  const [, edition] = /<meta property="og:title" content="([^"]*)"/.exec(body);
  check(/<title>Line-up - [^<]* \| VESTROCK<\/title>/.test(body), "The title of the list changed");
  check(edition === startDate.slice(0, 4), "The list shows another edition");
  const form = /<span class="act__date">([^]*?)<\/span>[^]*?<h4 [^>]*>([^<]+)<\/h4>/;
  const cards = body.split('<li class="act-list__item">').slice(1);
  const names = cards.map((card) => {
    const [, label, name] = form.exec(card) ?? [];
    const day = label && /^\p{L}+ (\d{2})\/(\d{2})$/u.exec(text(label));
    check(day, "A card has no day or no name");
    const date = `${edition}-${day[2]}-${day[1]}`;
    check(startDate <= date && date <= endDate, "An act plays on another day");
    return cleanName(text(name));
  });
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && names.every(Boolean), "The cards of the acts changed");
  return acts;
}

const same = (values) =>
  values.every((value) => JSON.stringify(value) === JSON.stringify(values[0]));

function parse({ editionYear, documents }) {
  const [home, ...lists] = documents;
  const dates = documents.map((page) => readDates(page, editionYear));
  check(same(dates), "The pages have other dates");
  const lineups = lists.map((page) => readActs(page, dates[0]));
  check(same(lineups), "The two languages have other acts");
  const [lineup] = lineups;
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "vestrock",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...dates[0],
      // Nothing says that the bill is complete, so it stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: lists.flatMap((page) => evidence(page, "startDate", "endDate", "status", "lineup")),
      warnings: [
        ...(documents.some((page) => isStopped(visible(page), editionYear)) ? [NOTICE] : []),
        ...(lineup.some(isUnclear) ? [REMARK] : []),
      ],
    },
  };
}
