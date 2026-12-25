// A news item of the organizer names the year and the three days. Each day has a page with one card for each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const MONTHS =
  "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro";
// The festival also has a stage for comedians and one for writers.
const NO_MUSIC = /Palco (?:Comédia|Literário)/iu;
const read = (node) => node.text().replace(/\s+/g, " ").trim();
const source = ({ body }) => body.replace(/<(script|style)\b[^]*?<\/\1>/g, "");
/** Small letters without accents. All word lists below use this form. */
const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/(?:\s|&nbsp;)+/g, " ");
const STOPPED = new RegExp(
  "\\b(?:cancel|anula|adiament|adi(?:a|ar|ad[oa]s?|am|amos|ou|aram|ara|arao)\\b|suspen[sd]|reagend|" +
    "remarca|reembols|interromp|sem efeito|transfer(?:e|em|id[oa]s?|imos|ir|iu|iram|encia)\\b|" +
    "(?:nov[ao]s?|outr[ao]s?) (?:datas?|local|recinto)\\b|" +
    "(?:mud|alter|troc)\\w* (?:\\w+ ){0,2}(?:datas?|local|recinto)\\b|mud\\w+(?:-se)? para\\b|" +
    "nao (?:\\w+ ){0,3}(?:realiz|acontec|decorre|fara\\b|t\\w+ lugar|avanca|regress|volta)|" +
    "nao havera|(?:nao ha|sem) (?:nos alive|festival|edicao)|postpon|reschedul|called off)",
);
const isStopped = (page) => STOPPED.test(plain(source(page).replace(/<[^>]*>/g, " ")));
// Cards without a name: "Novos nomes em breve", "Artista surpresa"
const PLACEHOLDER = new RegExp(
  "\\b(?:em breve|brevemente|(?:a|por) (?:anunciar|confirmar|revelar)|to be announced|coming soon)\\b|" +
    "^(?:muit[oa]s )?(?:mais|nov[oa]s|outr[oa]s) (?:artistas|nomes|bandas|confirmacoes)\\b|" +
    "^(?:tb[ac]|(?:artista|nome|banda|dj|convidad[oa]) (?:surpresa|especial|secret[oa]))$",
);
// Any other card with one of these signs or words stops the check, because it may be no name.
const DOUBTFUL = new RegExp(
  "[€%:|()[\\]]| [-–/] |\\b(?:nos alive|festival|palco|cartaz|bilhetes?|passes?|passatempo|mais|artistas?|" +
    "nomes?|bandas|confirmac\\w*|convidad[oa]s?|guests?|surpresa|tribut\\w*|homenagem|20\\d\\d)\\b",
);
// Only the main part becomes a document tree, because that costs most of the time.
const load = (page) => cheerio.load(/<main\b[^]*<\/main>/.exec(source(page))[0]);

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Em 2027, … do festival, que regressa ao Passeio Marítimo de Algés, de 8, 9 e10 de julho. */
function readNews(page, editionYear) {
  const sentence =
    /Em (\d{4}), .{1,150} que regressa ao Passeio Marítimo de (\p{L}+), de (\d+), (\d+) e ?(\d+) de (\p{L}+)\./u;
  const [, year, city, first, second, last, month] =
    sentence.exec(read(load(page)(".entry-content"))) ?? [];
  const number = MONTHS.split(" ").indexOf(month) + 1;
  check(number, "The news item changed");
  check(Number(year) === editionYear, "The news item describes another edition");
  const days = [first, second, last].map((day) =>
    [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-"),
  );
  return { city, days, short: month.slice(0, 3).toUpperCase() };
}

/** "Tricky (UK)" and "Tricky - DJ Set" are Tricky. "Queen (Tributo)" is not Queen, so it stops the check. */
function actName(title) {
  const name = title
    .replace(/(\S)\s*[([](?![^)\]]*(?:tribut|homenag|cover))[^()[\]]*[)\]]/gi, "$1")
    .replace(/(\S) (?:[-–] )?(?:dj|live) (?:set|act)$/i, "$1")
    .replace(/(\S) (?:- )?tributo a .*$/i, "$1")
    .trim();
  const words = plain(name);
  if (PLACEHOLDER.test(words)) return "";
  check(name && !DOUBTFUL.test(words), `This may be no act: ${name}`);
  return name;
}

/** "The Strokes" with "Palco NOS . 08 JUL" or "Tom Misch" with "08 JUL . Palco Heineken" */
function readActs(page, date, short) {
  const html = load(page);
  const day = date.slice(8);
  check(read(html(".datetitle h1")) === `${Number(day)} ${short}`, "The page shows another day");
  const names = html(".portfolio-item")
    .toArray()
    .flatMap((card) => {
      const details = read(html(card).find(".description"));
      const name = NO_MUSIC.test(details) ? "" : actName(read(html(card).find("h4")));
      if (!name) return [];
      check(details.includes(`${day} ${short}`), "An act has no day or plays on another day");
      return name;
    });
  check(names.length, "The cards of the acts changed");
  return names;
}

function parse({ editionYear, documents }) {
  const [home, ...pages] = documents;
  const news = pages.pop();
  const { city, days, short } = readNews(news, editionYear);
  const known = new Set();
  const lineup = pages
    .flatMap((page, index) => readActs(page, days[index], short))
    .filter((name) => !known.has(name.toLowerCase()) && known.add(name.toLowerCase()));
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "nos-alive",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      startDate: days[0],
      endDate: days[2],
      city,
      // The organizer announces more acts every few days, so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        // The public source link of the dates goes to the first page, the news item.
        ...evidence(news, "startDate", "endDate", "city"),
        ...evidence(home, "startDate", "endDate", "city", "status"),
        ...pages.flatMap((page) => evidence(page, "lineup")),
      ],
      warnings: documents.some(isStopped) ? [NOTICE] : [],
    },
  };
}
