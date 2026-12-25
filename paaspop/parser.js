// The home page has the days in its title, the answers name the place and the line-up page has one card
// for each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const NO_DAY = "An act has no day";
const REMARK = "An act has an unknown remark";
// These patterns read plain words, see "plain".
const STOPPED = [
  /annul|cancel|schrap|opgeschort|vervalt|vervallen|failli|stopgezet|van de baan/,
  /gelast|aflast|af(?:ge)?blaz|\bbla(?:zen|ast) .{0,60}\baf\b/,
  /uitstel|uitgesteld|\bstel(?:t|len) .{0,60}\buit\b/,
  /verplaats|verhuis|verzet|verdaag|schoven|schuiven|schuift|verschuiving/,
  /overslaan|overgeslagen|\bslaa[nt] .{0,60}\bover\b/,
  /\bniet (?:[a-z]+ ){0,3}(?:door|plaats)|\bgeen (?:doorgang|editie|festival|paaspop)/,
  /\b(?:nieuwe|andere|latere) dat(?:um|a)\b|\bnew dates?\b/,
  /postpon|reschedul|called off|\bnot (?:be )?(?:take|taking|go|going) (?:place|ahead)/,
];
const MONTHS =
  "januari februari maart april mei juni juli augustus september oktober november december".split(
    " ",
  );
const WEEKDAYS = ["ZO", "MA", "DI", "WO", "DO", "VR", "ZA"];
const PLACEHOLDERS = [
  /^(?:t ?b ?[acd]|n ?[nt] ?b)\b|\b(?:nader|nog) te (?:bepalen|bevestigen)\b/,
  /\bto (?:be (?:announced|confirmed|revealed)|come)\b|\bcoming soon\b/,
  /^(?:and |en |plus )?(?:many|much|lots) more\b|^(?:and|en|plus) more$|^more (?:names|acts|artists)$/,
  /\bveel meer\b|\bmeer (?:namen|acts|artiesten)\b|\bvolg(?:t|en)\b|\bbinnenkort\b|\bvervolgd\b/,
  /^(?:en |nog |veel |vele )+(?:meer|anderen)$|^(?:nieuwe )?headliner$/,
  /\bbekend (?:te )?(?:maken|gemaakt)\b|\bbekendgemaakt\b|\bnog (?:niet bekend|onbekend|geheim)\b/,
  /^(?:very )?(?:special|surprise|secret|mystery) (?:guest|act|artist|band|dj|set|headliner)s?(?: \d+)?$/,
  /^(?:geheime? |verrassings ?)(?:gast|act|artiest|optreden)(?:en|s)?(?: \d+)?$|^(?:surprise|verrassing)$/,
];
// Only these remarks are cut. Any other one stays, because the name alone could be the original artist of a
// tribute. A remark that is not about a tribute also raises a warning.
const HARMLESS = [
  / [–—] een (?:\p{L}+ )?ode aan (?:\d+ jaar )?Paaspop$/iu,
  / live met band$/i,
  / \([A-Z]{2,3}(?:\/[A-Z]{2,3})*\)$/,
  / \((?:live|dj[ -]?set)\)$/i,
];
const TRIBUTE = /\btribute|\bcover(?:s|band)?\b/i;
/** Text without soft hyphens and other invisible marks. */
const read = (node) =>
  node
    .text()
    .replace(/[\u00ad\u200b-\u200d]/g, "")
    .replace(/\s+/g, " ")
    .trim();
/** Lower-case words without accents, with one space between them. */
const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** The visible text. Parsing the whole pages takes seconds, so only small parts go to cheerio. */
const pageText = ({ body }) => {
  const text = body.replace(/<wbr\b[^>]*>/g, "");
  return read(cheerio.load(text.replace(/<(script|style|svg)\b[^]*?<\/\1>|<[^>]*>/g, " ")).root());
};
const isStopped = (text) => STOPPED.some((form) => form.test(plain(text)));
const title = ({ body }) =>
  read(cheerio.load(/<title>[^<]*<\/title>/.exec(body)?.[0] ?? "")("title"));

/** "Paaspop 2027 | 26, 27 & 28 maart" */
function readDates(home, editionYear) {
  const [, year, list, name] =
    /^Paaspop (\d{4}) \| (\d{1,2}(?:(?:, | & )\d{1,2})+) (\p{L}+)$/u.exec(title(home)) ?? [];
  check(Number(year) === editionYear, "The title shows no days or another edition");
  const days = list.split(/\D+/).map(Number);
  const month = MONTHS.indexOf(name);
  check(
    month >= 0 && days.every((day, index) => !index || day === days[index - 1] + 1),
    "The days in the title changed",
  );
  return days.map((day) => new Date(Date.UTC(editionYear, month, day)).toISOString().slice(0, 10));
}

function readCity(answers) {
  const place = /Paaspop vindt plaats op [^.]*? in (\p{Lu}[\p{L}-]+)[,.]/u.exec(answers);
  check(place, "The answer about the place changed");
  return place[1];
}

/** The name without one or more of these remarks. */
function cleanName(label) {
  const name = HARMLESS.reduce((rest, remark) => rest.replace(remark, ""), label);
  return name === label ? name : cleanName(name);
}
const isPlaceholder = (name) =>
  /^[^\p{L}\p{N}]+$/u.test(name) || PLACEHOLDERS.some((form) => form.test(plain(name)));
const hasUnknownRemark = (name) => / [–—-] | [([]/.test(name) && !TRIBUTE.test(name);

/** The lists under "All". The first acts stand above them a second time. */
function readActs({ body }, dates) {
  const weekdays = dates.map((date) => WEEKDAYS[new Date(date).getUTCDay()]);
  const [start, end] = ["wall", "areas"].map((name) =>
    body.indexOf(` data-line-up-finder-${name}=`),
  );
  const parts = body
    .slice(start, end)
    .split('class="artist-card_component"')
    .slice(1)
    .map((card) =>
      card.slice(card.indexOf('<div class="artist-card_days">'), card.indexOf("</h3>")),
    );
  const html = cheerio.load(parts.map((part) => `<article>${part}</article>`).join(""));
  const cards = html("article")
    .toArray()
    .map((card) => {
      const days = html(card)
        .find(".artist-card_day")
        .toArray()
        .map((day) => read(html(day)))
        .filter(Boolean);
      check(
        days.every((day) => weekdays.includes(day)),
        "An act plays on another day",
      );
      return {
        name: cleanName(read(html(card).find("h3.artist-card_name"))),
        dated: days.length > 0,
      };
    })
    .filter(({ name }) => !isPlaceholder(name));
  check(cards.length && cards.every(({ name }) => name), "The artist cards changed");
  return {
    lineup: [...new Set(cards.map(({ name }) => name))],
    undated: cards.some(({ dated }) => !dated),
    unclear: cards.some(({ name }) => hasUnknownRemark(name)),
  };
}

function parse({ editionYear, documents }) {
  const [home, answers, artists] = documents;
  check(
    title(artists) === `Line-up | Paaspop ${editionYear}`,
    "The line-up page shows another edition",
  );
  const dates = readDates(home, editionYear);
  const texts = documents.map(pageText);
  const { lineup, undated, unclear } = readActs(artists, dates);
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "paaspop",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      startDate: dates[0],
      endDate: dates.at(-1),
      city: readCity(texts[1]),
      // The page ends with "En er volgt nog veel meer...", so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city", "status"),
        ...evidence(answers, "startDate", "endDate", "city"),
        ...evidence(artists, "lineup"),
      ],
      warnings: [
        ...(texts.some(isStopped) ? [NOTICE] : []),
        ...(undated ? [NO_DAY] : []),
        ...(unclear ? [REMARK] : []),
      ],
    },
  };
}
