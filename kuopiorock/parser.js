// The header of every page has the dates. /ohjelma/ has one card for each act, with the name as its heading.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const OTHER_YEAR = "The programme names another year";
// One sentence at most. The point in "29.–31.7." does not end it.
const PART = "(?:\\d\\.|[^.!?]){0,80}";
// "joudumme perumaan", "siirretään" (but not the link "Siirry sisältöön"), "ei voida järjestää", "jää väliin"
const STOPPED = new RegExp(
  [
    "peru(?!s|na)|siirt|siirr(?!y(?:t|tte)?(?!\\p{L}))|lykk?ä|välivuo|luovu(?:mme|taan)|konkurss|tau(?:oll|koa)",
    `(?<!\\p{L})(?:ei|eikä|eivät|emme)(?!\\p{L})${PART}(?:järjest(?:et(?!ään)|ä(?!j))|toteu|(?:pide|näh)[dt]ä(?!än))`,
    `(?:järjestä|pitä)mättä|toteutumatta|järjestämi${PART}(?<!\\p{L})(?:ei(?!\\p{L})|mahdoton)`,
    `(?<!\\p{L})jä(?:ä|i|te)${PART}väliin|pitä${PART}tauon|uu[ds]\\p{L}* (?:ajankoh|päivämäär)`,
    "cancel|postpon|reschedul|call(?:ed)? off|moved to|new dates?(?!\\p{L})",
    `(?<!\\p{L})(?:not|cannot|unable|\\p{L}+n['’]t) ${PART}(?:place|held|happen|ahead|host|organi[sz])`,
  ].join("|"),
  "iu",
);
// A remark that names a tribute, a cover band or another performer.
const TRIBUTE = /trib|cover|revival|hom+age|kunnia|muisto|esittä|\bby /i;
// Announcements of more names and acts without a name.
const PLACEHOLDER = new RegExp(
  [
    "(?<!\\p{L})(?:julki|nimiä|nimeä|artisteja|esiintyjiä|bändejä|tb[acd])(?!\\p{L})|julkist|julkais|tulossa",
    "ilmoitetaan|vahvist|myöhemmin|pääesiintyj|announced|confirmed|revealed|coming soon|^[^\\p{L}\\d]+$",
    "^(?:(?:ja|sekä|ynnä|plus|[+&]) ?)?(?:(?:mon(?:et|ia|ta)|paljon) )?" +
      "(?:loput|loppukattaus|lisää|muut|muita|muuta)(?!\\p{L})",
    "^(?:(?:and|plus|[+&]) ?(?:many |much )?|many |much )more(?!\\p{L})|^more (?:names|artists|acts|bands|to come)",
    "^(?:salai|yllätys|secret|surprise|mystery|special)\\p{L}*[ -]?(?:pää)?" +
      "(?:esiinty|artisti|viera|bänd|nimi|(?:act|artist|guest|headliner|set)s?(?!\\p{L}))",
  ].join("|"),
  "iu",
);
// Only text goes to cheerio: a document tree of a whole page would take seconds with a longer bill.
const text = (source) =>
  cheerio
    .load(source.replace(/<[^>]*>/g, " "), null, false)
    .text()
    .replace(/\s+/g, " ")
    .trim();
const visible = ({ body }) => text(body.replace(/<(script|style|noscript)\b[^]*?<\/\1>/g, " "));
const titleOf = ({ body }) => text(/<title>([^<]*)</.exec(body)[1]);

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** "29.-31.7.2027" */
function readDates({ body }, editionYear) {
  const line =
    /<div class="header-center-content">\s*(\d{1,2})\. ?[–-] ?(\d{1,2})\.(\d{1,2})\.(\d{4})\s*</.exec(
      body,
    );
  check(line, "The date line changed");
  const [, first, last, month, year] = line;
  check(Number(year) === editionYear, "The date line shows another edition");
  const date = (day) => [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { startDate: date(first), endDate: date(last) };
}

/** Cut the remarks at the end, but keep a tribute: without that word the act would be the original artist. */
const cleanName = (name) =>
  name.replace(/ [([][^()[\]]*[)\]](?=(?: [([][^()[\]]*[)\]])*$)/g, (remark) =>
    TRIBUTE.test(remark) ? remark : "",
  );

function readActs({ body }) {
  const cards = body.split('<div class="artist-lift ').slice(1);
  const names = cards.map((card) => {
    // The time of the concert has its own element behind the name.
    const title = /<div class="artist-title">\s*<h3[^>]*>([^<]+)</.exec(card);
    check(title, "A card has no name");
    return cleanName(text(title[1]));
  });
  const acts = [...new Set(names)].filter((name) => !PLACEHOLDER.test(name));
  check(acts.length && acts.every(Boolean), "The cards of the acts changed");
  return acts;
}

const yearsIn = (words) => (words.match(/(?<!\d)20\d\d(?!\d)/g) ?? []).map(Number);

function readWarnings(documents, programme, editionYear) {
  const stopped = documents.some((page) => {
    const words = visible(page);
    return STOPPED.test(words) || yearsIn(words).includes(editionYear + 1);
  });
  const other = yearsIn(visible(programme)).some((year) => year !== editionYear);
  return [...(stopped ? [NOTICE] : []), ...(other ? [OTHER_YEAR] : [])];
}

function parse({ editionYear, documents }) {
  const [home, programme] = documents;
  check(titleOf(home) === "Kuopiorock", "The title of the home page changed");
  check(titleOf(programme) === "Ohjelma – Kuopiorock", "The title of the programme changed");
  const [dates, repeated] = documents.map((page) => readDates(page, editionYear));
  check(JSON.stringify(dates) === JSON.stringify(repeated), "The two pages have other dates");
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "kuopiorock",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...dates,
      // The programme says that the rest follows in February 2027, so the bill stays open.
      status: "partial",
      lineup: readActs(programme),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate"),
        ...evidence(programme, "startDate", "endDate", "status", "lineup"),
      ],
      warnings: readWarnings(documents, programme, editionYear),
    },
  };
}
