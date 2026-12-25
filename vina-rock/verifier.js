// Reads the source text: the description of the site in the search data of both pages, the year in the
// text of /cartel/, and the entries between "·", whatever their elements are.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const MONTHS =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(
    " ",
  );
const source = ({ body }) => body.replace(/<(script|style)\b[^]*?<\/\1>/g, " ");
const decode = (text) => cheerio.load(text).text().replace(/\s+/g, " ");
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const textOf = (page) => plain(decode(source(page).replace(/<[^>]*>/g, " ")));
const STOPPED = [
  /\b(?:cancel|anula|aplaz|pospon|pospues|suspen[ds]|desconvoc|reprogram|retras|reembols)/,
  /\b(?:paraliz|interrump|postpon|reschedul|called off)|\bsin efecto\b|\bno habra\b/,
  /\btraslad(?:a|an|amos|ado|ara|aran)\b|\bse (?:muda|mueve|pasa) a\b/,
  /\b(?:nuev[ao]s?|otras?) (?:fechas?|sede|ubicacion|recinto)\b/,
  /\b(?:cambi|mud|muev)\w* (?:\w+ ){0,2}(?:fechas?|sede|ubicacion|lugar|recinto)\b/,
  /\bno (?:\w+ ){0,3}(?:celebr|realiz|hara\b|t\w+ lugar|a cabo|vuelv|volver|regres)/,
  /\b(?:no hay|sin) (?:vina rock|festival|edicion)\b/,
];
/** The parser does not know the last two signs: "a octubre" and the next year. They stop the check. */
function isStopped(page, year) {
  const text = textOf(page);
  const moved = MONTHS.filter((month) => !/abril|mayo/.test(month)).join("|");
  const signs = [`\\b(?:a|para) (?:\\w+ de )?(?:${moved})\\b`, `\\b${year + 1}\\b`];
  return [...STOPPED, ...signs.map((sign) => new RegExp(sign))].some((sign) => sign.test(text));
}

// An entry that has only such words and numbers is a day, a place, a style or an announcement.
const NO_NAME = new Set(
  (
    "y a al de del en la las el los por para con lunes martes miercoles jueves viernes sabado domingo " +
    "dia dias noche abril mayo mas artista artistas bandas grupo grupos nombre nombres " +
    "confirmacion confirmaciones confirmar anunciar anuncio avance cartel proximamente muy pronto tba tbc " +
    "sorpresa sorpresas invitado invitados especial fiesta bienvenida apertura cierre escenarios horas " +
    "musica vina rock villarrobledo albacete mestizaje rap metal reggae dub electronica punk ska"
  ).split(" "),
);
/** "TIERRA SANTA (30 AÑOS)" is an act, "Y MUCHXS MÁS" and "ESCENARIO NEGRITA" are none. */
function actName(entry) {
  const [name] = entry
    .trim()
    .replace(/(?<=\S) ?[([](?!.*(?:tribut|homenaje|cover))[^()[\]]*[)\]]/gi, "")
    .split(/(?<=\S) (?:- )?tributo a /i);
  const words = plain(name).split(/[^\p{L}\d@]+/u);
  const isName = words.some((word) => !NO_NAME.has(word) && !/^(?:\d*|much.*)$/.test(word));
  return isName && !/^(?:escenario|carpa) /i.test(name) ? name : "";
}

/** "29, 30 de abril y 1 de mayo de 2027 en Villarrobledo" describes the site. */
function readSite({ body }) {
  const statement =
    /"description":"((\d+), \d+ de (\p{L}+) y (\d+) de (\p{L}+) de (\d{4}) en (\p{L}+))"/u;
  const [, excerpt, first, firstMonth, last, lastMonth, year, city] = statement.exec(body) ?? [];
  if (!excerpt) return;
  const date = (month, day) =>
    `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
  const facts = { startDate: date(firstMonth, first), endDate: date(lastMonth, last), city };
  return { excerpt, year: Number(year), facts };
}

function readBill(page) {
  const main = /<main\b[^]*<\/main>/.exec(source(page))?.[0] ?? "";
  // "Este es el primer avance de cartel de Viña Rock 2027." and every other edition that the text names
  const editions = decode(main.replace(/<[^>]*>/g, " ")).matchAll(
    /(?:viña rock|cartel|avance|edici[óo]n)\D{0,30}\b(20\d\d)\b/gi,
  );
  const headings = [];
  const acts = new Map();
  let heading = "";
  for (const part of main.split("</div>")) {
    heading = /<h\d[^>]*>([^<]*)</.exec(part)?.[1].trim() ?? heading;
    if (!part.includes("·")) continue;
    headings.push(heading);
    const lines = part.replace(/<\/p>|<\/h\d>|<br\b/g, "·$&").replace(/<[^>]*>/g, "");
    for (const name of decode(lines).split("·").map(actName))
      if (name && !acts.has(name.toLowerCase())) acts.set(name.toLowerCase(), name);
  }
  return { headings, acts: [...acts.values()], years: new Set([...editions].map(([, y]) => +y)) };
}

function parse({ documents }) {
  const [home, bill] = documents;
  const [site, repeated] = documents.map(readSite);
  const { headings, acts, years } = readBill(bill);
  const title = `"name":"Viña Rock ${site?.year} | Cartel"`;
  if (!acts.length || !site || site.excerpt !== repeated?.excerpt || !bill.body.includes(title))
    return { status: "withheld" };
  if (years.size !== 1 || !years.has(site.year)) return { status: "withheld" };
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const dates = (page) =>
    Object.entries(site.facts).map(([field, value]) => claim(page, field, value, site.excerpt));
  return {
    status: "confirmed",
    editionYear: site.year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      ...dates(home),
      ...dates(bill),
      claim(bill, "status", "partial", headings.join(" | ").slice(0, 2000)),
      // An excerpt has at most 2,000 characters, and a longer line-up will exceed them.
      claim(bill, "lineup", acts, acts.join(", ").slice(0, 2000)),
    ],
    warnings: documents.some((page) => isStopped(page, site.year)) ? [NOTICE] : [],
  };
}
