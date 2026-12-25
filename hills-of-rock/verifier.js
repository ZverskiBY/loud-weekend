// Reads the data for search engines (JSON-LD of the festival) on both home pages: name and year, days, town,
// state and performers.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark in brackets that the recipe does not know";
const STOPPED = [
  // "called the festival off", "has been moved to 2028", "won't be taking place", "there will be no festival"
  /cancel|postpon|reschedul|scrapped|suspended|delayed|pushed back|put off|further notice|hiatus|fallow year/i,
  /\bcall(?:ed|ing)? (?:\S+ ){0,3}off\b|\bmov(?:es?|ed) (?:\S+ ){0,3}(?:to|from)\b|\b(?:is|are|['’]re) moving\b/i,
  /\b(?:new|another|different|later) (?:dates?|venue|location)\b|\bchange of (?:dates?|venue|location)\b/i,
  /\b(?:is|be) no (?:\S+ )?(?:festival|edition|hills of rock)|\bno (?:festival|edition|hills of rock) (?:in|this|20)/i,
  /\bskip(?:s|ping)? (?:a year|this (?:year|summer)|20)|\btak(?:es?|ing) (?:a|this) (?:break|year)\b/i,
  /(?:not|n['’]t|no longer|unable to)\b[^.!?]{0,60}\b(?:tak(?:e|ing) place|go(?:ing)? ahead|happen|proceed)/i,
  /(?:not|n['’]t|no longer|unable to)\b[^.!?]{0,60}\b(?:organi[sz]ed?|returns?|be back|h[eo]ld(?! \S+[ai]ble))\b/i,
  // "няма да се проведе", "отпада", "се мести за септември", "нова дата"
  /отмен|отмян|анулир|отлож|отлаг|премест|пренас|прекрат|отпад(?:а|н)|пауза|фалит/i,
  /няма да (?:го |я )?(?:има|бъде)(?!\p{L})|(?<!\p{L})(?:не|няма да|не може да) се (?:пров|състо|случ|организ)/iu,
  /(?<!\p{L})(?:мести(?:м|те)?(?!\p{L})|без (?:издание|фестивал)|пропуска(?:ме|т)? (?:20|изданието|тази))/iu,
  /(?<!\p{L})(?:нов[аио]|друг[аио]|промяна (?:на|в)) (?:дат|локаци|място)/iu,
];
/** The next year says the same without these words, for example "See you in 2028!". */
const isStopped = (words, year) =>
  STOPPED.some((form) => form.test(words)) || words.split(/\D+/).includes(String(Number(year) + 1));
// Announcements and acts without a name have one of the words in OPEN, or no other words than the fillers.
const OPEN =
  /(?<!\p{L})(?:tb[acd]|to be (?:announced|confirmed|revealed)|очаквай(?:те)?|предстои|предстоят)(?!\p{L})/u;
const FILLERS = new Set(
  (
    "act acts all and announced announcement announcements artist artists band bands be come coming confirmed " +
    "dj djs extra further group groups guest guests headliner headliners later local many more mystery name " +
    "names new next other others revealed secret set sets show soon special stay surprise to tuned unknown " +
    "артист артисти банда банди гост гости група групи други и изненада изпълнител изпълнители имена име местна " +
    "много най нови още повече скоро следва следващ специален специални съвсем таен тайна хедлайнер хедлайнери"
  ).split(" "),
);
/** "Headliner soon", "T.B.A." and "Special guests TBA" are no acts. */
function isAct(name) {
  const label = name.toLowerCase().replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1");
  const words = label.match(/\p{L}+/gu) ?? [];
  if (!words.length) return /[^\s.?…–-]/.test(label);
  return !OPEN.test(label) && words.some((word) => !FILLERS.has(word));
}
const visible = ({ body }) =>
  cheerio
    .load(body.replace(/<(script|style)\b[^]*?<\/\1>|<[^>]*>/g, " "), null, false)
    .text()
    .replace(/\s+/g, " ");

function readFestival({ body }) {
  const scripts = body.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g);
  const event = [...scripts]
    .map(([, text]) => JSON.parse(text))
    .find((data) => data["@type"] === "Festival");
  const year = /^Hills of Rock (\d{4})$/.exec(event?.name)?.[1];
  const { startDate, endDate, eventStatus, location, performer } = event ?? {};
  const isDay = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date.startsWith(year);
  if (![startDate, endDate].every(isDay) || startDate > endDate) return;
  if (!eventStatus?.endsWith("/EventScheduled") || location.address.addressCountry !== "BG") return;
  return { year, startDate, endDate, city: location.address.addressLocality, performer };
}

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

function parse({ documents }) {
  const [home, bulgarian] = documents;
  const [event, other] = documents.map(readFestival);
  if (!event || !other || other.startDate !== event.startDate || other.endDate !== event.endDate)
    return { status: "withheld" };
  const { year, startDate, endDate, city, performer } = event;
  // The site writes "feat." for the act that the catalogue has with "featuring".
  const names = performer.map(({ name }) =>
    cleanName(name.replace(/\s+/g, " ").trim())
      .split(/ (?:feat|ft)\.? /i)
      .join(" featuring "),
  );
  const lineup = [...new Set(names)].filter(isAct);
  const stopped = documents.some((page) => isStopped(visible(page), year));
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const dates = (page) => [
    claim(page, "startDate", startDate, `"startDate": "${startDate}"`),
    claim(page, "endDate", endDate, `"endDate": "${endDate}"`),
  ];
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    claims: [
      ...dates(home),
      claim(home, "city", city, `"addressLocality": "${city}"`),
      claim(home, "status", "partial", `Hills of Rock ${year}`),
      // An excerpt has at most 2,000 characters.
      claim(home, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
      ...dates(bulgarian),
    ],
  };
}
