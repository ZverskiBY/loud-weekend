// The home page describes the festival as data for search engines: its days, its town and all its acts.
// /programma/ only gives the order: the class of a card has the day, its link has the address of the act.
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
const DAYS = "zondag maandag dinsdag woensdag donderdag vrijdag zaterdag".split(" ");
const CARD =
  /<div [^>]*class="[^"]* type-artiest [^"]*\bdag-([a-z]+)[^"]*"[^>]*>\s*<a [^>]*href="([^"]+)"/g;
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
const plain = ({ body }) =>
  cheerio
    .load(
      body.replace(/<(script|style|noscript)\b[^]*?<\/\1>/g, " ").replace(/<[^>]*>/g, " "),
      null,
      false,
    )
    .text()
    .replace(/\s+/g, " ");

function readFestival({ body }) {
  const blocks = body.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g);
  return [...blocks]
    .map(([, text]) => JSON.parse(text))
    .find((data) => [data["@type"]].flat().includes("Festival"));
}

/** The names of the data in the order of the programme, for the days from the first to the last one. */
function readActs(programme, { startDate, endDate, performer }) {
  const names = new Map(performer.map((act) => [act["@id"].split("#")[0], act.name.trim()]));
  const days = [];
  for (let time = Date.parse(startDate); time <= Date.parse(endDate); time += 86400000)
    days.push(DAYS[new Date(time).getUTCDay()]);
  const links = [...programme.body.matchAll(CARD)].filter(([, day]) => days.includes(day));
  const acts = links.map(([, , link]) => names.get(link));
  if (!acts.length || !acts.every(Boolean)) return;
  return [...new Set(acts.map(cleanName))].filter(isAct);
}

function parse({ documents }) {
  const [home, programme] = documents;
  const festival = readFestival(home);
  const year = Number(/^Bospop (\d{4})$/.exec(festival?.name)?.[1]);
  const heading = /Bospop (\d{4}) Programma\b/.exec(plain(programme));
  if (!year || Number(heading?.[1]) !== year) return { status: "withheld" };
  const { startDate, endDate, eventStatus, description = "" } = festival;
  const city = festival.location.address.addressLocality;
  const lineup = readActs(programme, festival);
  if (!lineup) return { status: "withheld" };
  const stopped =
    eventStatus !== "https://schema.org/EventScheduled" ||
    [description, ...documents.map(plain)].some((words) => isStopped(words, year));
  // A claim quotes at most 2,000 characters.
  const bill = lineup.join(", ").slice(0, 1000);
  const quote = (data) => JSON.stringify(data).slice(1, -1);
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    editionInterval: { startDate, endDate },
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    claims: [
      claim(home, "startDate", startDate, quote({ startDate })),
      claim(home, "endDate", endDate, quote({ endDate })),
      claim(home, "city", city, quote({ addressLocality: city })),
      claim(home, "lineup", lineup, bill),
      claim(programme, "status", "partial", heading[0]),
      claim(programme, "lineup", lineup, bill),
    ],
  };
}
