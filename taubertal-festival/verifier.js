// Reads the event data for search engines on the home page and the descriptions of the pictures on
// /bands/, for example "Bandfoto Die Ärzte".
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const MONTHS = "jan feb mär apr mai jun jul aug sep okt nov dez".split(" ");
// The same news in small words without accents and signs, as plainWords writes them.
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|abgeblasen|gestrichen|aussetz|insolven| schweren herzens ",
    "verschieb|verschob|verleg(?:t|en|ung)|(?:ersatz|nachhol|neue[nr]? )termin|nachgeholt",
    "entfall|entfiel|ausfall|ausgefallen | (?:fallt|fiel) (?:\\S+ ){0,12}aus ",
    "pausier|(?:festival|zwangs) ?pause | (?:macht|legt|machen|legen) (?:\\S+ ){0,12}pause ",
    " (?:nicht|erst) (?:(?:\\S+ ){0,12}(?:statt|durchf|durchgef|durchzuf|veranstaltet)|(?:mehr )?geben )",
    " (?:keine?n?|no) (?!ander)(?:\\S+ ){0,2}(?:festival|taubertal|open air|ausgabe)(?! ticket) ",
    "cancel|postpon|reschedul| called off ",
    " (?:not|won t) (?:\\S+ ){0,12}(?:take place|taking place|happen|go ahead|going ahead)",
  ].join("|"),
  "u",
);
// An entry with one of these words, or of the other words alone, is no act.
const OPEN =
  /^(?:tb[acd]|headliner|überraschung.*|geheim.*|folgt|folgen|platzhalter|placeholder)$/u;
const FILLERS = new Set(
  (
    "and many more come coming soon stay tuned to be announced confirmed und viele mehr weitere weiterer " +
    "noch nicht bald demnächst in kürze wird werden bekannt gegeben bekanntgegeben angekündigt verkündet nn uvm " +
    "act acts artist artists band bands gast gäste guest guests set show " +
    "secret surprise special mystery"
  ).split(" "),
);
const strip = (source) =>
  source.replace(/<(script|style|svg)\b[^]*?<\/\1>/g, " ").replace(/<[^>]*>/g, " ");
/** Only a text with "&" has something to decode. */
function plain(source) {
  const text = strip(source);
  return (text.includes("&") ? cheerio.load(text).text() : text).replace(/\s+/g, " ").trim();
}

/** The text and the descriptions of the pictures and the page: " das festival fallt aus " */
function plainWords({ body }) {
  const source = body
    .replace(/<(script|style|svg)\b[^]*?<\/\1>/g, " ")
    .replace(/<[^>]* (?:alt|content)="([^"]*)"[^>]*>/g, " $1 ");
  const letters = plain(source)
    .replace(/[\u00ad\u200b]/g, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  return ` ${letters
    .toLowerCase()
    .match(/[\p{L}\d]+/gu)
    .join(" ")} `;
}

/** The next year on a page of this edition is a hint of a postponement. */
function isStopped(page, year) {
  const words = plainWords(page);
  return STOPPED.test(words) || words.includes(` ${Number(year) + 1} `);
}

/** The only event of the page: name, first and last day, place and "EventScheduled". */
function readEvent({ body }) {
  const scripts = body.matchAll(/<script type="application\/ld\+json"[^>]*>([^]*?)<\/script>/g);
  const events = [...scripts]
    .flatMap(([, data]) => JSON.parse(data)["@graph"] ?? [])
    .filter((item) => item["@type"] === "MusicEvent");
  const [event] = events;
  if (
    events.length !== 1 ||
    !/^(?:https?:\/\/schema\.org\/)?EventScheduled$/.test(event.eventStatus)
  )
    return;
  const { name, startDate, endDate } = event;
  const year = /^Taubertal-Festival (\d{4})$/.exec(name)?.[1];
  const stated = { startDate, endDate, addressLocality: event.location.address.addressLocality };
  const days = [startDate, endDate].map((time) => /^\d{4}-\d\d-\d\d(?=T)/.exec(time)?.[0]);
  if (!days.every((day) => day && day.slice(0, 4) === year)) return;
  return { year: Number(year), days, stated };
}

function readName(label) {
  const remark = label.search(/ [([]/);
  const name = remark > 0 && /[)\]]$/.test(label) ? label.slice(0, remark) : label;
  return name.split(/ [-–] (?:an? )?tribute to /i)[0];
}

function isPlaceholder(name) {
  const words =
    name
      .normalize("NFC")
      .toLowerCase()
      .replaceAll(".", "")
      .match(/[\p{L}\d]+/gu) ?? [];
  const text = words.filter((word) => !/^\d+$/.test(word));
  if (!text.length) return !words.length;
  return text.some((word) => OPEN.test(word)) || text.every((word) => FILLERS.has(word));
}

/** Every day of a card, in any element: "Samstag, 7. August", perhaps with the year. */
function playsWithin(card, { year: edition, days: [first, last] }) {
  const dates = [...plain(card).matchAll(/(\d{1,2})\. ?(\p{L}{3})\p{L}*(?: (\d{4}))?/gu)];
  return dates.every(([, day, name, year = edition]) => {
    const month = MONTHS.indexOf(name.toLowerCase()) + 1;
    const date = [year, String(month).padStart(2, "0"), day.padStart(2, "0")].join("-");
    return !month || (first <= date && date <= last);
  });
}

/** One link for each act: its address has the year, its picture has the name. */
function readActs({ body }, event) {
  const cards = body
    .split(/<a [^>]*href="https:\/\/taubertal-festival\.de\/bands_/)
    .slice(1)
    .filter((card) => card.startsWith(`${event.year}/`))
    .map((card) => card.split("</a>")[0]);
  const names = cards.map((card) => / alt="Bandfoto ([^"]*)"/.exec(card)?.[1] ?? "");
  if (!names.every(Boolean) || !cards.every((card) => playsWithin(card, event))) return [];
  const acts = names.map((name) => readName(plain(name)));
  return [...new Set(acts)].filter((name) => !isPlaceholder(name));
}

function parse({ documents }) {
  const [home, bands] = documents;
  const event = readEvent(home);
  const heading = /<meta property="og:title" content="Bands (\d{4}) /.exec(bands.body);
  const lineup = event ? readActs(bands, event) : [];
  if (Number(heading?.[1]) !== event?.year || !lineup.length) return { status: "withheld" };
  const { year, days, stated } = event;
  const quote = (key) => `"${key}":"${stated[key]}"`;
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      claim(home, "startDate", days[0], quote("startDate")),
      claim(home, "endDate", days[1], quote("endDate")),
      claim(home, "city", stated.addressLocality, quote("addressLocality")),
      claim(home, "status", "partial", `Taubertal-Festival ${year}`),
      // An excerpt has at most 2,000 characters.
      claim(bands, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
    ],
    warnings: documents.some((page) => isStopped(page, year)) ? [NOTICE] : [],
  };
}
