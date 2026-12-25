// The news of 2 December 2026 have the days with the year and the town: "The OFF Festival’s twentieth edition
// takes place at Three Pond Valley in Katowice, August 6-8, 2027." The acts are in the headings of the cards
// on the English and the Polish line-up page, for example "Danny Brown (USA)".
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark in brackets that the recipe does not know";
const STOPPED = [
  // "called the festival off", "has been moved to 2028", "won't be taking place", "there will be no festival"
  /cancel|postpon|reschedul|scrapped|suspended|delayed|pushed back|put off|further notice|hiatus|fallow year/i,
  /\bcall(?:ed|ing)? (?:\S+ ){0,3}off\b|\bmov(?:es?|ed) (?:\S+ ){0,3}(?:to|from)\b|\b(?:is|are|['’]re) moving\b/i,
  /\b(?:new|another|different|later) (?:dates?|venue|location)\b|\bchange of (?:dates?|venue|location)\b/i,
  /\b(?:is|be) no (?:\S+ )?(?:festival|edition|off festival)|\bno (?:festival|edition|off festival) (?:in|this|20)/i,
  /\bskip(?:s|ping)? (?:a year|this (?:year|summer)|20)|\btak(?:es?|ing) (?:a|this) (?:break|year)\b/i,
  /(?:not|n['’]t|no longer|unable to)\b[^.!?]{0,60}\b(?:tak(?:e|ing) place|go(?:ing)? ahead|happen|proceed)/i,
  /(?:not|n['’]t|no longer|unable to)\b[^.!?]{0,60}\b(?:organi[sz]ed?|returns?|be back|h[eo]ld(?! \S+[ai]ble))\b/i,
  // "nie odbędzie się", "przekładamy festiwal", "nowy termin", "robimy sobie przerwę"
  /odwoł|przełoż|przekłada|przenies|przeniós|przenosi|przesun|przesuwa|anulow|zawiesz|wstrzym|opóźni|upadłoś/i,
  /nie (?:odb(?:ędzie|ywa)|będzie|dojdzie|wydarzy|wraca|wróci)|(?:rob|zrob|bierz|ma)\S* (?:\S+ )?przerw/i,
  /(?:now|inn)(?:y|a|e|ych) (?:termin|dat|miejsc|lokalizacj)|zmian\S* (?:termin|dat|miejsc)/i,
  /bez (?:festiwalu|edycji|off festival)/i,
];
/** The next year says the same without these words, for example "See you in 2028!". */
const isStopped = (words, year) =>
  STOPPED.some((form) => form.test(words)) || words.split(/\D+/).includes(String(Number(year) + 1));
// Announcements and acts without a name have one of the words in OPEN, or no other words than the fillers.
const OPEN =
  /(?<!\p{L})(?:tb[acd]|to be (?:announced|confirmed|revealed)|wkrótce|niebawem|ogłosimy)(?!\p{L})/u;
const FILLERS = new Set(
  (
    "act acts all and announced announcement announcements artist artists band bands be come coming confirmed " +
    "dj djs extra further group groups guest guests headliner headliners later local many more mystery name " +
    "names new next other others revealed secret set sets show soon special stay surprise to tuned unknown " +
    "artysta artystka artyści artystów dalsi dalsze gość gościa goście gości i inne inni innych już kolejna kolejne " +
    "kolejni kolejny kolejnych koncert koncerty nazwa nazwy niespodzianka nowe nowi ogłoszenia ogłoszenie ogłoszeń " +
    "oraz specjalna specjalni specjalny tajemniczy tajny wiele wielu więcej wykonawca wykonawcy wykonawców " +
    "zespołów zespoły zespół"
  ).split(" "),
);
/** "Headliner soon", "T.B.A." and "Special guests TBA" are no acts. */
function isAct(name) {
  const label = name.toLowerCase().replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1");
  const words = label.match(/\p{L}+/gu) ?? [];
  if (!words.length) return /[^\s.?…–-]/.test(label);
  return !OPEN.test(label) && words.some((word) => !FILLERS.has(word));
}
const MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );
const EDITION = new RegExp(
  "The OFF Festival’s \\p{L}+ edition takes place at [\\p{L} ]+ in (\\p{Lu}\\p{L}+), " +
    "(\\p{L}+) (\\d{1,2})[-–](\\d{1,2}), (\\d{4})\\.",
  "u",
);
/** The text of a piece of the source without its tags. */
const plain = (source) =>
  cheerio
    .load(source.replace(/<(script|style)\b[^]*?<\/\1>|<[^>]*>/g, " "), null, false)
    .text()
    .replace(/\s+/g, " ")
    .trim();

// "(UK)", "(USA/DE)", "(live)" and "(DJ set)" are no part of a name.
const CUT = [
  / ?[([][A-Z]{2,3}(?: ?[,/&-] ?[A-Z]{2,3})*[)\]]$/,
  / ?[([](?:live|live set|dj[ -]?set|acoustic|solo)[)\]]$/i,
];
function cleanName(name) {
  const act = CUT.reduce((rest, form) => rest.replace(form, ""), name);
  return act && act !== name ? cleanName(act) : name;
}
/** "(tribute show)" and "(cover band)" stay. A person has to look at every other remark. */
const isUnclear = (name) =>
  /.[([](?!(?:[^()[\]]* )?(?:tribute|cover))[^()[\]]*[)\]]$/i.test(name);

/** The site changes the order of the days in the filter from time to time. */
function readLineup({ body }) {
  const options = body.matchAll(/<option value="[^"]*">\s*\p{L}+ (\d\d)\.(\d\d)\s*<\/option>/gu);
  const days = [...options].map(([, day, month]) => `${month}-${day}`).sort();
  const headings = body.match(/<h3 class="artist__name[^]*?<\/h3>/g) ?? [];
  const names = headings.map((heading) =>
    // The country has its own element: "Danny Brown <span>(USA)</span>".
    cleanName(plain(heading.replace(/<span class="artist__country\b[^]*?<\/span>/g, ""))),
  );
  const lineup = [...new Set(names)].filter(isAct);
  return { first: days[0], last: days.at(-1), lineup };
}
/** The same days and acts. The two languages may sort them in another way. */
const facts = ({ first, last, lineup }) => JSON.stringify([first, last, [...lineup].sort()]);

function parse({ documents }) {
  const [home, news, ...lists] = documents;
  const edition = EDITION.exec(plain(news.body));
  if (!edition) return { status: "withheld" };
  const [sentence, city, month, first, last, year] = edition;
  const number = String(MONTHS.indexOf(month) + 1).padStart(2, "0");
  const [from, to] = [first, last].map((day) => `${number}-${day.padStart(2, "0")}`);
  const [english, polish] = lists.map(readLineup);
  const { lineup } = english;
  const same = lineup.length && facts(english) === facts(polish);
  const title = new RegExp(`<h4 class="title">([^<]*\\b${year}\\b[^<]*)</h4>`).exec(home.body);
  const town = /"name":"OFF Festival","description":"([^"]*)"/.exec(home.body);
  if (!same || english.first !== from || english.last !== to || !title || town?.[1] !== city)
    return { status: "withheld" };
  const stopped = documents.some(({ body }) => isStopped(plain(body), year));
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const dates = (page, start, end) => [
    claim(page, "startDate", `${year}-${from}`, start),
    claim(page, "endDate", `${year}-${to}`, end),
  ];
  /** "06.08" */
  const label = (day) => day.split("-").reverse().join(".");
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    editionInterval: { startDate: `${year}-${from}`, endDate: `${year}-${to}` },
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    claims: [
      claim(home, "city", city, town[0]),
      claim(home, "status", "partial", title[1]),
      ...dates(news, sentence, sentence),
      claim(news, "city", city, sentence),
      ...lists.flatMap((page) => [
        ...dates(page, label(from), label(to)),
        // An excerpt has at most 2,000 characters.
        claim(page, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
      ]),
    ],
  };
}
