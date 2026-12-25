// Reads the source text: the dates and the place in the menu of the home page and in the answers, the
// edition in the description of the line-up page and the acts in the descriptions of their pictures.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const NO_DAY = "An act has no day";
const REMARK = "An act has an unknown remark";
// Parts of words that tell of a cancellation, a postponement or a move.
const STOPS = `
  annul cancel gelast aflast afblaz afgeblaz schrap opgeschort vervalt vervallen failli stopgezet uitstel
  uitgesteld verplaats verhuis verdaag verschuiving schoven schuiven schuift verzet overslaan overgeslagen
  postpon reschedul
`.match(/\S+/g);
// A word, a number of words after it, and the start of another word that must not stand among them.
const PAIRS = [
  ["niet", 4, "door", "plaats"],
  ["geen", 1, "doorgang", "editie", "festival", "paaspop"],
  ["van", 2, "baan"],
  ["blazen", 10, "af"],
  ["blaast", 10, "af"],
  ["stellen", 10, "uit"],
  ["stelt", 10, "uit"],
  ["slaan", 10, "over"],
  ["slaat", 10, "over"],
  ["nieuwe", 1, "datum", "data"],
  ["andere", 1, "datum", "data"],
  ["latere", 1, "datum", "data"],
  ["new", 1, "date"],
  ["called", 1, "off"],
  ["not", 3, "place", "ahead"],
];
const MONTHS = "jan feb maa apr mei jun jul aug sep okt nov dec".split(" ");
// A name of these words alone is a placeholder. A single word has to be in the first list.
const EMPTY = `
  tba tbc tbd nnb ntb surprise verrassing headliner verrassingsact verrassingsgast verrassingsoptreden
  binnenkort bekendgemaakt
`.match(/\S+/g);
const FILLER = EMPTY.concat(`
  to be announced confirmed revealed come coming soon and plus many much lots more names very special
  secret mystery guest guests act acts artist artists band dj set en er nog niet veel vele anderen meer
  namen artiest artiesten volgt volgen snel wordt worden bekend te maken gemaakt onbekend geheim geheime
  gast gasten optreden vervolgd nieuwe nader bepalen bevestigen
`.match(/\S+/g));
// Only these remarks and countries are cut. Any other one stays, because the name alone could be the original
// artist of a tribute.
const HARMLESS = ["live", "dj set", "dj-set", "djset"];
const markup = ({ body }) => body.replace(/<(script|style|svg)\b[^]*?<\/\1>/g, " ");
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

function readInterval(statement) {
  if (!statement) return;
  const [excerpt, first, last, name, year] = statement;
  const month = String(MONTHS.indexOf(name.slice(0, 3)) + 1).padStart(2, "0");
  const date = (day) => `${year}-${month}-${day.padStart(2, "0")}`;
  return { excerpt, year: Number(year), startDate: date(first), endDate: date(last) };
}

/** The same name as in the heading, from the picture. */
function shortName(label) {
  let name = label.replace(/\s+/g, " ").trim();
  const [act, about = "", ...rest] = name.split(/ [–—] /);
  // The show for the anniversary of the festival has this description.
  if (!rest.length && /^een ([a-z]+ )?ode aan (\d+ jaar )?paaspop$/i.test(about)) name = act;
  if (name.toLowerCase().endsWith(" live met band")) name = name.slice(0, -" live met band".length);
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
  !wordsOf(name).some((word) => /^(?:tribute.*|cover(?:s|band)?)$/.test(word));

function readActs(page) {
  const wall = markup(page).split(/<div [^>]*data-line-up-finder-(?:wall|areas)=/)[1] ?? "";
  const cards = wall.split('class="artist-card_component"').slice(1);
  const labels = cards.map(
    (card) => /<img [^>]*\balt="([^"]*)"[^>]*class="artist-card_photo[ "]/.exec(card)?.[1] ?? "",
  );
  const names = decode(labels.join("\n")).split("\n");
  const acts = cards
    .map((card, index) => ({
      name: shortName(names[index]),
      dated: /data-filter-name-collect="[a-z]+"/.test(card),
    }))
    .filter(({ name }) => !isPlaceholder(name));
  return {
    lineup: [...new Set(acts.map(({ name }) => name))],
    undated: acts.some(({ dated }) => !dated),
    unclear: acts.some(({ name }) => hasUnknownRemark(name)),
  };
}

function parse({ documents }) {
  const [home, questions, artists] = documents;
  const [homeText, questionsText, artistsText] = documents.map(plain);
  const menu = readInterval(
    /Kies je ticket voor (\d{1,2}),(?: \d{1,2},)* \d{1,2} en (\d{1,2}) (\p{L}+) (\d{4})/u.exec(
      homeText,
    ),
  );
  const answer = readInterval(
    /Datum (\d{1,2}) t\/m (\d{1,2}) (\p{L}+) (\d{4})/u.exec(questionsText),
  );
  const menuPlace = /muziek, shows en verrassingen in (\p{Lu}[\p{L}-]+)\./u.exec(homeText);
  const address = /navigatiesysteem: [^.]*? \d{4} [A-Z]{2} (\p{Lu}[\p{L}-]+)\./u.exec(
    questionsText,
  );
  const description = /<meta content="([^"]*)" name="description"/.exec(artists.body)?.[1];
  const edition = /\bPaaspop (\d{4})\b/.exec(description);
  if (
    !menu ||
    menu.startDate !== answer?.startDate ||
    menu.endDate !== answer.endDate ||
    Number(edition?.[1]) !== menu.year ||
    !menuPlace ||
    menuPlace[1] !== address?.[1]
  )
    return { status: "withheld" };
  const { lineup, undated, unclear } = readActs(artists);
  const stopped = [homeText, questionsText, artistsText].some(isStopped);
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: menu.year,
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
      claim(home, "startDate", menu.startDate, menu.excerpt),
      claim(home, "endDate", menu.endDate, menu.excerpt),
      claim(home, "city", menuPlace[1], menuPlace[0]),
      claim(home, "status", "partial", menu.excerpt),
      claim(questions, "startDate", answer.startDate, answer.excerpt),
      claim(questions, "endDate", answer.endDate, answer.excerpt),
      claim(questions, "city", address[1], address[0]),
      // An excerpt has at most 2,000 characters.
      claim(artists, "lineup", lineup, lineup.join(", ").slice(0, 2000)),
    ],
  };
}
