// The English line-up page has the days in its filter, without a year, and one card for each act. The home
// page has the news, and their titles name the edition.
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
const WEEKDAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
const read = (node) => node.text().replace(/\s+/g, " ").trim();
// Scripts, styles and pictures are most of a page and take time. The data for search engines stay.
const load = ({ body }) =>
  cheerio.load(
    body.replace(/<(style|script(?! type="application\/ld))\b[^]*?<\/\1>|<img\b[^>]*>/g, ""),
  );
/** The words of a page. Without the tags it needs much less time. */
const visible = ({ body }) =>
  read(cheerio.load(body.replace(/<(script|style)\b[^]*?<\/\1>|<[^>]*>/g, " "), null, false).root());

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Titles such as "… the latest 2027 OFF Festival artists …". An older edition may be above them, a later one not. */
function checkEdition(html, editionYear) {
  const form = /\b(\d{4}) OFF Festival\b|\bOFF Festival(?: Katowice)? (\d{4})\b/i;
  const years = html(".block-news-listing h4.title")
    .toArray()
    .map((title) => form.exec(read(html(title))))
    .filter(Boolean)
    .map(([, before, after]) => Number(before ?? after));
  check(Math.max(...years) === editionYear, "The news are about another edition");
}

/** The site has the name and the town in the data for search engines. */
function readCity(html) {
  const data = JSON.parse(html('script[type="application/ld+json"]').first().text());
  const site = data["@graph"].find((item) => item["@type"] === "WebSite");
  check(site.name === "OFF Festival" && site.description, "The name of the site changed");
  return site.description;
}

/** "Friday 06.08". The weekday fits the date only in the right year. The site does not always start with Friday. */
function readDays(html, editionYear) {
  const options = html("#days-select option:not([value=all])").toArray();
  const days = options.map((option) => {
    const [, weekday, day, month] = /^(\p{L}+) (\d{2})\.(\d{2})$/u.exec(read(html(option))) ?? [];
    const date = `${editionYear}-${month}-${day}`;
    check(WEEKDAYS[new Date(date).getUTCDay()] === weekday, "The filter shows another edition");
    return { date, value: html(option).attr("value") };
  });
  check(days.length > 1, "The filter for the days changed");
  return days.sort((one, other) => one.date.localeCompare(other.date));
}

/** Cut a country or the kind of a set in brackets. Every other remark stays a part of the name. */
function cleanName(name) {
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(name.trim()) ?? [];
  const isCountry = remark.split(/ ?[,/&-] ?/).every((code) => /^[A-Z]{2,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|acoustic|solo)$/i.test(remark);
  return act && (isCountry || isSet) ? cleanName(act) : name.trim();
}
/** "Queen (tribute show)" is a name of its own. Another remark can mean the same, so a person has to look. */
const isUnclear = (name) =>
  /.[([](?!(?:[^()[\]]* )?(?:tribute|cover))[^()[\]]*[)\]]$/i.test(name);

function readActs(html, days) {
  const names = html("article.artist")
    .toArray()
    .map((card) => {
      const value = html(card).attr("data-day");
      check(
        days.some((day) => day.value === value),
        "An act has no day",
      );
      return cleanName(html(card).find(".artist__name").attr("data-name"));
    });
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && names.every(Boolean), "The cards of the acts changed");
  return acts;
}

function parse({ editionYear, documents }) {
  const [home, news, english, polish] = documents;
  const [homePage, lineupPage] = [home, english].map(load);
  checkEdition(homePage, editionYear);
  check(read(lineupPage("head > title")) === "Line-up - OFF Festival", "The page title changed");
  const days = readDays(lineupPage, editionYear);
  const lineup = readActs(lineupPage, days);
  const stopped = documents.some((page) => isStopped(visible(page), editionYear));
  const evidence = ({ url, observedAt }, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: url, observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "off-festival",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      startDate: days[0].date,
      endDate: days.at(-1).date,
      city: readCity(homePage),
      // The organizer announces more acts, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "city", "status"),
        // The verifier reads this news item. The public source link of the dates goes there.
        ...evidence(news, "startDate", "endDate", "city"),
        ...evidence(english, "startDate", "endDate", "lineup"),
        ...evidence(polish, "startDate", "endDate", "lineup"),
      ],
      warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    },
  };
}
