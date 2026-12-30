// The news of 18 November 2026 has the days, the town and nine acts. The shop of the organizer has the days
// and the list of the bands in two languages. The home page shows whether the festival is called off or moved.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark or a sign that the recipe does not know";
const STOPPED = [
  // "abgesagt", "fällt leider aus", "findet 2027 nicht statt", "wird es kein Rodeo geben"
  /absag|abgesag|abzusagen|abgeblasen|gestrichen|(?<!vor)aussetz|ausgesetzt|insolven|schweren herzens/i,
  /entfäll|entfiel|entfallen|ausf[aä]ll|ausgefallen|\bf(?:ällt|iel|allen)\b[^.!?]{0,60}\baus\b/i,
  /verschieb|verschob|verleg(?:t|en|ung)|nachgeholt|(?:ersatz|nachhol|neue[nr]? |andere[nr]? )termin/i,
  /pausier|(?:festival|zwangs)pause|\b(?:macht|legt|machen|legen)\b[^.!?]{0,60}\bpause\b/i,
  /\b(?:nicht|erst)\b[^.!?]{0,60}\b(?:statt|stattfinden|durchgef|durchf|veranstaltet)/i,
  /\bnicht (?:mehr )?geben\b|\bkeine?n? (?:\S+ ){0,2}(?:festival|rodeo|ausgabe|jubiläum)\b/i,
  /\b(?:zieht|ziehen) (?:\S+ ){0,4}um\b|umgezogen|\bneue[nrsm]? (?:gelände|location|ort)\b/i,
  /cancel|postpon|reschedul|called off/i,
  /\b(?:not|no longer|won['’]t) (?:\S+ ){0,6}(?:tak(?:e|ing) place|happen)/i,
];
const MONTHS =
  "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(" ");
// An entry with a word of OPEN, or with no other words than the fillers, is no act.
const OPEN =
  /(?<!\p{L})(?:tb[acd]|folg(?:t|en)|angekündigt|bekannt(?:gegeben)?|announced|überraschung\p{L}*)(?!\p{L})/iu;
const FILLERS = new Set(
  (
    "act acts aftershow and artist artists band bands bald be coming confirmed demnächst die dj gast geheim " +
    "geheime geheimer gäste guest guests headliner in kürze künstler local many mehr more mystery name namen " +
    "newcomer nn noch opener party platzhalter secret set show soon special stay support surprise to top tuned u " +
    "uam und uva uvm v m viele warmup weitere weiterer werden wird donnerstag freitag samstag sonntag"
  ).split(" "),
);
const read = (node) => node.text().replace(/\s+/g, " ").trim();

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function isAct(name) {
  const label = name.toLowerCase().replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1");
  const words = label.match(/\p{L}+/gu) ?? [];
  if (!words.length) return /\d/.test(label);
  return !OPEN.test(label) && words.some((word) => !FILLERS.has(word));
}

const DAY = /^(?:donnerstag|freitag|samstag|sonntag)\b[^:]{0,12}: */i;
/** Cut "Freitag:", "- a tribute to …" and a country or the kind of a set in brackets. Other remarks stay. */
function cleanName(name) {
  const label = name
    .trim()
    .replace(DAY, "")
    .replace(/ [-–] (?:an? )?tribute to .+$/i, "");
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(label) ?? [];
  const isCountry = remark.split(/ ?[,/&-] ?/).every((code) => /^[A-Z]{1,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|akustik|acoustic|solo)$/i.test(remark);
  return act && (isCountry || isSet) ? cleanName(act) : label;
}
/** "Queen (Tribute)" is a name of its own. Another remark can mean the same, so a person has to look. */
const isUnclear = (name) =>
  (/[([]/.test(name) && !/tribute|cover/i.test(name)) ||
  // "Hauptbühne: Terror", "Terror / Discharge" or "Terror. Jetzt Tickets sichern!"
  /[:;|•·]| [/+–-] |\p{L}{4}[.!?] /u.test(name);

/** "A, B und C". A small letter after "und" belongs to a name, as in "Swiss und die Andern". */
function readNames(text) {
  const parts = text.split(/,(?![^(]*\))/);
  const last = /^(.+) und (?=[\p{Lu}\d])(.+)$/u.exec(parts.at(-1));
  return [...parts.slice(0, -1), ...(last ? last.slice(1) : parts.slice(-1))]
    .map(cleanName)
    .filter((name) => name && isAct(name));
}

/** "u.v.m." or "und viele mehr" and everything behind it. */
const END =
  /[\s,]*(?:\bu\. ?v\. ?[ma]\b.*|\buv[ma]\b.*|(?:\bund|\band|&|\+) (?:viele|weitere|mehr|many|more)\b.*|\.{3}|…)$/i;
/** "Bisher bestätigte Bands: Danger Dan, The Pogues, … u.v.m." */
function readBill(description) {
  const lines = cheerio
    .load(description.replace(/<[^>]*>/g, "\n"))
    .text()
    .split("\n");
  const list = lines.map((line) => /\bBands\b[^:]*:\s*(.+)$/i.exec(line.trim())?.[1]).find(Boolean);
  check(list, "The list of the bands in the shop changed");
  return readNames(list.replace(END, ""));
}

/** The article: "Vom 2. bis 4. Juli feiern wir mit euch 20 Jahre Ruhrpott Rodeo in Hünxe." */
function readNews(text, editionYear) {
  check(
    text.includes(`Bandwelle fürs Ruhrpott Rodeo ${editionYear} `),
    "The news shows another edition",
  );
  const line =
    /Vom (\d{1,2})\. bis (\d{1,2})\. (\p{L}+) feiern wir mit euch .{0,20}Ruhrpott Rodeo in (\p{Lu}\p{L}+)\./u;
  const bill = /\bMit (.+?) wächst unser \S+ um \p{L}+ weitere Acts\./u.exec(text);
  const [, first, last, month, city] = line.exec(text) ?? [];
  const number = MONTHS.indexOf(month) + 1;
  check(number && bill, "The news changed");
  const date = (day) =>
    [editionYear, ...[number, day].map((part) => `${part}`.padStart(2, "0"))].join("-");
  const days = [first, last, month].join(" ");
  return { startDate: date(first), endDate: date(last), days, city, acts: readNames(bill[1]) };
}

function readEvent({ body }, editionYear) {
  const { sections } = JSON.parse(cheerio.load(body)("#app").attr("data-page")).props;
  const events = sections.flatMap((section) => section.events ?? []);
  const own = events.filter(({ name }) => name === `Ruhrpott Rodeo ${editionYear}`);
  check(own.length === 1, "The shop does not have the festival");
  const [{ date, city, tickets, description_de: german, description_en: english }] = own;
  // A ticket for one day has no last day.
  const days = tickets
    .flatMap((ticket) => [ticket.date, ticket.date_end])
    .filter(Boolean)
    .map((day) => day.slice(0, 10));
  days.sort();
  check(days[0] === date.slice(0, 10), "The shop has two first days");
  const names = tickets.map((ticket) => ticket.name);
  return { startDate: days[0], endDate: days.at(-1), city, german, english, names };
}

function parse({ editionYear, documents }) {
  const [home, article, shop] = documents;
  const [homePage, newsPage] = [home, article].map(({ body }) => cheerio.load(body));
  check(
    read(homePage("head > title")) === "Ruhrpott Rodeo Festival - HOME / NEWS",
    "The home page changed",
  );
  check(homePage(`nav a[href="${shop.url}"]`).length, "The site does not link to this shop");
  homePage("script, style").remove();
  const homeText = read(homePage("body"));
  const text = read(newsPage("[itemprop=articleBody]"));
  const news = readNews(text, editionYear);
  const event = readEvent(shop, editionYear);
  const { startDate, endDate, city } = news;
  check(
    event.startDate === startDate && event.endDate === endDate && event.city === city,
    "The news and the shop differ",
  );
  // "Das Ruhrpott Rodeo 2027 findet vom 2. bis 4. Juli 2027 statt!" in other articles of the home page.
  const otherDays = `Rodeo ${editionYear}\\b[^.!?]{0,40}? (\\d+)\\. bis (\\d+)\\. (\\p{L}+)`;
  for (const form of homeText.matchAll(new RegExp(otherDays, "gu")))
    check(form.slice(1).join(" ") === news.days, "The home page shows other days");
  // An act of the shop counts as soon as both languages have it.
  const translated = new Set(readBill(event.english));
  const bill = readBill(event.german).filter((name) => translated.has(name));
  check(bill.length, "The two languages of the shop differ");
  const lineup = [...bill, ...news.acts].filter(
    (name, index, all) =>
      all.findIndex((other) => other.toLowerCase() === name.toLowerCase()) === index,
  );
  const words = [homeText, text, event.german, event.english, ...event.names];
  const stopped = words.some(
    (part) => part.includes(String(editionYear + 1)) || STOPPED.some((form) => form.test(part)),
  );
  const evidence = ({ url, observedAt }, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: url, observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "ruhrpott-rodeo",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      startDate,
      endDate,
      city,
      // The organizer announces the bands in waves, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(article, "startDate", "endDate", "city", "status", "lineup"),
        ...evidence(shop, "startDate", "endDate", "city", "lineup"),
      ],
      warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    },
  };
}
