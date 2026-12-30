// Reads what a visitor sees: the cards of all pages of the list, in their order, and the number of bands above them.
// The days and the town come from the data for search engines of the home page.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "A name has an addition that the recipe does not know";
// The same news in small words without accents and signs.
const STOPPED = new RegExp(
  [
    " (?:z?rus(?!n|iv)|odloz(?!te)|odklad|odvol(?:an(?!i)|a[lt]|av)|odpad(?:a|l|ne))|stornov",
    " (?:po|od)s(?:un(?:out|u[tlj]| termin)|ouv)|stehuj|insolven|bankrot",
    "presun|presouv|preloz|preklad|pozastav| na neurcito | o rok pozdeji | pauz(?:a|u|ir)",
    " ne(?:kona|uskutec|probehne|odehraj|usporad|porada)",
    " ne(?:bud|mu|moh|lze)\\S* (?:\\S+ ){0,6}(?:kon(?:at|an)|uskutec|porad(?:at|an)|probeh)",
    " (?:mighty sounds|festival|rocnik) (?:\\S+ ){0,6}nebude ",
    " (?:nebude|zadn\\S+) (?:mighty|festival|rocnik)",
    " (?:nov|zmen|jin|nahradn|pozdej)\\S* (?:termin|dat(?:um|a|u) )",
    "cancel|postpon|reschedul| called off | new (?:dates?|venue) | mov(?:es|ed|ing) to ",
    " (?:not|cannot|won t|can t) (?:\\S+ ){0,6}(?:take place|taking place|happen|go ahead|going ahead|be held) ",
  ].join("|"),
  "u",
);
// The words of an entry that is no act, without accents.
const OPEN = /^(?:tb[acd]|brzy|jiz|oznam.*|upresn.*|dopln.*|announced|confirmed)$/;
const FILLERS = new Set(
  (
    "a jeste dalsi dalsich vice mnoho nova nove novy tajna tajne tajny specialni prekvapeni host hoste jmeno " +
    "jmena kapela kapely kapel interpret interpreti headliner headlineri headliners act acts artist artists " +
    "band bands guest guests name names and more many come coming soon stay tuned secret special surprise " +
    "mystery show to be"
  ).split(" "),
);
const strip = (source) =>
  source
    .replace(/<!--[^]*?-->|<\/?(?:b|em|i|strong|wbr)\b[^>]*>|&shy;/g, "")
    .replace(/<(script|style|noscript)\b[^]*?<\/\1>/g, " ")
    .replace(/<[^>]*>/g, " ");
/** Only a text with "&" has something to decode. */
function plain(source) {
  const text = strip(source);
  return (text.includes("&") ? cheerio.load(text, null, false).text() : text)
    .replace(/\s+/g, " ")
    .trim();
}
const words = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .match(/[\p{L}\d]+/gu) ?? [];

/** The club concerts of the organizer on the home page do not belong to the festival. */
function readOwn({ body }) {
  const parts = body.split(/<a\b(?=[^>]*href="\/akce\/)/);
  return plain(
    parts.map((part, index) => (index ? part.slice(part.indexOf("</a>")) : part)).join(" "),
  );
}

function isStopped(text, year) {
  const news = ` ${words(text).join(" ")} `;
  return STOPPED.test(news) || news.includes(` ${year + 1} `);
}

function readFestival({ body }) {
  const blocks = body.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g);
  return [...blocks]
    .flatMap(([, text]) => JSON.parse(text))
    .find((data) => data["@type"] === "MusicFestival");
}

/** The heading "Kapely 2027", the number "56 kapely" and one card for each band. */
function readList(pages, year) {
  const heads = pages.map(({ body }) =>
    /Kapely (\d{4}) (\d+) kapel/.exec(plain(body.slice(body.indexOf("<h1")).split("</header>")[0])),
  );
  if (!heads.every((head) => head && Number(head[1]) === year && head[2] === heads[0][2])) return;
  const names = pages.flatMap(({ body }) =>
    body
      .split(/<article data-category=/)
      .slice(1)
      .map((card) => plain(/<h2\b[^>]*>([^]*?)<\/h2>/.exec(card)?.[1] ?? "")),
  );
  if (names.length !== Number(heads[0][2]) || !names.every(Boolean)) return;
  return { names, excerpt: heads[0][0] };
}

function readName(label) {
  const [, name, remark] = /^(.*\S)\s*[([]([^()[\]]*)[)\]]$/.exec(label) ?? [];
  if (name && /^(?:(?!TB)[A-Z]{2,3}(?:[ ,/&-]+(?=[A-Z])|$))+$/.test(remark)) return readName(name);
  if (name && /^(?:live|live set|dj[ -]?set|acoustic|solo)$/i.test(remark)) return readName(name);
  return label.split(/ [-–] (?:an? )?tribute to /i)[0];
}
/** A bracket, a separator or the reason of a special show can hide a second name. */
function isUnclear(name) {
  const text = ` ${name.toLowerCase()} `;
  const hasMore = /[([+|:]|,\s|\s[-–—/]|\s(?:performing|plays|annivers)/.test(text);
  return hasMore && !/tribute|revival|cover/.test(text);
}

function isPlaceholder(name) {
  const text = words(name.replace(/\b(\w)\.(?=\w\b)/g, "$1")).filter((word) => !/^\d+$/.test(word));
  if (!text.length) return !/\d/.test(name);
  return text.some((word) => OPEN.test(word)) || text.every((word) => FILLERS.has(word));
}

function parse({ documents }) {
  const [entry, home, ...others] = documents;
  const festival = readFestival(home);
  const year = Number(/^Mighty Sounds (\d{4})$/.exec(festival?.name)?.[1]);
  const list = year && readList([entry, ...others], year);
  if (!list) return { status: "withheld" };
  const { startDate, endDate, location, eventStatus } = festival;
  const [city] = location.address.split(",");
  const lineup = [...new Set(list.names.map(readName))].filter((name) => !isPlaceholder(name));
  const stopped =
    (eventStatus && !/\bEventScheduled$/.test(eventStatus)) ||
    [readOwn(entry), readOwn(home), ...list.names].some((text) => isStopped(text, year));
  const quote = (data) => JSON.stringify(data).slice(1, -1);
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      claim(home, "startDate", startDate, quote({ startDate })),
      claim(home, "endDate", endDate, quote({ endDate })),
      claim(home, "city", city, quote({ address: location.address })),
      claim(entry, "status", "partial", list.excerpt),
      // An excerpt has at most 2,000 characters.
      claim(entry, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
    ],
    warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
  };
}
