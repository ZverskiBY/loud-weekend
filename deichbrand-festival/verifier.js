// Reads the source text: the days in the news of the first acts, the edition in the sharing data of the home
// page and in the heading "LINE-UP 2027", and the acts in the descriptions of their pictures.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// One sentence at most. The point in "24. Juli" does not end it.
const PART = "(?:\\d\\.|[^.!?]){0,80}";
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|abbruch|abgebrochen|entf[aä]ll|entfiel|gestrichen|insolven|\\baus für (?:das|den|unser)\\b",
    "ausf[aä]ll|auszufallen|ausgefallen\\b|aussetz|ausgesetzt|\\bpaus(?:e\\b|ier)|festivalpause",
    `\\b(?:f(?:ällt|allen|iel(?:en)?)|setz(?:t|en)(?! sich))\\b${PART}\\baus\\b(?! de[mnr]\\b)`,
    `\\bsag(?:en|t)\\b${PART}\\bab\\b(?! (?:sofort|jetzt|heute|\\d))`,
    "verschieb|verschob|verleg|(?:ersatz|nachhol)termin|nachgeholt|umgezogen|\\b20(?:2[89]|3\\d)\\b",
    "\\bneue[nrs]? (?:termin|datum|ort|standort|location|gelände)\\b|\\bzieh(?:t|en)\\b[^.!?,]{0,40}\\bum\\b",
    `\\b(?:nicht|erst)\\b${PART}\\b(?:statt|durchgeführt|durchführen|veranstaltet)`,
    "\\b(?:kein|no) (?!ander|other)(?:\\S+ ){0,2}(?:festival|open[ -]air|deichbrand|amphi)\\b",
    "cancel|postpon|reschedul|called off|new dates?\\b",
    `(?:not|n['’]t|no longer)\\b${PART}(?:tak(?:e|ing) place|go(?:ing)? ahead|be held|happen)`,
  ].join("|"),
  "iu",
);
// Words that announce acts but name none.
const FILLER = new Set(
  (
    "a acts act and andere announced artist artists bald band bands be bekannt bekanntgegeben co coming come " +
    "confirmed demnächst der die ein eine folgen folgt gast gegeben geheime geheimer guest guests gäste headliner " +
    "headliners in infos kürze künstler many mehr more much mystery name namen names nn noch others plus secret set " +
    "show soon special stay surprise tba tbc tbd to tuned und uva uvm very viel viele vieles vielen weitere weiterer " +
    "werden wird überraschung überraschungsact überraschungsband überraschungsgast überraschungsgäste"
  ).split(" "),
);
/** "T.B.A. 2" and "... und viele mehr" have no other word. One word is enough in "20 weitere Highlights". */
function isPlaceholder(name) {
  // "t.b.a.", "n.n." and "u.v.m." are words as well.
  const plain = name.toLowerCase().replace(/\b([tnu])\. ?([bnv])\b\.? ?(?:([acdm])\b)?/g, "$1$2$3");
  const words = plain.match(/\p{L}+|^\d+$/gu) ?? [];
  return (
    words.every((word) => FILLER.has(word)) ||
    words.some((word) => /^(?:tb[acd]|weiterer?|folgt|folgen|überraschung.*)$/.test(word))
  );
}
// "Queen (US Tribute)" is not Queen. A name with such a remark stays whole.
const ANOTHER_ACT =
  "tribut|cover|revival|revue|homm?age|experience|orchest|symphon|perform|play|spiel|musi[ck]|proje[ck]t|show";
/** Only a remark of one word or a known one goes. With a longer one the programs differ, and a person decides. */
const REMARK = new RegExp(
  `(\\S)(?: [([](?!\\S*(?:${ANOTHER_ACT}))(?:[^\\s()[\\]]+|dj set|\\p{L}+ premiere)[)\\]])+$`,
  "iu",
);
const MONTHS =
  "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(" ");
const decode = (html) =>
  cheerio
    .load(html)
    .text()
    .replace(/\u00ad/g, "")
    .replace(/\s+/g, " ")
    .trim();
/** The whole page with its sharing text and the descriptions of its pictures. */
function sourceText({ body }) {
  const html = body.replace(/<(script|style|svg)\b[^]*?<\/\1>/g, " ");
  const hidden = [...html.matchAll(/ (?:alt|content|title)="([^"]*)"/g)].map(([, text]) => text);
  return decode([html.replace(/<[^>]*>/g, " "), ...hidden].join(" . "));
}

/** The picture has the name. An act without a picture still has its visible name. */
function readAct(card) {
  const name = / alt="([^"]+)"/.exec(card) ?? /__artistName">([^<]+)</.exec(card);
  return decode(name?.[1] ?? "").replace(REMARK, "$1");
}

function readActs({ body }) {
  const cards = body.match(/<a class="m-lineup__card\b[^]*?<\/a>/g) ?? [];
  const names = cards
    .filter((card) => card.includes('data-category-name="Konzert"'))
    .map(readAct)
    .filter((name) => !isPlaceholder(name));
  return [...new Set(names)];
}

function parse({ documents }) {
  const [home, news, lineupPage] = documents;
  const texts = documents.map(sourceText);
  const edition = /<meta property="og:title" content="DEICHBRAND Festival (\d{4})">/.exec(
    home.body,
  );
  const days = /für das DEICHBRAND vom (\d{1,2})\. bis (\d{1,2})\. (\p{L}+) (\d{4})/u.exec(
    texts[1],
  );
  // A card may have no day, so this heading binds the acts to the edition.
  const heading = /__headline">\s*LINE-UP <span[^>]*>(\d{4})</.exec(lineupPage.body);
  const growing = /Wie immer wächst unser Line-Up bis zum Festival[^.!]*/.exec(texts[1]);
  const month = days && MONTHS.indexOf(days[3]) + 1;
  const lineup = readActs(lineupPage);
  if (!month || !growing || !lineup.length) return { status: "withheld" };
  const [excerpt, first, last, , year] = days;
  if (edition?.[1] !== year || heading?.[1] !== year) return { status: "withheld" };
  const date = (day) =>
    [year, ...[String(month), day].map((part) => part.padStart(2, "0"))].join("-");
  const claim = ({ stepId: role }, field, value, text) => ({ field, value, role, excerpt: text });
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: texts.some((text) => STOPPED.test(text)) ? [NOTICE] : [],
    claims: [
      claim(news, "startDate", date(first), excerpt),
      claim(news, "endDate", date(last), excerpt),
      claim(news, "status", "partial", growing[0]),
      // An excerpt has at most 2,000 characters.
      claim(lineupPage, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
    ],
  };
}
