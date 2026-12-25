// The countdown of the home page has the days and the town. The programme page has one card for each act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const NO_DAY = "An act has no day";
const REMARK = "An act has an unknown remark";
// These patterns read plain words, see "plain".
const STOPPED = [
  /\bannul|\breport(?!ag)|\b(?:re|de)programm|\bajourn|\brepouss|\bdeplace(?!ment)|\bdecal[aeo]/,
  /\bsuspend|\brenonc|\bsupprime|\binterdi|\beponge\b/,
  /\b(?:pas|plus) (?:avoir |finalement )?lieu\b|\bne (?:peut|pourra) .{0,30}\b(?:lieu|tenir)\b/,
  /\btiendra pas\b|\bpas (?:d edition|de festival|de cabaret|maintenu)|\bmaintenir\b/,
  /\b(?:nouvelles?|autres?|change de|changement de) dates?\b|\bdates? ulterieure|\bnew dates?\b/,
  /cancel|postpon|reschedul|called off|\bnot (?:be )?(?:take|taking|go|going) (?:place|ahead)/,
];
const MONTHS =
  "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(" ");
const WEEKDAYS = ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];
const PLACEHOLDERS = [
  /^t ?b ?[acd]\b|\bto (?:be (?:announced|confirmed|revealed)|come)\b|\bcoming soon\b/,
  /\ba (?:venir|annoncer|confirmer|definir|determiner|decouvrir|devoiler|suivre)\b|\bbientot\b|\bprochainement\b/,
  /^(?:et|and) (?:[a-z]+ )*(?:autres|plus|more)(?: encore| artistes| noms| groupes| names)?$/,
  /^(?:d )?autres (?:artistes|noms|groupes)$|^many more$|^more (?:names|acts|artists)$/,
  /^(?:artiste|groupe|invite|guest|dj|concert)e?s? (?:surprise|mystere|secret)s?(?: \d+)?$/,
  /^(?:very )?(?:special|surprise|secret|mystery) (?:guest|act|artist|dj|set)s?(?: \d+)?$|^surprises?$/,
  /^(?:guests?|tete d affiche|en attente)$/,
];
// Only these remarks are cut. Any other one stays, because the name alone could be the original artist of a
// tribute. A remark that is not about a tribute also raises a warning.
const HARMLESS = [/ \([A-Z]{2,3}(?:\/[A-Z]{2,3})*\)$/, / \((?:live|dj[ -]?set)\)$/i];
const TRIBUTE = /\btribute|\bhommage\b|\bcover(?:s|band)?\b/i;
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

/**
 * Old blocks stay in the source as comments. Parsing a whole page takes seconds, so only the small parts
 * that count go to cheerio.
 */
const markup = ({ body }) =>
  body
    .replace(/<(script|style|svg)\b[^]*?<\/\1>|<img\b[^>]*>|<!--[^]*?-->/g, " ")
    .replace(/<wbr\b[^>]*>/g, "");
const isStopped = (page) => {
  const text = plain(read(cheerio.load(page.replace(/<[^>]*>/g, " ")).root()));
  return STOPPED.some((form) => form.test(text));
};
const only = (page, part) => {
  const found = page.match(part) ?? [];
  return found.length === 1 ? read(cheerio.load(found[0]).root()) : "";
};
const TITLE = /<title>[^<]*<\/title>/g;

/** "Les 19.20.21.22 Août 2027". The titles of both pages repeat it: "du 19 au 22 août 2027". */
function readDates([home, programme], editionYear) {
  const countdown = only(home, /<h4 class="titre-ap">[^<]*<\/h4>/g);
  const [, list, name, year] =
    /^Les (\d{1,2}(?:\.\d{1,2})+) (\p{L}+) (\d{4})$/u.exec(countdown) ?? [];
  check(Number(year) === editionYear, "The countdown shows no days or another edition");
  const days = list.split(".").map(Number);
  const month = MONTHS.indexOf(name.toLowerCase());
  check(
    month >= 0 && days.every((day, index) => !index || day === days[index - 1] + 1),
    "The days of the countdown changed",
  );
  const title = `Festival Cabaret Vert : du ${days[0]} au ${days.at(-1)} ${MONTHS[month]} ${year}`;
  check(
    only(home, TITLE) === title && only(programme, TITLE) === `Programmation — ${title}`,
    "The titles of the pages show other days",
  );
  return days.map((day) => new Date(Date.UTC(editionYear, month, day)));
}

/** "À Charleville-Mézières - Ardenne" */
function readCity(home) {
  const place = /^À (\p{Lu}[\p{L}-]+) - \p{L}+$/u.exec(
    only(home, /<h4 class="autretitre-ap">[^<]*<\/h4>/g),
  );
  check(place, "The place in the countdown changed");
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

/** "Sam. 21 août — RAP LATINO": the day has to belong to the festival, the genre is left out. */
function readActs(programme, dates) {
  const festivalDays = dates.map(
    (date) => `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`,
  );
  const links = programme.match(/<a [^>]*class="bloc-art [^>]*>[^]*?<\/a>/g) ?? [];
  const html = cheerio.load(links.join(""));
  const cards = html("a")
    .toArray()
    .map((card) => {
      const part = (id) => read(html(card).find(`#${id}`));
      const days = part("contsuiteart").match(/\p{L}+\. \d{1,2} \p{L}+/gu) ?? [];
      check(
        days.every((day) => festivalDays.includes(day)),
        "An act plays on another day",
      );
      return { name: cleanName(part("title-art")), dated: days.length > 0 };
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
  const [home, programme] = documents;
  const pages = documents.map(markup);
  const dates = readDates(pages, editionYear);
  const { lineup, undated, unclear } = readActs(pages[1], dates);
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "cabaret-vert",
      sourceUrl: home.url,
      fetchedAt: home.observedAt,
      observedEditionYears: [editionYear],
      startDate: dates[0].toISOString().slice(0, 10),
      endDate: dates.at(-1).toISOString().slice(0, 10),
      city: readCity(pages[0]),
      // The site announces "la suite de la prog", so the bill stays open.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(home, "startDate", "endDate", "city", "status"),
        ...evidence(programme, "startDate", "endDate", "lineup"),
      ],
      warnings: [
        ...(pages.some(isStopped) ? [NOTICE] : []),
        ...(undated ? [NO_DAY] : []),
        ...(unclear ? [REMARK] : []),
      ],
    },
  };
}
