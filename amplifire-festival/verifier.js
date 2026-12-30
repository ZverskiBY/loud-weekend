// Reads the source text: the days and the town above the address at the end of the page, and the name of each
// act from the heading of its popup. The logos give the order and the spelling, because the headings mix
// capitals and small letters ("the hives", "BAITS").
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark or a sign that the recipe does not know";
const STOPPED = [
  // "abgesagt", "fällt leider aus", "findet 2027 nicht statt", "wird es kein Festival geben"
  /absag|abgesag|abzusagen|abgeblasen|gestrichen|(?<!vor)aussetz|ausgesetzt|insolven|schweren herzens/i,
  /entfäll|entfiel|entfallen|ausf[aä]ll|ausgefallen|\bf(?:ällt|iel|allen)\b[^.!?]{0,60}\baus\b/i,
  /verschieb|verschob|verleg(?:t|en|ung)|nachgeholt|(?:ersatz|nachhol|neue[nr]? |andere[nr]? )termin/i,
  /pausier|(?:festival|zwangs)pause|\b(?:macht|legt|machen|legen)\b[^.!?]{0,60}\bpause\b/i,
  /\b(?:nicht|erst)\b[^.!?]{0,60}\b(?:statt|stattfinden|durchgef|durchf|veranstaltet)/i,
  /\bnicht (?:mehr )?geben\b|\bkeine?n? (?:\S+ ){0,2}(?:festival|amplifire|ausgabe)\b/i,
  /\b(?:zieht|ziehen) (?:\S+ ){0,4}um\b|umgezogen|\bneue[nrsm]? (?:gelände|location|ort)\b/i,
  /cancel|postpon|reschedul|called off|new dates?\b|\bno (?:festival|amplifire)\b/i,
  /\b(?:not|no longer|won['’]t) (?:\S+ ){0,6}(?:tak(?:e|ing) place|happen|go(?:ing)? ahead)/i,
];
// The organizer keeps parts of the page that no visitor sees, so a logo there is not announced yet.
const HIDDEN = ".elementor-hidden-desktop.elementor-hidden-tablet.elementor-hidden-mobile";
const MONTHS = "jan feb mär apr mai jun jul aug sep okt nov dez".split(" ");
// An entry with a word of OPEN, or with no other words than the fillers, is no act.
const OPEN =
  "tba tbc tbd folgt folgen angekündigt bekannt bekanntgegeben announced".split(" ");
const FILLERS = (
  "act acts aftershow amplifire and artist artists band bands bald be coming confirmed demnächst dj festival " +
  "gast geheim geheime geheimer gäste guest guests headliner in kürze künstler local logo many mehr more " +
  "mystery name newcomer nn noch opener party placeholder platzhalter secret set show soon special stay " +
  "support surprise to top tuned und viele warmup weitere weiterer freitag samstag friday saturday"
).split(" ");
const plain = (source) =>
  cheerio
    .load(source.replace(/<(script|style|svg)\b[^]*?<\/\1>|<[^>]*(?:>|$)/g, " "), null, false)
    .text()
    .replace(/\s+/g, " ")
    .trim();

function isAct(name) {
  const words =
    name
      .toLowerCase()
      .replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1")
      .match(/[\p{L}\d]+/gu) ?? [];
  const text = words.filter((word) => !/^\d+$/.test(word));
  if (!text.length) return words.length > 0;
  const isOpen = (word) => OPEN.includes(word) || word.startsWith("überraschung");
  return !text.some(isOpen) && !text.every((word) => FILLERS.includes(word));
}

// "(UK)", "(USA/DE)" and "(live)" are no part of a name, and "- a tribute to …" is a remark.
const CUT = [
  / [-–] (?:an? )?tribute to .+$/i,
  / ?[([][A-Z]{1,3}(?: ?[,/&-] ?[A-Z]{1,3})*[)\]]$/,
  / ?[([](?:live|live set|dj[ -]?set|akustik|acoustic|solo)[)\]]$/i,
];
function cleanName(name) {
  const act = CUT.reduce((rest, form) => rest.replace(form, ""), name.trim());
  return act === name ? name : cleanName(act);
}
// "Brutus (Revival)", but also "Leto / Pabst" or "Neu: Leto"
const isUnclear = (name) =>
  (/[([]/.test(name) && !/tribute|cover/i.test(name)) || /[:;|•·]| [/+–-] /.test(name);
/** "Hana Lili" and "Hana lili." have the same letters. */
const letters = (name) =>
  name
    .normalize("NFKD")
    .toLowerCase()
    .split(/[^\p{L}\d]+/u)
    .filter((word) => !["and", "und"].includes(word))
    .join("");

/** The address of each popup and the name in its heading. */
function readPopups(popups) {
  const names = popups.map((popup) => {
    const [, link] = /&quot;a\[href=\\&quot;(#[^&\\]+)/.exec(popup.slice(0, 2000)) ?? [];
    const [, heading = ""] =
      /<h3 class="elementor-heading-title[^>]*>([^]*?)<\/h3>/.exec(popup) ?? [];
    return [link, cleanName(plain(heading))];
  });
  return new Map(names.filter(([link]) => link));
}

function readActs(section, names) {
  const html = cheerio.load(section, null, false);
  html(HIDDEN).remove();
  const logos = [...html.html().matchAll(/<a [^>]*href="(#[^"]+)"[^>]*>\s*<img\b([^>]*)>/g)];
  const acts = logos.flatMap(([, link, picture]) => {
    if (!names.has(link)) return [];
    const [, label = ""] = / alt="([^"]*?)(?: logo)?\s*"/i.exec(picture) ?? [];
    const spelling = cleanName(plain(label));
    return letters(spelling) === letters(names.get(link)) ? spelling : names.get(link);
  });
  return [...new Set(acts)].filter(isAct);
}

function parse({ documents: [page] }) {
  const { stepId: role, url, observedAt, body } = page;
  const [main, ...popups] = body.slice(body.indexOf("<body")).split('data-elementor-type="popup"');
  const questions = main.indexOf('id="faq"');
  const address = main.indexOf('id="footer_signet"');
  const [top, end] = [main.slice(0, questions), main.slice(address)].map(plain);
  const line =
    /(\d+)\. ?(?:&|und|bis|[-–]) ?(\d+)\. (\p{L}{3})\p{L}* (\d{4}) [^.]{0,60}\b\d{5} (\p{Lu}\p{L}+)/u.exec(
      end,
    );
  if (questions < 0 || address < questions || !line) return { status: "withheld" };
  const [excerpt, first, last, name, year, city] = line;
  const month = MONTHS.indexOf(name.toLowerCase());
  const date = (day) =>
    new Date(Date.UTC(Number(year), month, Number(day))).toISOString().slice(0, 10);
  // The top of the page repeats the days: "Hamburg, 06. & 07. August 2027".
  const days = [
    ...top.matchAll(/\b0?(\d+)\. ?(?:&|und|bis|[-–]) ?0?(\d+)\. (\p{L}+) (\d{4})/gu),
  ].map((form) => form.slice(1).join(" "));
  const stated = [Number(first), Number(last), /\p{L}{4,}|Mai/u.exec(excerpt)[0], year].join(" ");
  if (!days.length || days.some((form) => form !== stated)) return { status: "withheld" };
  const names = readPopups(popups);
  const section = main.slice(main.search(/>\s*Line-Up\s*<\/h2>/), main.indexOf('id="info"'));
  const text = plain(section);
  const lineup = readActs(section, names);
  // The popups of the last edition are still there, so its logos below the new ones would count too.
  if (!lineup.length || text.includes(String(Number(year) - 1))) return { status: "withheld" };
  const notices = popups.filter((popup) => !popup.slice(0, 2000).includes("open_selector"));
  const texts = [top, end, ...notices.map(plain)];
  const next = String(Number(year) + 1);
  const stopped = texts.some(
    (text) => text.includes(next) || STOPPED.some((form) => form.test(text)),
  );
  const claim = (field, value, quote) => ({ field, value, role, excerpt: quote });
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: [{ role, url, observedAt }],
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    claims: [
      claim("startDate", date(first), excerpt),
      claim("endDate", date(last), excerpt),
      claim("city", city, excerpt),
      claim("status", "partial", /And many more/i.exec(text)?.[0] ?? "Line-Up"),
      // An excerpt has at most 2,000 characters.
      claim("lineup", lineup, lineup.join(", ").slice(0, 2000)),
    ],
  };
}
