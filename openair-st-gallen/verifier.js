// Both pages describe the festival as data for search engines (JSON-LD): name and year, days, town, country, state.
// /line-up/ adds a list of all acts. A name of a card counts only if this list has it under the same address.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark in brackets that the recipe does not know";
// One sentence at most. The point in "4. Juli" or "St.Gallen" does not end it.
const PART = "(?:\\d\\.|\\bSt\\.|[^.!?]){0,120}";
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|abgeblasen|abgebrochen|abbruch|gestrichen|insolven|konkurs|schweren herzens",
    "aussetz|ausgesetzt|entf[aä]ll|entfiel|ausf[aä]ll|auszufallen|ausgefallen\\b",
    `\\b(?:f(?:ällt|allen|iel(?:en)?)|setz(?:t|en)(?! sich))\\b${PART}\\baus\\b(?! de[mnr]\\b)`,
    `\\bsag(?:en|t)\\b${PART}\\bab\\b(?! (?:sofort|jetzt|heute|\\d))`,
    `pausier|(?:festival|zwangs)pause|\\b(?:macht|legt|machen|legen)\\b${PART}\\bpause\\b`,
    "verschieb|verschob|verleg(?:t|en|ung)|(?:ersatz|nachhol)termin|nachgeholt|umgezogen",
    `\\bneue[nrs]? (?:termine?|datum|ort|standort|gelände)\\b|\\bzieh(?:t|en)\\b${PART}\\bum\\b`,
    `\\b(?:nicht|erst)\\b${PART}\\b(?:statt|durch(?:ge|zu)?f|veranstalte)|\\bnicht (?:mehr )?geben\\b`,
    "\\b(?:keine?n?|no) (?:\\S+ ){0,2}?\\S*(?:festival|open ?air|oasg|ausgabe)\\b",
    "cancel|postpon|reschedul|called off|new dates?\\b",
    `(?:\\bnot|n['’]t|no longer)\\b${PART}(?:tak(?:e|ing) place|happen|go(?:ing)? ahead|be held)`,
  ].join("|"),
  "iu",
);
// An entry with a word like OPEN, or of FILLERS alone, is no act: "Headliner TBA", "und viele mehr".
const OPEN =
  /^(?:tb[acd]|headliner|überraschung.*|geheim.*|folgt|folgen|platzhalter|placeholder)$/u;
const FILLERS = new Set(
  (
    "act acts and announced artist artists band bands be bald bekannt bekanntgegeben coming confirmed demnächst dj " +
    "gast gäste guest guests in kürze many mehr more mystery nn noch secret set show soon special support surprise " +
    "to und uvm viele weitere werden wird"
  ).split(" "),
);
/** Only a text with "&" has something to decode. */
const plain = (source) =>
  (source.includes("&") ? cheerio.load(source, null, false).text() : source)
    .replace(/[\u00ad\u200b]/g, "")
    .replace(/\s+/g, " ")
    .trim();
/** The text with the descriptions of the page and its pictures. A bold word does not split it. */
const visible = ({ body }) =>
  plain(
    body
      .replace(/<(script|style|svg)\b[^]*?<\/\1>/g, " ")
      .replace(/<[^>]* (?:alt|content)="([^"]*)"[^>]*>/g, " $1 ")
      .replace(/<\/?(?:b|em|i|span|strong|wbr)\b[^>]*>/g, "")
      .replace(/<[^>]*>/g, " "),
  );
/** A later year on a page of this edition is a hint of a postponement. */
const isStopped = (text, year) =>
  STOPPED.test(text) ||
  new RegExp(`\\b(?:${Number(year) + 1}|${Number(year) + 2})\\b`).test(text);

function readData({ body }) {
  const blocks = [...body.matchAll(/<script type="application\/ld\+json"[^>]*>([^]*?)<\/script>/g)];
  const items = blocks.flatMap(([, text]) => JSON.parse(text)["@graph"] ?? []);
  const festival = items.find((item) => item["@type"] === "Festival");
  const list = items.find((item) => item["@type"] === "ItemList");
  const year = /^OpenAir St\.Gallen (\d{4})$/.exec(festival?.name)?.[1];
  const { startDate, endDate, eventStatus, location } = festival ?? {};
  const isDay = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date.startsWith(year);
  if (![startDate, endDate].every(isDay) || !eventStatus?.endsWith("/EventScheduled")) return;
  const { addressLocality, addressCountry } = location.address;
  if (addressCountry !== "CH") return;
  // The site writes "St.Gallen" without a space.
  const city = addressLocality.replace(/^St\.(?=\S)/, "St. ");
  return { year, startDate, endDate, city, addressLocality, list };
}

/** The list writes "CRO" for the card "Cro". Capital letters, accents and signs do not make another act. */
const letters = (name) =>
  name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, "");

// "(UK)", "(USA/DE)", "(live)" and "(DJ set)" are no part of a name. " - A Tribute to …" explains one.
const CUT = [
  / ?[([][A-Z]{2,3}(?: ?[,/&-] ?[A-Z]{2,3})*[)\]]$/,
  / ?[([](?:live|live set|dj[ -]?set|acoustic|solo)[)\]]$/i,
  / [-–] (?:an? )?tribute to .*$/i,
];
function cleanName(name) {
  const act = CUT.reduce((rest, form) => rest.replace(form, ""), name);
  return act && act !== name ? cleanName(act) : name;
}
/** "Queen (Tribute)" stays a name of its own. A person has to look at every other remark. */
const isUnclear = (name) => /.[([](?![^)\]]*(?:tribute|cover))[^)\]]*[)\]]$/i.test(name);

function isAct(name) {
  const words =
    name
      .toLowerCase()
      .replaceAll(".", "")
      .match(/[\p{L}\d]+/gu) ?? [];
  const text = words.filter((word) => !/^\d+$/.test(word));
  if (!text.length) return words.length > 0;
  return !text.some((word) => OPEN.test(word)) && !text.every((word) => FILLERS.has(word));
}

function readActs({ body }, { year, list }) {
  if (list?.name !== `Line-up OpenAir St.Gallen ${year}`) return;
  const listed = new Map(list.itemListElement.map(({ url, name }) => [url, letters(plain(name))]));
  const cards = body.split('class="line-up-item ').slice(1);
  const acts = cards.map((card) => [
    /<a href="([^"]+)"/.exec(card)?.[1],
    plain(/class="tile-label">([^<]*)</.exec(card)?.[1] ?? ""),
  ]);
  const isListed = acts.every(([url, name]) => name && listed.get(url) === letters(name));
  if (!isListed || new Set(acts.map(([url]) => url)).size !== listed.size) return;
  return [...new Set(acts.map(([, name]) => cleanName(name)))].filter(isAct);
}

function parse({ documents }) {
  const [home, bill] = documents;
  const [event, other] = documents.map(readData);
  if (!event || !other) return { status: "withheld" };
  const { year, startDate, endDate, city, addressLocality } = event;
  if (["year", "startDate", "endDate", "city"].some((field) => event[field] !== other[field]))
    return { status: "withheld" };
  const lineup = readActs(bill, other);
  if (!lineup?.length) return { status: "withheld" };
  const stopped = documents.some((page) => isStopped(visible(page), year));
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const dates = (page) => [
    claim(page, "startDate", startDate, `"startDate":"${startDate}"`),
    claim(page, "endDate", endDate, `"endDate":"${endDate}"`),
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
      claim(home, "city", city, `"addressLocality":"${addressLocality}"`),
      ...dates(bill),
      claim(bill, "status", "partial", `Line-up OpenAir St.Gallen ${year}`),
      // An excerpt has at most 2,000 characters.
      claim(bill, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
    ],
  };
}
