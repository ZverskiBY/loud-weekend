// Reads the source text: the running banner and the description of the home page, the day filter of the
// programme page and the title of each link to an act.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const NO_DAY = "An act has no day";
const REMARK = "An act has an unknown remark";
// Parts of words that tell of a cancellation, a postponement or a move.
const STOPS = `
  annul reporte reporto reprogramm deprogramm ajourn repouss deplacee decale suspend renonc supprime
  interdi eponge maintenir cancel postpon reschedul
`.match(/\S+/g);
// A word, a number of words after it, and the start of another word that must not stand among them.
const PAIRS = [
  ["report", 3, "de", "du", "a", "en", "au"],
  ["est", 1, "deplace"],
  ["pas", 2, "lieu", "edition", "festival", "cabaret", "maintenu"],
  ["plus", 2, "lieu"],
  ["tiendra", 1, "pas"],
  ["peut", 4, "lieu", "tenir"],
  ["pourra", 4, "lieu", "tenir"],
  ["change", 2, "date"],
  ["changement", 2, "date"],
  ["nouvelle", 1, "date"],
  ["nouvelles", 1, "date"],
  ["autre", 1, "date"],
  ["autres", 1, "date"],
  ["date", 1, "ulterieure"],
  ["dates", 1, "ulterieure"],
  ["new", 1, "date"],
  ["called", 1, "off"],
  ["not", 3, "place", "ahead"],
];
const MONTHS = "jan fév mar avr mai jui jul aoû sep oct nov déc".split(" ");
const WEEKDAYS = "dim lun mar mer jeu ven sam".split(" ");
// A name of these words alone is a placeholder. A single word has to be in the first list.
const EMPTY = `
  tba tbc tbd surprise surprises guest guests bientot prochainement
`.match(/\S+/g);
const FILLER = EMPTY.concat(`
  a venir annoncer confirmer definir determiner decouvrir devoiler tete affiche en attente suivre la suite
  et bien beaucoup plein tant d de autres plus encore nom noms artiste artistes groupe groupes concert
  invite invitee invites mystere to be announced confirmed revealed come coming soon and many much more
  names very special secret mystery act acts artist artists dj set
`.match(/\S+/g));
// Only these remarks and countries are cut. Any other one stays, because the name alone could be the original
// artist of a tribute.
const HARMLESS = ["live", "dj set", "dj-set", "djset"];
// Old cards stay in the source as comments.
const markup = ({ body }) =>
  body.replace(/<(script|style|svg)\b[^]*?<\/\1>/g, " ").replace(/<!--[^]*?-->/g, " ");
/** Text without entities, soft hyphens and other invisible marks. */
const decode = (text) =>
  cheerio
    .load(text)
    .text()
    .replace(/[\u00ad\u200b-\u200d]/g, "");
/** The page without its tags. */
const plain = (page) =>
  decode(
    markup(page)
      .replace(/<wbr\b[^>]*>/g, "")
      .replace(/<[^>]*>/g, " "),
  ).replace(/\s+/g, " ");
/** All words in lower case without accents, full stops and numbers. */
const wordsOf = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f.]/g, "")
    .match(/[a-z]+/g) ?? [];

function isStopped(text) {
  const words = wordsOf(text);
  const follows = (index, [first, reach, ...starts]) =>
    words[index] === first &&
    words
      .slice(index + 1, index + 1 + reach)
      .some((word) => starts.some((start) => word.startsWith(start)));
  return words.some(
    (word, index) =>
      STOPS.some((part) => word.includes(part)) || PAIRS.some((pair) => follows(index, pair)),
  );
}

function isPlaceholder(name) {
  const words = wordsOf(name);
  if (!words.length) return /^[^\p{L}\p{N}]+$/u.test(name);
  const known = words.length > 1 ? FILLER : EMPTY;
  return words.every((word) => known.includes(word));
}

/** The same name as on the card. */
function shortName(label) {
  const name = label.replace(/\s+/g, " ").trim();
  const start = name.endsWith(")") ? name.lastIndexOf(" (") : -1;
  if (start < 1) return name;
  const remark = name.slice(start + 2, -1);
  const country = remark.split("/").every((code) => /^[A-Z]{2,3}$/.test(code));
  return country || HARMLESS.includes(remark.toLowerCase())
    ? shortName(name.slice(0, start))
    : name;
}

/** A remark stayed in the name, and it is not about a tribute. */
const hasUnknownRemark = (name) =>
  [" – ", " — ", " - ", " (", " ["].some((sign) => name.includes(sign)) &&
  !wordsOf(name).some((word) => /^(?:tribute.*|hommage|cover(?:s|band)?)$/.test(word));

function isoDate(year, day, name) {
  const month = MONTHS.indexOf(name.toLowerCase().replace("juil", "jul").slice(0, 3)) + 1;
  return [year, String(month).padStart(2, "0"), day.padStart(2, "0")].join("-");
}

/** "Le festival revient du 19 au 22 août 2027" */
function readBanner(text) {
  const banner = /Le festival revient du (\d{1,2}) au (\d{1,2}) (\p{L}+) (\d{4})/u.exec(text);
  if (!banner) return;
  const [excerpt, first, last, month, year] = banner;
  return {
    excerpt,
    year: Number(year),
    startDate: isoDate(year, first, month),
    endDate: isoDate(year, last, month),
  };
}

/** The filter "Jeu. 19 août Ven. 20 août …" has no year. Its weekdays have to fit the year of the banner. */
function readFilter(text, year) {
  const [, list = ""] = /Tous les jours ((?:\p{L}+\. \d{1,2} \p{L}+ )+)/u.exec(text) ?? [];
  const days = [...list.matchAll(/(\p{L}+)\. (\d{1,2}) (\p{L}+)/gu)].map(
    ([, weekday, day, month]) => ({
      weekday: weekday.toLowerCase(),
      date: isoDate(year, day, month),
    }),
  );
  const fits = ({ weekday, date }) => WEEKDAYS[new Date(date).getUTCDay()] === weekday;
  if (!days.length || !days.every(fits)) return;
  return { excerpt: list.trim(), startDate: days[0].date, endDate: days.at(-1).date };
}

function readActs(page) {
  const links = [
    ...markup(page).matchAll(
      /<a href="[^"]*\/artiste\/[^"]*" title="([^"]*)" class="bloc-art [^>]*>([^]*?)<\/a>/g,
    ),
  ];
  const titles = links.map(([, title]) => title).join("\n");
  const names = decode(titles).split("\n");
  const acts = links
    .map(([, , card], index) => ({
      name: shortName(names[index]),
      dated: /<span>\s*\p{L}+\. \d{1,2} /u.test(card),
    }))
    .filter(({ name }) => !isPlaceholder(name));
  return {
    lineup: [...new Set(acts.map(({ name }) => name))],
    undated: acts.some(({ dated }) => !dated),
    unclear: acts.some(({ name }) => hasUnknownRemark(name)),
  };
}

function parse({ documents }) {
  const [home, programme] = documents;
  const [homeText, programmeText] = documents.map(plain);
  const banner = readBanner(homeText);
  const filter = banner && readFilter(programmeText, banner.year);
  const description = /<meta name="description" content="([^"]*)"/.exec(home.body)?.[1];
  const place = /\bCabaret Vert (\d{4}) dans [^.]*? à (\p{Lu}[\p{L}-]+)\./u.exec(description);
  if (
    !filter ||
    filter.startDate !== banner.startDate ||
    filter.endDate !== banner.endDate ||
    Number(place?.[1]) !== banner.year
  )
    return { status: "withheld" };
  const { lineup, undated, unclear } = readActs(programme);
  const stopped = isStopped(homeText) || isStopped(programmeText);
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: banner.year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [
      ...(stopped ? [NOTICE] : []),
      ...(undated ? [NO_DAY] : []),
      ...(unclear ? [REMARK] : []),
    ],
    claims: [
      claim(home, "startDate", banner.startDate, banner.excerpt),
      claim(home, "endDate", banner.endDate, banner.excerpt),
      claim(home, "city", place[2], place[0]),
      claim(home, "status", "partial", banner.excerpt),
      claim(programme, "startDate", filter.startDate, filter.excerpt),
      claim(programme, "endDate", filter.endDate, filter.excerpt),
      // An excerpt has at most 2,000 characters.
      claim(programme, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
    ],
  };
}
