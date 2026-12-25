// The header of both pages states the days and the town. /cartel/ lists the acts with "·" between them.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const MONTHS =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre";
const read = (node) => node.text().replace(/\s+/g, " ").trim();
const source = ({ body }) => body.replace(/<(script|style)\b[^]*?<\/\1>/g, "");
/** Small letters without accents. All word lists below use this form. */
const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/(?:\s|&nbsp;)+/g, " ")
    .trim();
const STOPPED = new RegExp(
  "\\b(?:cancel|anula|aplaz|pospon|pospues|suspen[ds]|desconvoc|reprogram|retras|paraliz|interrump|" +
    "reembols|traslad(?:a|an|amos|ado|ara|aran)\\b|se (?:muda|mueve|pasa) a\\b|sin efecto|no habra|" +
    "(?:nuev[ao]s?|otras?) (?:fechas?|sede|ubicacion|recinto)|" +
    "(?:cambi|mud|muev)\\w* (?:\\w+ ){0,2}(?:fechas?|sede|ubicacion|lugar|recinto)\\b|" +
    "no (?:\\w+ ){0,3}(?:celebr|realiz|hara\\b|t\\w+ lugar|a cabo|vuelv|volver|regres)|" +
    "(?:no hay|sin) (?:vina rock|festival|edicion)|postpon|reschedul|called off)",
);
const isStopped = (page) => STOPPED.test(plain(source(page).replace(/<[^>]*>/g, " ")));

const WEEKDAY = "lunes|martes|miercoles|jueves|viernes|sabado|domingo";
const KIND = "artistas?|bandas?|grupos?|nombres|confirmaciones|sorpresas?";
// "JUEVES 29", "VIERNES 30 DE ABRIL DE 2027", "DÍA 1"
const DAY = new RegExp(
  `^(?=.)(?:${WEEKDAY}|dia)?,? ?(?:\\d{1,2})?(?: (?:de )?(?:abril|mayo))?(?: (?:de )?\\d{4})?$`,
);
// These entries of a list are left out.
const LABELS = [
  DAY,
  // "Y MUCHXS MÁS", "+40 ARTISTAS MÁS", "Y MÁS DE 30 BANDAS", "3 DÍAS"
  new RegExp(
    "^(?:y |\\+ ?)*(?:much\\S+ (?=.))?(?:mas(?: |$))?(?:de )?(?:\\d+ (?=.))?" +
      `(?:${KIND}|dias|escenarios)?(?: ?mas)?$`,
  ),
  new RegExp(`^(?:(?:mas )?(?:${KIND}) )?(?:tb[ac]|sorpresa|por \\w+ar|proximamente|muy pronto)$`),
  /^(?:escenario|carpa) .|^(?:fiesta de )?bienvenida$/,
];
// Any other entry with one of these signs or words stops the check, because it may be no name.
const DOUBTFUL = new RegExp(
  "[€%+:•|()[\\]]| [-–/] |www\\.|\\b(?:dias?|abril|mayo|mas|artistas?|bandas|grupos|nombres|" +
    `sorpresas?|confirma\\w*|anuncia\\w*|proximamente|fiesta|bienvenida|escenarios?|carpa|horas|${WEEKDAY}|` +
    "anos|aniversario|tribut\\w*|homenaje|abonos?|entradas?|venta|compra\\w*|vina ?rock|20\\d\\d)\\b",
);

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** 29, 30 ABRIL Y 1 MAYO 2027 · VILLARROBLEDO, ALBACETE */
function readBanner(html) {
  const line = /^(\d{1,2}), \d{1,2} (\p{L}+) Y (\d{1,2}) (\p{L}+) (\d{4}) · (\p{L}+), \p{L}+$/u;
  const lines = html("header h2")
    .toArray()
    .flatMap((heading) => line.exec(read(html(heading))) ?? []);
  check(lines.length === 7, "The date line changed");
  return lines;
}

function isoDay(year, month, day) {
  const number = MONTHS.split(" ").indexOf(month.toLowerCase()) + 1;
  check(number, "Unknown month");
  return [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-");
}

/** "BENITO KAMELAS (30 AÑOS)" loses its remark. "QUEEN (TRIBUTO)" is not Queen, so it stops the check. */
function actName(entry, banner) {
  const name = entry
    .replace(/(\S)\s*[([](?![^)\]]*(?:tribut|homenaje|cover))[^()[\]]*[)\]]/gi, "$1")
    .replace(/(\S) (?:- )?tributo a .*$/i, "$1")
    .trim();
  const words = plain(name);
  if (banner.includes(name) || LABELS.some((form) => form.test(words))) return "";
  check(name.length <= 60 && !DOUBTFUL.test(words), `This may be no act: ${name}`);
  return name;
}

function readActs(html, banner, editionYear) {
  // "PRIMER AVANCE", "CARTEL COMPLETO", "CARTEL VIÑA ROCK 2027", but no other year
  const title = new RegExp(
    "^(?:(?:primer|segundo|tercer|cuarto|quinto|ultimo|nuevas) )?(?:avance|cartel|confirmaciones)" +
      `(?: (?:de|por|cartel|completo|final|dias|vina|rock|${editionYear}))*$`,
  );
  let heading = "";
  const names = html("main .elementor-widget-heading, main .elementor-widget-text-editor")
    .toArray()
    .flatMap((widget) => {
      const block = html(widget);
      if (block.is(".elementor-widget-heading")) heading = plain(block.text());
      else if (block.text().includes("·")) {
        check(title.test(heading) || DAY.test(heading), "A list stands below another heading");
        block.find("br").replaceWith("·");
        const lines = block.find("p").toArray();
        return lines.flatMap((line) => read(html(line)).split("·"));
      }
      return [];
    })
    .map((entry) => actName(entry, banner))
    .filter(Boolean);
  check(names.length, "The list of acts changed");
  const known = new Set();
  return names.filter((name) => !known.has(name.toLowerCase()) && known.add(name.toLowerCase()));
}

function parse({ editionYear, documents }) {
  const [home, bill] = documents;
  // Only the part up to this tag becomes a document tree, because that costs most of the time.
  const load = (page, end) => cheerio.load(source(page).split(end)[0]);
  const pages = [load(home, "</header>"), load(bill, "</main>")];
  const [line, ...stated] = readBanner(pages[0]);
  check(readBanner(pages[1])[0] === line, "The two pages differ");
  const [first, firstMonth, last, lastMonth, year, town] = stated;
  check(Number(year) === editionYear, "The pages show another edition");
  // Viña Rock 2027 | 29 abril - 1 mayo | Villarrobledo, Albacete
  const days = `${first} ${firstMonth} - ${last} ${lastMonth}`.toLowerCase();
  const [name, period, place] = read(pages[0]("head > title")).split(" | ");
  const city = place?.split(",")[0];
  check(
    name === `Viña Rock ${year}` && period === days && city.toUpperCase() === town,
    "The title of the home page changed",
  );
  check(read(pages[1]("head > title")) === `${name} | Cartel`, "This is not the line-up of 2027");
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "vina-rock",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      startDate: isoDay(year, firstMonth, first),
      endDate: isoDay(year, lastMonth, last),
      city,
      // The organizer calls the list a first part, so the bill stays open.
      status: "partial",
      lineup: readActs(pages[1], line, editionYear),
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city"),
        ...evidence(bill, "startDate", "endDate", "city", "status", "lineup"),
      ],
      warnings: documents.some(isStopped) ? [NOTICE] : [],
    },
  };
}
