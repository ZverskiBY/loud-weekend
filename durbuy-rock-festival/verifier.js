// Reads the source text without a document tree. The weekday of each day has to fit the year of the programme, and the
// village comes from the postal address. In the news it starts from the capitals of a title or of a sentence and then
// looks for the bold tag.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "A name has an addition that the recipe does not know";
// The same news in small words without accents and signs.
const STOPPED = new RegExp(
  [
    "annul(?!aire)| report(?!ag)|postpos|suspendu|suspension|faillite|liquidation|demenag|deplac(?:e|on)",
    " (?:nouvelles?|nouveau|autres?|changement de|change(?:nt|ons)? de) (?:dates?|lieu) | sa reverence ",
    " (?:nouvel|chang\\S* d) (?:emplacement|endroit) | a une date ulterieure |remise? a plus tard",
    "decalee? (?:a|au|en|d) | ne se (?:fera|tiendra|deroulera) (?:pas|plus) ",
    " (?:ne|n) (?:\\S+ ){0,5}?(?:pas|plus) (?:\\S+ ){0,5}?(?:lieu|organis|tenir|mainten(?!ant)|reconduit)",
    " (?:pas|plus) (?:d|de) (?:edition|festival|durbuy|drf)",
    " annee (?:sabbatique|blanche) | (?:une|en) pause | l eponge ",
    "cancel|postpon|reschedul| called off | mov(?:es|ed|ing) to | new venue ",
    " (?:not|cannot|won t|can t) (?:\\S+ ){0,5}?(?:take place|taking place|happen|go ahead|going ahead|be held) ",
  ].join("|"),
  "u",
);
const MONTHS = "jan fév mar avr mai jui jui aoû sep oct nov déc".split(" ");
const DAYS = "dimanche lundi mardi mercredi jeudi vendredi samedi".split(" ");
const OPEN = new Set(
  (
    "tba tbb tbc tbd tremplin tremplins drf durbuy bomal sassin bientot confirmer annoncer announced gagnez vos votre " +
    "nos notre affiche rejoint rejoignent revient reviennent vainqueur vainqueurs gagnant gagnants"
  ).split(" "),
);
const FILLERS = new Set(
  (
    "a de des du d l la le les un une et en ou plus autre autres nouveau nouveaux nouvelle nouvelles nom noms " +
    "groupe groupes artiste artistes invite invites surprise secret mystere special speciale tete tetes " +
    "programme programmation line up lineup horaires complet sold out ticket tickets prevente preventes camping " +
    "info infos important attention concours merch news gratuit bar cashless parking " +
    "horaire derniere dernieres vendredi samedi dimanche mai festival rock bien venir suivre " +
    "bonne annee meilleurs voeux vœux joyeux joyeuses noel fetes merci recherche recrute benevoles complete " +
    "act acts band bands guest guests headliner more special to be come coming soon pause changement dj " +
    "after party afterparty aftermovie meet greet"
  ).split(" "),
);
// A name in capitals: "ORDEN OGAN", "WYATT E", "TEN56.", but not the "A" of "Au programme"
const WORD = "[\\p{Lu}\\d&/][\\p{Lu}\\d.'’!&/-]*(?![\\p{L}\\d])";
const CAPITALS = `${WORD}(?: ${WORD})*(?: \\([A-Z/]+\\))?`;
const plain = (source) =>
  cheerio
    .load(source.replace(/<(script|style)\b[^]*?<\/\1>|<!--[^]*?-->|<[^>]*>/g, " "), null, false)
    .text()
    .replace(/\u00ad/g, "")
    .replace(/\s+/g, " ")
    .trim();
/** A bold word does not split the text, every other tag does. */
const sentence = (html) => plain(html.replace(/<\/?(?:strong|b|em|i|span)\b[^>]*>/g, ""));
const content = ({ body }) => body.split('id="content"')[1]?.split('id="content-bottom"')[0] ?? "";
const words = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .match(/[\p{L}\d]+/gu) ?? [];

function isStopped(text, year) {
  const news = ` ${words(text).join(" ")} `;
  return STOPPED.test(news) || news.includes(` ${year + 1} `);
}

function isoDate(year, month, day) {
  const short = month.toLowerCase().slice(0, 3);
  // "juin" and "juillet" start with the same letters.
  const number = month.toLowerCase() === "juillet" ? 7 : MONTHS.indexOf(short) + 1;
  return `${year}-${String(number).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/** "Vendredi 28 MAI 2027" and "Vendredi 28 mai : 45€": the weekday has to fit the date. */
function readDays(text, year) {
  const days = [
    ...text.matchAll(/(\p{L}+di|dimanche) (\d\d?) (\p{L}+) (?:(\d{4})(?!\d)|:)/giu),
  ].map(([excerpt, weekday, day, month, shown = year]) => ({
    excerpt,
    weekday: weekday.toLowerCase(),
    date: isoDate(shown, month, day),
  }));
  const isRight = ({ date, weekday }) => DAYS[new Date(date).getUTCDay()] === weekday;
  return days.length > 1 && days.every(isRight) ? [days[0], days.at(-1)] : undefined;
}

function readName(label) {
  const [, name, remark] = /^(.*\S)\s*[([]([^()[\]]*)[)\]]$/.exec(label.trim()) ?? [];
  if (name && /^(?:(?!TB)[A-Z]{2,3}(?:[ ,/&-]+(?=[A-Z])|$))+$/.test(remark)) return readName(name);
  if (name && /^(?:live|live set|dj[ -]?set|acoustique?|acoustic|solo)$/i.test(remark))
    return readName(name);
  return label.trim();
}
/** A bracket, a plus, a separator, "ET" or the reason of a special show can hide a second name. */
function isUnclear(name) {
  const text = name.toLowerCase();
  const hasMore = /[([+|:]|(?:^|\s)[-–—]|performing|annivers|\d ans\b/.test(text);
  return (hasMore || name.includes(" ET ")) && !/tribute|cover/.test(text);
}

function isAct(name) {
  const text = words(name.replace(/\b(\w)\.(?=\w\b)/g, "$1"));
  const own = text.filter((word) => /\p{L}/u.test(word) && !FILLERS.has(word));
  return !text.some((word) => OPEN.has(word)) && (own.length > 0 || /^\d{3,}$/.test(name));
}

/** An article that also tells of the Tremplin, or of another year in its title, can name other acts. */
const isAboutOthers = ({ title, text }, year) =>
  words(text).some((word) => word.startsWith("tremplin")) ||
  [...title.matchAll(/(?<!\d)20\d\d(?!\d)/g)].some(([shown]) => Number(shown) !== year);

/** The names of one article: capitals of the title and of a list behind a colon, if they are bold in the text. */
function readArticle({ title, text, html }) {
  const intro = /(?:noms?|groupes?|line-?up|affiche|programmation)(?!\p{L})[^.!?:]*: ?/iu.exec(
    text,
  );
  const rest = intro ? text.slice(intro.index + intro[0].length) : "";
  const [listed = ""] =
    new RegExp(`^${CAPITALS}(?:(?: ?, | et )${CAPITALS})*`, "u").exec(rest) ?? [];
  const run = new RegExp(`(?<![\\p{L}\\d])${CAPITALS}`, "gu");
  // The full stop or the exclamation mark behind a name can end the sentence.
  const found = [...(title.match(run) ?? []), ...(listed.match(run) ?? [])].map(
    (words) => ` ${words} ${words.replace(/[.!]+$/, "")} `,
  );
  const bold = [...html.matchAll(/<(strong|b)\b[^>]*>([^]*?)<\/\1>/g)].flatMap(([, , part]) => {
    const names = plain(part.replace(/<br\b[^>]*>/g, ", "))
      .replace(/ [!?:]+$/, "")
      .split(/ ?,(?: |$)| et /);
    // Not a whole sentence in bold letters
    return names.some((name) => /\p{Ll}/u.test(name)) || !/\p{Lu}{2}/u.test(names.join())
      ? []
      : names;
  });
  return bold.filter((name) => name && found.some((words) => words.includes(` ${name} `)));
}

/** "21h55 – 23h25 TBA", up to the next time or the remark about the end */
function readSlots(text) {
  const slots = text.matchAll(
    /\d\d?h\d\d ?[–-] ?\d\d?h\d\d\b(.*?)(?=\d\d?h\d\d|Fin du concert|(?:\p{L}+di|Dimanche) \d|$)/gu,
  );
  return [...slots].map(([, name]) => name);
}

function parse({ documents }) {
  const [entry, schedule, posts] = documents;
  const [infos, programme] = [entry, schedule].map((page) => sentence(content(page)));
  const year = Number(/(?:\p{L}+di|Dimanche) \d\d? \p{L}+ (\d{4})/u.exec(programme)?.[1]);
  const [days, prices] = [programme, infos].map((text) => year && readDays(text, year));
  const address = /(?<!\p{L})B-\d{4} ([\p{L}-]+)/u.exec(infos);
  if (!days || !prices || !address) return { status: "withheld" };
  if (days.some(({ date }, index) => date !== prices[index].date)) return { status: "withheld" };
  const [startDate, endDate] = days.map(({ date }) => date);
  const news = JSON.parse(posts.body)
    .map(({ date, title, content: { rendered } }) => ({
      time: Date.parse(date),
      title: plain(title.rendered),
      text: sentence(rendered),
      html: rendered,
    }))
    .filter(
      ({ time, title }) =>
        time >= Date.UTC(year - 1, 7) && !words(title).join(" ").includes("tremplin"),
    )
    .sort((left, right) => left.time - right.time);
  const slots = readSlots(programme).map(readName).filter(isAct);
  const names = new Map();
  const own = news.filter((article) => !isAboutOthers(article, year));
  for (const name of [...own.flatMap(readArticle).map(readName).filter(isAct), ...slots]) {
    const key = words(name).join("");
    if (!names.has(key)) names.set(key, name);
  }
  const lineup = [...names.values()];
  if (!lineup.length) return { status: "withheld" };
  // A notice can stand anywhere on a page, also in a bar above the menu.
  const pages = [entry, schedule].map(({ body }) => sentence(body));
  const stopped = [...pages, ...news.map(({ title, text }) => `${title} ${text}`)].some((text) =>
    isStopped(text, year),
  );
  const claim = ({ stepId: role }, field, value, quote) => ({ field, value, role, excerpt: quote });
  // An excerpt has at most 2,000 characters.
  const bill = lineup.join(", ").slice(0, 2000);
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      claim(entry, "startDate", startDate, prices[0].excerpt),
      claim(entry, "endDate", endDate, prices[1].excerpt),
      claim(entry, "city", address[1], address[0]),
      claim(schedule, "startDate", startDate, days[0].excerpt),
      claim(schedule, "endDate", endDate, days[1].excerpt),
      claim(schedule, "status", "partial", days[0].excerpt),
      ...(slots.length ? [claim(schedule, "lineup", lineup, bill)] : []),
      claim(posts, "lineup", lineup, bill),
    ],
    warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
  };
}
