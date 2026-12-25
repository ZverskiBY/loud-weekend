// Reads the source text: the days and the place in the page footer, the names in the billing of /news.
// The cards of /bands-2027 only give the order of the acts by their links.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// The same news in small words without accents and signs, as plainWords writes them.
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|abgeblasen|gestrichen|aussetz|insolven| schweren herzens ",
    "verschieb|verschob|verleg(?:t|en|ung)|(?:ersatz|nachhol|neue[nr]? )termin|nachgeholt",
    "entfall|entfiel|ausfall|ausgefallen | (?:fallt|fiel) (?:\\S+ ){0,12}aus ",
    "pausier|(?:festival|zwangs) ?pause | (?:macht|legt|machen|legen) (?:\\S+ ){0,12}pause ",
    " (?:nicht|erst) (?:(?:\\S+ ){0,12}(?:statt|durchf|durchgef|durchzuf|veranstaltet)|(?:mehr )?geben )",
    " (?:keine?n?|no) (?!ander)(?:\\S+ ){0,2}(?:festival|party san|open air|ausgabe)(?! ticket) ",
    "cancel|postpon|reschedul| called off ",
    " (?:not|won t) (?:\\S+ ){0,12}(?:take place|taking place|happen|go ahead|going ahead)",
  ].join("|"),
  "u",
);
const MONTHS = "jan feb mär apr mai jun jul aug sep okt nov dez".split(" ");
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
  source.replace(/<(script|style)\b[^]*?<\/\1>/g, " ").replace(/<[^>]*>/g, " ");
/** Only a text with "&" has something to decode. */
function plain(source) {
  const text = strip(source);
  return (text.includes("&") ? cheerio.load(text).text() : text).replace(/\s+/g, " ").trim();
}

/** The text and the descriptions of the pictures and the page: " das festival fallt aus " */
function plainWords({ body }) {
  const source = body
    .replace(/<(script|style)\b[^]*?<\/\1>/g, " ")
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

/** "Schlotheim, Flugplatz Obermehler 05. - 07. August 2027" */
function readFooter({ body }) {
  const text = plain(body.slice(body.lastIndexOf("<footer")));
  const line =
    /(\p{Lu}\p{L}+(?:[ -]\p{L}+)*), Flugplatz \p{L}+ (\d\d?)\. ?- ?(\d\d?)\. (\p{L}{3})\p{L}* (\d{4})/u;
  const found = line.exec(text);
  if (!found) return;
  const [excerpt, place, first, last, month, year] = found;
  const number = String(MONTHS.indexOf(month.toLowerCase()) + 1).padStart(2, "0");
  const date = (day) => `${year}-${number}-${day.padStart(2, "0")}`;
  return { excerpt, facts: { startDate: date(first), endDate: date(last), city: place } };
}

/** The act links of a text with their labels: "/banddetail/2027-vader" and "VADER". */
function links(source, year) {
  const pattern = new RegExp(`<a [^>]*href="(/banddetail/${year}-[^"]*)"[^>]*>([^<]*)</a>`, "g");
  return [...source.matchAll(pattern)].map(([, path, label]) => [path, plain(label)]);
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

function readActs(bands, news, year) {
  const [, billing] = news.body.split(new RegExp(`<h1>\\s*Billing ${year}\\s*</h1>`));
  if (!billing) return [];
  const labels = new Map(links(billing.split("<footer")[0], year));
  const order = links(bands.body.split("<main")[1].split("<footer")[0], year);
  const names = order.flatMap(([path]) => (labels.has(path) ? readName(labels.get(path)) : []));
  if (!names.every(Boolean)) return [];
  return [...new Set(names)].filter((name) => !isPlaceholder(name));
}

function parse({ documents }) {
  const [bands, news] = documents;
  const footers = documents.map(readFooter);
  if (!footers.every(Boolean)) return { status: "withheld" };
  const year = footers[0].facts.startDate.slice(0, 4);
  const address = /<link rel="canonical" href="[^"]*\/bands-(\d{4})"/.exec(bands.body);
  const lineup = readActs(bands, news, year);
  if (address?.[1] !== year || !lineup.length) return { status: "withheld" };
  const claims = ({ stepId: role }, { excerpt, facts }) =>
    Object.entries(facts).map(([field, value]) => ({ field, value, role, excerpt }));
  const acts = ({ stepId: role }) => ({
    field: "lineup",
    value: lineup,
    role,
    // An excerpt has at most 2,000 characters.
    excerpt: lineup.join(", ").slice(0, 2000),
  });
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      ...claims(bands, footers[0]),
      { field: "status", value: "partial", role: bands.stepId, excerpt: `Bands ${year}` },
      acts(bands),
      ...claims(news, footers[1]),
      acts(news),
    ],
    warnings: documents.some((page) => isStopped(page, year)) ? [NOTICE] : [],
  };
}
