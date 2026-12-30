// One long page. Its heading has the days and the town, and the section "Line-Up" has one logo for each act.
// A logo opens a popup about the act. The page also keeps the popups and the opening hours of 2026.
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
const MONTHS =
  "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(" ");
// The organizer keeps parts of the page that no visitor sees, so a logo there is not announced yet.
const HIDDEN = ".elementor-hidden-desktop.elementor-hidden-tablet.elementor-hidden-mobile";
const DAYS = /(\d{1,2})\. ?(?:&|und|bis|[-–]) ?(\d{1,2})\. (\p{L}+) (\d{4})/u;
// An entry with a word of OPEN, or with no other words than the fillers, is no act.
const OPEN =
  /(?<!\p{L})(?:tb[acd]|folg(?:t|en)|angekündigt|bekannt(?:gegeben)?|announced|überraschung\p{L}*)(?!\p{L})/iu;
const FILLERS = new Set(
  (
    "act acts aftershow amplifire and artist artists band bands bald be coming confirmed demnächst dj festival " +
    "gast geheim geheime geheimer gäste guest guests headliner in kürze künstler local logo many mehr more " +
    "mystery name newcomer nn noch opener party placeholder platzhalter secret set show soon special stay " +
    "support surprise to top tuned und viele warmup weitere weiterer freitag samstag friday saturday"
  ).split(" "),
);
const read = (node) => node.text().replace(/\s+/g, " ").trim();

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function isAct(name) {
  const label = name.toLowerCase().replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1");
  const words = label.match(/\p{L}+/gu) ?? [];
  if (!words.length) return /\d/.test(label);
  return !OPEN.test(label) && words.some((word) => !FILLERS.has(word));
}

/** Cut "- a tribute to …" and a country or the kind of a set in brackets. Every other remark stays. */
function cleanName(name) {
  const label = name.trim().replace(/ [-–] (?:an? )?tribute to .+$/i, "");
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(label) ?? [];
  const isCountry = remark.split(/ ?[,/&-] ?/).every((code) => /^[A-Z]{1,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|akustik|acoustic|solo)$/i.test(remark);
  return act && (isCountry || isSet) ? cleanName(act) : label;
}
/** "Queen (Tribute)" is a name of its own. Another remark can mean the same, so a person has to look. */
const isUnclear = (name) =>
  (/[([]/.test(name) && !/tribute|cover/i.test(name)) || /[:;|•·]| [/+–-] /.test(name);

/** The answers to usual questions and the popups of a click also tell what happens after a cancellation. */
function split(body) {
  const [page, ...popups] = body
    .replace(/<(script|style|svg)\b[^]*?<\/\1>/g, "")
    .split('data-elementor-type="popup"');
  const [top, rest] = page.slice(page.indexOf("<body")).split('id="faq"');
  const [, footer] = (rest ?? "").split('id="footer_signet"');
  check(footer, "The outline of the page changed");
  const opened = popups.map(
    (popup) => /open_selector&quot;:&quot;a\[href=\\&quot;(#[^&\\]+)/.exec(popup)?.[1],
  );
  const notices = popups.filter((popup, index) => !opened[index]);
  return { top, footer, opened: new Set(opened), notices };
}

/** "Amplifire Festival — 06. & 07. August 2027, Hamburg". Every other date of this form has to agree. */
function readFacts(html, footer, editionYear) {
  const heading = read(html("h1.entry-title"));
  const [, , last, month, year] = DAYS.exec(heading) ?? [];
  const city = /^Amplifire Festival — [^,]+, (\p{Lu}\p{L}+)$/u.exec(heading)?.[1];
  const number = MONTHS.indexOf(month) + 1;
  check(city && number && Number(year) === editionYear, "The heading shows another edition");
  const forms = [...`${read(html("main"))} ${footer}`.matchAll(new RegExp(DAYS, "gu"))].map(
    (form) =>
      form
        .slice(1)
        .map((part) => part.replace(/^0/, ""))
        .join(" "),
  );
  check(new Set(forms).size === 1, "The page shows two dates");
  const date = (day) =>
    [year, ...[`${number}`, day].map((part) => part.padStart(2, "0"))].join("-");
  return { startDate: date(DAYS.exec(heading)[1]), endDate: date(last), city };
}

/** "The Hives Logo" links to "#thehives". An act counts as soon as it has its popup. */
function readActs(html, opened, editionYear) {
  const section = html("#lineup").first();
  check(!read(section).includes(String(editionYear - 1)), "The section shows an old line-up");
  const names = section
    .find('a[href^="#"] img')
    .toArray()
    .map((logo) => html(logo))
    .filter((logo) => opened.has(logo.closest("a").attr("href")) && !logo.closest(HIDDEN).length)
    .map((logo) => cleanName((logo.attr("alt") ?? "").trim().replace(/ Logo$/i, "")));
  const acts = [...new Set(names)].filter(isAct);
  check(acts.length && names.every(Boolean), "The logos of the acts changed");
  return acts;
}

function parse({ editionYear, documents: [page] }) {
  const { top, footer, opened, notices } = split(page.body);
  const title = /<title>([^<]*)<\/title>/.exec(page.body)?.[1] ?? "";
  check(title.startsWith("Amplifire Festival "), "The page title changed");
  const html = cheerio.load(top);
  const [end, ...others] = [footer, ...notices].map((part) =>
    read(cheerio.load(`<p ${part}`.replace(/<[^>]*(?:>|$)/g, " ")).root()),
  );
  const facts = readFacts(html, end, editionYear);
  const lineup = readActs(html, opened, editionYear);
  const stopped = [title, read(html("body")), end, ...others].some(
    (text) => text.includes(String(editionYear + 1)) || STOPPED.some((form) => form.test(text)),
  );
  const fields = [...Object.keys(facts), "status", "lineup"];
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "amplifire-festival",
      sourceUrl: page.url,
      fetchedAt: page.observedAt,
      observedEditionYears: [editionYear],
      ...facts,
      // The section ends with "And many more…", so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: fields.map((field) => ({
        field,
        sourceUrl: page.url,
        observedAt: page.observedAt,
      })),
      warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    },
  };
}
