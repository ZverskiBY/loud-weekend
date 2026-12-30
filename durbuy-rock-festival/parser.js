// /infos/ states the village and the price of each day, /programmation/ the same days with the year. The acts come
// from the official news, where a name stands in bold capitals, and from the slots of the programme with a name.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "A name has an addition that the recipe does not know";
// French and English news about a cancellation, a postponement or a move. " … " is up to five other words.
const STOPPED = new RegExp(
  [
    "annul(?!aire)|(?<!\\p{L})report(?!ag)|postpos|suspendu|suspension|faillite|liquidation|déménag|déplac(?:e|é|on)",
    "(?:nouvelles?|nouveau|autres?|changement de|change(?:nt|ons)? de) (?:dates?|lieu)(?!\\p{L})|sa révérence",
    "(?:nouvel |chang\\p{L}* d['’])(?:emplacement|endroit)|à une date ultérieure|remise? à plus tard",
    "décalée? (?:à|au|en|d['’])|(?<!\\p{L})ne se (?:fera|tiendra|déroulera) (?:pas|plus)",
    "(?<!\\p{L})n(?:e |['’]) … (?:pas|plus) … (?:lieu|organis|tenir|mainten(?!ant)|reconduit)",
    "(?<!\\p{L})(?:pas|plus) (?:d['’]|de )(?:édition|festival|durbuy|drf)",
    "année (?:sabbatique|blanche)|(?<!\\p{L})(?:une|en) pause(?!\\p{L})|l['’]éponge",
    "cancel|postpon|reschedul|called off|mov(?:es|ed|ing) to|new venue",
    "(?:not|(?:wo|ca)n['’]t) … (?:tak(?:e|ing) place|happen|go(?:ing)? ahead|be held)",
  ]
    .join("|")
    .replaceAll(" … ", " ?(?:\\S+ ){0,5}?"),
  "iu",
);
const MONTHS =
  "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(" ");
// Bold words and slots that are no act have only words of this list, or one of the words of OPEN.
const OPEN = new RegExp(
  "(?<!\\p{L})(?:tb[acd]|tremplins?|drf|durbuy|bomal|sassin|bientôt|confirmer|annoncer|announced|gagnez|vos|" +
    "votre|nos|notre|affiche|rejoint|rejoignent|revient|reviennent|vainqueurs?|gagnants?)(?!\\p{L})",
  "u",
);
const FILLERS = new Set(
  (
    "a à de des du d l la le les un une et en ou plus autre autres nouveau nouveaux nouvelle nouvelles nom noms " +
    "groupe groupes artiste artistes invité invités surprise secret mystère spécial spéciale tête têtes " +
    "programme programmation line up lineup horaires complet sold out ticket tickets prévente préventes camping " +
    "info infos important attention concours merch news gratuit bar cashless parking " +
    "horaire dernière dernières vendredi samedi dimanche mai festival rock bien venir suivre " +
    "bonne année meilleurs voeux vœux joyeux joyeuses noël fêtes merci recherche recrute bénévoles complète " +
    "act acts band bands guest guests headliner more special to be come coming soon pause changement dj " +
    "after party afterparty aftermovie meet greet"
  ).split(" "),
);
const read = (node) => node.text().replace(/\s+/g, " ").trim();

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Two paragraphs stay two sentences in the text of the tree. */
const tree = (source) =>
  cheerio.load(
    source
      .replace(/<(script|style)\b[^]*?<\/\1>|<!--[^]*?-->/g, " ")
      .replace(/<(?=\/?(?:p|div|h\d|li|td|br)\b)/g, " <"),
    null,
    false,
  );
/** A notice can stand anywhere on a page, also in a bar above the menu. */
const readPage = ({ body }) =>
  read(
    cheerio
      .load(
        body.replace(
          /<(script|style)\b[^]*?<\/\1>|<!--[^]*?-->|<(?!\/?(?:strong|b|em|i|span)\b)[^>]*>/g,
          " ",
        ),
      )
      .root(),
  );
/** Only the content of a page gets a document tree. */
function load({ body }) {
  const from = body.indexOf('id="content"');
  check(from >= 0, "A page has no content");
  return tree(`<div ${body.slice(from, body.indexOf('id="content-bottom"', from))}`);
}

/** The next year on a page of this edition is a hint of a postponement. */
const isStopped = (text, year) =>
  STOPPED.test(text.replace(/\u00ad/g, "")) || text.split(/\D+/).includes(String(year + 1));

/** "Vendredi 28 MAI 2027" above a day of the programme, "Vendredi 28 mai : 45€" in the prices of /infos/ */
function readDays(html, selector, year) {
  const days = html(selector)
    .toArray()
    .flatMap((node) => {
      const line = /^(?:\p{L}+di|Dimanche) (\d\d?) (\p{L}+)(?: (\d{4})$| ?:)/u.exec(
        read(html(node)),
      );
      if (!line) return [];
      const [, day, name, shown = year] = line;
      const month = MONTHS.indexOf(name.toLowerCase()) + 1;
      check(month && Number(shown) === year, "A page shows another edition");
      return [year, String(month).padStart(2, "0"), day.padStart(2, "0")].join("-");
    });
  check(days.length > 1, "The days changed");
  return { startDate: days[0], endDate: days.at(-1) };
}

/** Cut a country or the kind of a set in brackets. Every other remark stays a part of the name. */
function cleanName(name) {
  const [, act, remark = ""] = /^(.+?) ?[([]([^()[\]]*)[)\]]$/.exec(name) ?? [];
  // "(TBC)" is no country.
  const isCountry = remark.split(/[ ,/&-]+/).every((code) => /^(?!TB)[A-Z]{2,3}$/.test(code));
  const isSet = /^(?:live(?: set)?|dj[ -]?set|acoustique?|acoustic|solo)$/i.test(remark);
  return act && (isCountry || isSet) ? cleanName(act) : name;
}
/** "Queen (tribute)" is a name of its own. "Queen – 50 ans" and "Queen ET Kiss" are none: a person has to look. */
const isUnclear = (name) =>
  (/[([+|:]|(?:^| )[-–—]| ET /.test(name) || /performing|annivers|\d ans(?!\p{L})/iu.test(name)) &&
  !/tribute|cover/i.test(name);

function isAct(name) {
  const label = name.toLowerCase().replace(/(?<!\p{L})(\p{L})\.(?=\p{L}(?!\p{L}))/gu, "$1");
  const words = label.match(/\p{L}+/gu) ?? [];
  // "1349" is a band.
  return !OPEN.test(label) && (words.some((word) => !FILLERS.has(word)) || /^\d{3,}$/.test(label));
}

/** The news about the festival, the oldest first. The Tremplin is a competition on other evenings. */
function readNews({ body }, year) {
  return JSON.parse(body)
    .map(({ date, title, content }) => ({
      date,
      title: read(tree(title.rendered).root()),
      html: tree(content.rendered),
    }))
    .filter(({ date, title }) => date > `${year - 1}-08` && !/tremplin/i.test(title))
    .sort((left, right) => (left.date < right.date ? -1 : 1));
}

/** "le line-up : ALPHA, BETA et " before a name: only capitals stand between the colon and the name. */
function isList(before) {
  const colon = before.lastIndexOf(":");
  return (
    /(?:noms?|groupes?|line-?up|affiche|programmation)(?!\p{L})[^.!?]*$/iu.test(
      before.slice(0, Math.max(0, colon)),
    ) && !/\p{Ll}|[!?]|\. /u.test(before.slice(colon + 1).replaceAll(" et ", ""))
  );
}

/** Bold capitals name an act if the title has them too, or if they stand in a list such as "nouveaux noms : …". */
function readAnnounced({ title, html }, year) {
  html("strong br, b br").replaceWith(", ");
  const text = read(html.root());
  // The bands of the Tremplin and of another edition are no acts of this one.
  const years = title.match(/\b20\d\d\b/g) ?? [];
  if (/tremplin/i.test(text) || years.some((shown) => Number(shown) !== year)) return [];
  // "DELAIN !", "DELAIN, …", but also "TEN56."
  const words = ` ${title} ${title.replace(/[.,:;!?]+(?= |$)/g, "")} `;
  return html("strong, b")
    .toArray()
    .flatMap((node) => {
      const label = read(html(node)).replace(/ [!?:]+$/, "");
      const names = label.split(/ ?,(?: |$)| et /);
      if (!/\p{Lu}{2}/u.test(label) || /\p{Ll}/u.test(names.join())) return [];
      const listed = isList(text.split(label)[0]);
      return names.filter((name) => name && (listed || words.includes(` ${name} `)));
    });
}

/** "21h55 – 23h25 TBA" becomes "21h55 – 23h25 NAME (FR)" */
function readSlots(programme) {
  const slots = programme(".entry-content td")
    .toArray()
    .map((cell) => /^\d\d?h\d\d ?[–-] ?\d\d?h\d\d\b(.*)$/u.exec(read(programme(cell))))
    .filter(Boolean);
  check(slots.length, "The programme has no slots");
  return slots.map(([, name]) => name.trim());
}

/** The news and the programme can write one name in two ways. The first one stays. */
function unique(names) {
  const keys = names.map((name) =>
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^\p{L}\d]/gu, ""),
  );
  return names.filter((_, index) => keys.indexOf(keys[index]) === index);
}

function parse({ editionYear, documents }) {
  const [entry, schedule, posts] = documents;
  const [infos, programme] = [entry, schedule].map(load);
  // Only the programme has the year.
  const dates = readDays(programme, ".entry-content h2", editionYear);
  const prices = readDays(infos, ".entry-content p", editionYear);
  check(JSON.stringify(dates) === JSON.stringify(prices), "The two pages have other days");
  const village =
    /^Le Durbuy Rock Festival se déroule dans le (?:\p{L}+ )?village de ([\p{L}-]+),/iu.exec(
      read(infos(".entry-content p").first()),
    );
  check(village, "The text about the place changed");
  const news = readNews(posts, editionYear);
  const slots = readSlots(programme).map(cleanName).filter(isAct);
  const lineup = unique([
    ...news
      .flatMap((article) => readAnnounced(article, editionYear))
      .map(cleanName)
      .filter(isAct),
    ...slots,
  ]);
  check(lineup.length, "The news name no acts");
  const texts = [
    ...[entry, schedule].map(readPage),
    ...news.map(({ title, html }) => `${title}. ${read(html.root())}`),
  ];
  const evidence = (page, ...fields) =>
    fields.map((field) => ({ field, sourceUrl: page.url, observedAt: page.observedAt }));
  return {
    candidate: {
      schemaVersion: 1,
      festivalSlug: "durbuy-rock-festival",
      sourceUrl: entry.url,
      fetchedAt: entry.observedAt,
      observedEditionYears: [editionYear],
      ...dates,
      city: village[1],
      // Most slots of the programme are open, so the bill is not complete.
      status: "partial",
      lineup,
      artistListMode: "additive",
      lineupScope: "announcement",
      evidence: [
        ...evidence(entry, "startDate", "endDate", "city"),
        ...evidence(
          schedule,
          "startDate",
          "endDate",
          "status",
          ...(slots.length ? ["lineup"] : []),
        ),
        ...evidence(posts, "lineup"),
      ],
      warnings: [
        ...(texts.some((text) => isStopped(text, editionYear)) ? [NOTICE] : []),
        ...(lineup.some(isUnclear) ? [REMARK] : []),
      ],
    },
  };
}
