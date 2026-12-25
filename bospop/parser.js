// The header of both pages has the date line. /programma/ has one card with the day and the name of each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "A name has a remark in brackets that the recipe does not know";
const STOPPED = [
  // "schuift door", "stellen wij het festival uit", "gaat helaas niet door", "vindt dit jaar niet plaats"
  /annul|cancel|postpon|afgelast|aflast|afgeblazen|afblazen|geschrapt|schrappen|vervalt|vervallen|opgeschort/i,
  /uitgesteld|uitstel|verplaats|verhui[sz]|schuift|schuiven|schoven|verzet naar|(?:nieuwe|andere|latere) dat(?:a|um)/i,
  /later moment|nader order|overgeslagen|overslaan|tussenjaar|pauze|onmogelijk|failliet|faillissement|stekker/i,
  /\b(?:gelast(?:en)?|bla(?:as|zen))\b[^.!?]{0,60}\baf\b|\bstel(?:t|len)\b[^.!?]{0,60}\buit\b/i,
  /\bsla(?:at|an)\b[^.!?]{0,40}\bover\b|\bkomt er (?:\S+ ){0,3}n[ií][eé]t\b|bospop stopt|stopt ermee|houdt op/i,
  /\bn[ií][eé]t (?:\S+ ){0,2}door|\bgeen (?:bospop|festival|doorgang|(?:\S+ ){0,2}editie)/i,
  /\bn[ií][eé]t\b[^.!?]{0,60}\b(?:plaats|gehouden|houden|georganiseerd|organiseren|haalbaar|lukken)/i,
];
/** A later year says the same without these words, for example "Tot in 2028!". */
const isStopped = (words, year) =>
  STOPPED.some((form) => form.test(words)) || words.split(/\D+/).includes(String(year + 1));
const MONTHS =
  "januari februari maart april mei juni juli augustus september oktober november december";
const DAYS = "zondag maandag dinsdag woensdag donderdag vrijdag zaterdag".split(" ");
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
// The markup of these pages is long and deep. A document tree of a whole page would take seconds.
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

function isoDate(year, month, day) {
  const number = MONTHS.split(" ").indexOf(month.toLowerCase()) + 1;
  check(number, "The name of the month changed");
  return [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
}

/** "9-10-11 JULI 2027 | WEERT" stands in the header of every page. */
function readHeader({ body }, editionYear) {
  const [header] = /<header\b[^]*?<\/header>/.exec(body);
  const line = /^(\d{1,2})-(?:\d{1,2}-)*(\d{1,2}) (\p{L}+) (\d{4}) \| (\p{L}+)$/u.exec(
    text(/<span class="elementor-heading-title[^>]*>[^<]*/.exec(header)[0]),
  );
  check(line, "The date line changed");
  const [, first, last, month, year, town] = line;
  check(Number(year) === editionYear, "The date line shows another edition");
  return {
    startDate: isoDate(year, month, first),
    endDate: isoDate(year, month, last),
    city: town[0] + town.slice(1).toLowerCase(),
  };
}

function readActs({ body }, { startDate, endDate }) {
  // Some acts can play for the campers on the evening before. Those do not belong to the published days.
  const eve = new Date(Date.parse(startDate) - 86400000).toISOString().slice(0, 10);
  const form =
    /<span class="elementor-heading-title[^>]*>(\p{L}+) (\d{1,2}) (\p{L}+)<[^]*?<h3 [^>]*>([^<]+)<\/h3>/u;
  const cards = body.split(" type-artiest ").slice(1);
  const names = cards.flatMap((card) => {
    const parts = form.exec(card);
    check(parts, "A card has no day or no name");
    const [, weekday, day, month, name] = parts;
    const date = isoDate(startDate.slice(0, 4), month, day);
    check(
      DAYS[new Date(date).getUTCDay()] === weekday && eve <= date && date <= endDate,
      "An act plays on another day",
    );
    return date === eve ? [] : cleanName(text(name));
  });
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && names.every(Boolean), "The cards of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [home, programme] = documents;
  const [facts, repeated] = documents.map((page) => readHeader(page, editionYear));
  check(JSON.stringify(facts) === JSON.stringify(repeated), "The two pages have other dates");
  check(
    programme.body.includes(`<title>Programma Bospop ${editionYear} |`),
    "The programme shows another edition",
  );
  const lineup = readActs(programme, facts);
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "bospop",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The programme says that more names will follow, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city", "lineup"),
        ...evidence(programme, "status", "lineup"),
      ],
      warnings: [
        ...(documents.some((page) => isStopped(visible(page), editionYear)) ? [NOTICE] : []),
        ...(lineup.some(isUnclear) ? [REMARK] : []),
      ],
    },
  };
}
