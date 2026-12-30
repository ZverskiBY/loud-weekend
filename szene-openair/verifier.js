// Reads the source text: the page title of the home page as the editor stores it for sharing, the sentence of
// /ueber-uns/ and the cards of /kuenstler/. The address or the picture of a card has to fit its name.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark in brackets that the recipe does not know";
const PICTURE = "An act has a picture of another edition";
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

const MONTHS = "jan feb mär apr mai jun jul aug sep okt nov dez".split(" ");
function readFacts({ year, first, last, month, city }) {
  const number = String(MONTHS.indexOf(month.toLowerCase().slice(0, 3)) + 1).padStart(2, "0");
  const date = (day) => `${year}-${number}-${day.padStart(2, "0")}`;
  return { startDate: date(first), endDate: date(last), city };
}

const DAYS = "(?<first>\\d\\d?)\\. ?(?:bis|[-–]) ?(?<last>\\d\\d?)\\. (?<month>\\p{L}+)";
// "SZENE OPENAIR FESTIVAL 2027 Lustenau am alten Alten Rhein – 05.-07. August 2027"
const TITLE = new RegExp(
  `^SZENE OPENAIR FESTIVAL \\d{4} (?<city>\\p{Lu}\\p{L}+) .*[-–] ${DAYS} (?<year>\\d{4})$`,
  "u",
);
// "Das Szene Openair in Lustenau findet 2027 vom 05. bis 07. August statt."
const SENTENCE = new RegExp(
  `Szene Openair in (?<city>\\p{Lu}\\p{L}+) findet (?<year>\\d{4}) vom ${DAYS} statt`,
  "u",
);
function readTitle({ body }) {
  const post = /"post":\{"id":\d+,"title":"([^"]*)"/.exec(body);
  const title = TITLE.exec(decodeURIComponent(post?.[1] ?? ""));
  return title?.[0].startsWith(`SZENE OPENAIR FESTIVAL ${title.groups.year} `) ? title : undefined;
}

/** Small letters and digits only. An address writes "ue" or "u" for "ü". */
const letters = (name) =>
  name
    .replaceAll("ß", "ss")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z\d]+/g, "");
const spellings = (name) => [
  letters(name),
  letters(name.normalize("NFC").replace(/[äöü]/gi, (letter) => letter.normalize("NFKD")[0] + "e")),
];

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

/** "/finch-7/" and "Szene-Openair-2027_FINCH-Ole-Sten-Hauffe-200x300.jpg" belong to FINCH. */
function readActs({ body }, year) {
  const cards = body.split("<article ").slice(1);
  const pictures = cards.map((card) => /\ssrc="[^"]*\/([^"/]+)"/.exec(card)?.[1] ?? "");
  const editions = pictures.flatMap((file) => /^Szene-Openair-(\d{4})_/i.exec(file)?.[1] ?? []);
  // Only the pictures tell the edition of the acts. A person has to look at one of another year.
  if (!editions.includes(year)) return;
  const isMixed = editions.some((edition) => edition !== year);
  const names = cards.map((card, index) => {
    const address = letters(/<a [^>]*href="https:\/\/[^/"]+\/([^"]*)"/.exec(card)?.[1] ?? "");
    const title = /__title">([^<]*)<\/h2>/.exec(card)?.[1] ?? "";
    // "30 JAHRE" before a name is its anniversary.
    const name = cleanName(plain(title).replace(/^\d+ Jahre (?=\S)/i, ""));
    const places = [address, letters(pictures[index])];
    const words = spellings(name.replace(/ [([].*/, ""));
    const fits = words.some((word) => places.some((place) => place.includes(word)));
    return fits || !isAct(name) ? name : "";
  });
  if (names.every(Boolean)) return { lineup: [...new Set(names)].filter(isAct), isMixed };
}

function parse({ documents }) {
  const [home, about, artists] = documents;
  const [title, sentence] = [readTitle(home), SENTENCE.exec(visible(about))];
  if (!title || !sentence) return { status: "withheld" };
  const { year } = title.groups;
  const [facts, repeated] = [title, sentence].map(({ groups }) => readFacts(groups));
  if (JSON.stringify(facts) !== JSON.stringify(repeated)) return { status: "withheld" };
  const heading = new RegExp(`<title>SZENE OPENAIR FESTIVAL ${year} [^<]*Künstler</title>`);
  const { lineup = [], isMixed } =
    (heading.test(artists.body) && readActs(artists, year)) || {};
  if (!lineup.length) return { status: "withheld" };
  const stopped = documents.some((page) => isStopped(visible(page), year));
  const claims = ({ stepId: role }, values, excerpt) =>
    Object.entries(values).map(([field, value]) => ({ field, value, role, excerpt }));
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [
      ...(stopped ? [NOTICE] : []),
      ...(lineup.some(isUnclear) ? [REMARK] : []),
      ...(isMixed ? [PICTURE] : []),
    ],
    claims: [
      ...claims(home, facts, title[0]),
      ...claims(about, facts, sentence[0]),
      ...claims(artists, { status: "partial" }, `Künstler ${year}`),
      // An excerpt has at most 2,000 characters.
      ...claims(artists, { lineup }, lineup.join(", ").slice(0, 2000)),
    ],
  };
}
