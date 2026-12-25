// Reads the text of the cards without their tags, such as "Sat 29/05 Big Special Saturday" and
// "za 29/05 Big Special zaterdag". The first and the last day of the acts are the days of the festival,
// and a date has its weekday only in the right year. The large date line of the home page may not differ.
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
const DAYS = {
  en: "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" "),
  nl: "zondag maandag dinsdag woensdag donderdag vrijdag zaterdag".split(" "),
};
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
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
const plain = (source) =>
  cheerio
    .load(
      source.replace(/<(script|style|noscript)\b[^]*?<\/\1>/g, " ").replace(/<[^>]*>/g, " "),
      null,
      false,
    )
    .text()
    .replace(/\s+/g, " ")
    .trim();

/** The facts of one list, and for each fact the text that shows it. */
function readList({ body }) {
  const [, language, title] = /<html lang="(en|nl)">[^]*?<title>([^<]*)<\/title>/.exec(body);
  const [, year] = /<meta property="og:title" content="(\d{4})"/.exec(body);
  const form = new RegExp(`^\\p{L}+ (\\d\\d)/(\\d\\d) (.+) (${DAYS[language].join("|")})\\b`, "u");
  const cards = body.match(/<a class="act [^>]*>[^]*?<\/a>/g).map((card) => {
    const [text, day, month, name, weekday] = form.exec(plain(card));
    const date = `${year}-${month}-${day}`;
    if (DAYS[language][new Date(date).getUTCDay()] !== weekday) throw new Error("Another year");
    return { text, date, name: cleanName(name) };
  });
  const dates = cards.map(({ date }) => date).sort();
  const [startDate, endDate] = [dates[0], dates.at(-1)];
  const names = [...new Set(cards.map(({ name }) => name))];
  const lineup = names.filter(isAct);
  const shown = (wanted) => cards.find(({ date }) => date === wanted).text;
  return {
    facts: { startDate, endDate, status: "partial", lineup },
    quotes: {
      startDate: shown(startDate),
      endDate: shown(endDate),
      status: title,
      // A quote has at most 2,000 characters.
      lineup: lineup.join(", ").slice(0, 1000),
    },
  };
}

/** "May 28 -29-30 2027" */
function readBanner(text) {
  const line = /\b([A-Z][a-z]{2})[a-z]* (\d{1,2})[ -]+(?:\d{1,2}[ -]+)*?(\d{1,2}) (\d{4})\b/.exec(
    text,
  );
  if (!line) return;
  const [, month, first, last, year] = line;
  const number = String(MONTHS.indexOf(month) + 1).padStart(2, "0");
  return [first, last].map((day) => `${year}-${number}-${day.padStart(2, "0")}`).join();
}

function parse({ documents }) {
  const [home, ...pages] = documents;
  const lists = pages.map(readList);
  const [{ facts }, dutch] = lists;
  const { startDate, endDate } = facts;
  const banner = readBanner(plain(home.body));
  if (
    JSON.stringify(facts) !== JSON.stringify(dutch.facts) ||
    (banner && banner !== `${startDate},${endDate}`)
  )
    return { status: "withheld" };
  const year = Number(startDate.slice(0, 4));
  const stopped = documents.some(({ body }) => isStopped(plain(body), year));
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    editionInterval: { startDate, endDate },
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [...(stopped ? [NOTICE] : []), ...(facts.lineup.some(isUnclear) ? [REMARK] : [])],
    claims: lists.flatMap(({ quotes }, index) =>
      Object.entries(facts).map(([field, value]) => ({
        field,
        value,
        role: pages[index].stepId,
        excerpt: quotes[field],
      })),
    ),
  };
}
