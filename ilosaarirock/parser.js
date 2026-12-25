// The header of every page has the dates, and the title of the home page repeats them. /ohjelma/ has one card
// for each act. The name is its heading, with the country behind it.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const OTHER_YEAR = "The programme names another year";
// One sentence at most. The point in "16.–18.7." does not end it.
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
// Two ordinary sentences of the info page: tickets when single acts cancel, and the way to the site.
const ORDINARY = /artistien peruuntumisten takia|siirtyminen festivaalialueelle/g;
const COUNTRY = /<sup>\s*[A-Z]{2,3}(?:\/[A-Z]{2,3})*\s*<\/sup>/;
// The pages are long and deep. A document tree of a whole page would take seconds.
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

/** "16.–18.7.2027" */
function readHeader({ body }) {
  const line = / sg-header__header-text-row--first">([^<]+)</.exec(body);
  check(line, "The header changed");
  return text(line[1]);
}

function readDates(line, editionYear) {
  const parts = /^(\d{1,2})\. ?[–-] ?(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(line);
  check(parts, "The date line changed");
  const [, first, last, month, year] = parts;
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
  const cards = body.split('data-artist-type="artist"').slice(1);
  const names = cards.map((card) => {
    const title = /<h3 class="sg-artists-list__item-title">([^]*?)<\/h3>/.exec(card);
    check(title, "A card has no name");
    return cleanName(text(title[1].replace(COUNTRY, " ")));
  });
  const acts = [...new Set(names)].filter((name) => !PLACEHOLDER.test(name));
  check(acts.length && acts.every(Boolean), "The cards of the acts changed");
  return acts;
}

const yearsIn = (words) => (words.match(/(?<!\d)20\d\d(?!\d)/g) ?? []).map(Number);

function readWarnings(documents, programme, editionYear) {
  const stopped = documents.some((page) => {
    const words = visible(page);
    return STOPPED.test(words.replace(ORDINARY, " ")) || yearsIn(words).includes(editionYear + 1);
  });
  const other = yearsIn(visible(programme)).some((year) => year !== editionYear);
  return [...(stopped ? [NOTICE] : []), ...(other ? [OTHER_YEAR] : [])];
}

function parse({ editionYear, documents }) {
  const [home, info, programme] = documents;
  const line = readHeader(home);
  check(titleOf(home) === `Ilosaarirock - ${line}`, "The title of the home page changed");
  check(titleOf(programme) === "Ohjelma - Ilosaarirock", "The title of the programme changed");
  check(
    documents.every((page) => readHeader(page) === line),
    "The pages have other dates",
  );
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "ilosaarirock",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      ...readDates(line, editionYear),
      // The home page names some acts "and many others", so the bill stays open.
      status: "partial",
      lineup: readActs(programme),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "status"),
        ...evidence(info, "startDate", "endDate"),
        ...evidence(programme, "lineup"),
      ],
      warnings: readWarnings(documents, programme, editionYear),
    },
  };
}
