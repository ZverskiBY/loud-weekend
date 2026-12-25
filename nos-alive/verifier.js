// Reads the source text: the days in the titles of the day pages, the edition in the file names of the
// logo ("NA27_Logo") and of the pictures, and an act only if the address of its own page has the same name.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const MONTHS =
  "janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro".split(
    " ",
  );
const CARD =
  /<a href="[^"]*\/festival\/([^"/]+)\/">([^]*?)<h4>([^<]*)<\/h4><p class="description">([^]*?)<\/p>/g;
const decode = (text) =>
  cheerio
    .load(text.replace(/<[^>]*>/g, " "))
    .text()
    .replace(/\s+/g, " ");
const textOf = ({ body }) => decode(body.replace(/<(script|style)\b[^]*?<\/\1>/g, " "));
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const STOPPED = [
  /\b(?:cancel|anula|adiament|suspen[sd]|reagend|remarca|reembols|interromp|postpon|reschedul|called off)/,
  /\badi(?:a|ar|ad[oa]s?|am|amos|ou|aram|ara|arao)\b|\bmud\w+(?:-se)? para\b|\bsem efeito\b/,
  /\btransfer(?:e|em|id[oa]s?|imos|ir|iu|iram|encia)\b|\bnao havera\b/,
  /\b(?:nov[ao]s?|outr[ao]s?) (?:datas?|local|recinto)\b/,
  /\b(?:mud|alter|troc)\w* (?:\w+ ){0,2}(?:datas?|local|recinto)\b/,
  /\bnao (?:\w+ ){0,3}(?:realiz|acontec|decorre|fara\b|t\w+ lugar|avanca|regress|volta)/,
  /\b(?:nao ha|sem) (?:nos alive|festival|edicao)\b/,
];
/** The parser does not know the last two signs: "para setembro" and "NOS Alive’28". They stop the check. */
function isStopped(page, year) {
  const text = plain(textOf(page));
  const moved = MONTHS.filter((month) => month !== "julho").join("|");
  const signs = [
    `\\bpara (?:\\w+ (?:mes )?de )?(?:${moved})\\b`,
    `(?:\\b20|[’'])${year - 1999}\\b`,
  ];
  return [...STOPPED, ...signs.map((sign) => new RegExp(sign))].some((sign) => sign.test(text));
}

// A card that has only such words announces a name and has none.
const NO_NAME = new Set(
  (
    "a o as os e de do da dos das em no na por para mais muito muitos muitas novo novos novas outro outros " +
    "outra outras nome nomes artista artistas bandas dj djs convidado convidada convidados convidadas " +
    "confirmacao confirmacoes confirmar anunciar revelar surpresa surpresas especial especiais secreto secreta " +
    "breve brevemente cartaz completo dia dias julho nos alive tba tbc to be announced more artists names " +
    "coming soon special secret surprise guest guests"
  ).split(" "),
);
/** "Nova Banda (UK)" is an act, "Novos nomes em breve" is none. */
function actName(title) {
  const [name] = title
    .trim()
    .replace(/(?<=\S) ?[([](?!.*(?:tribut|homenag|cover))[^()[\]]*[)\]]/gi, "")
    .split(/(?<=\S) (?:- )?tributo a |(?<=\S) (?:[-–] )?(?:dj|live) (?:set|act)$/i);
  const words = plain(name).split(/[^\p{L}\d]+/u);
  return words.some((word) => word && !NO_NAME.has(word)) ? name : "";
}

/** The longest word of a name stands in the address: "The Strokes" has /festival/thestrokes/. */
function named(name, address) {
  const words = plain(name)
    .replace(/^the /, "")
    .match(/[a-z0-9]+/g);
  return !!words && address.includes(words.sort((a, b) => b.length - a.length)[0]);
}

/** The acts of one day page, or nothing if a card has another day, name or edition ("NA26_SITE_BANNER_"). */
function readActs({ body }, day, edition) {
  const acts = [];
  for (const [, address, picture, heading, details] of body.matchAll(CARD)) {
    const info = decode(details);
    if (/Comédia|Literário/i.test(info)) continue;
    const name = actName(decode(heading));
    if (!name) continue;
    if (!info.includes(day) || !named(name, address)) return [];
    if ((/\/NA(\d\d)_/.exec(picture)?.[1] ?? edition) !== edition) return [];
    acts.push(name);
  }
  return acts;
}

function parse({ documents }) {
  const [home, ...pages] = documents;
  const news = pages.pop();
  const editions = new Set(documents.map(({ body }) => /\/NA(\d\d)_Logo/.exec(body)?.[1]));
  const titles = pages.map(({ body }) =>
    /<title>NOS Alive \| (\d\d) de (\p{L}+) no Passeio Marítimo de (\p{L}+)<\/title>/u.exec(body),
  );
  const [edition] = editions;
  if (editions.size !== 1 || !edition || !titles.every(Boolean)) return { status: "withheld" };
  const year = 2000 + Number(edition);
  const [, , month, city] = titles[0];
  const number = String(MONTHS.indexOf(plain(month)) + 1).padStart(2, "0");
  const [startDate, , endDate] = titles.map(([, day]) => `${year}-${number}-${day}`);
  // "8, 9 e 10 de julho" in the description of the home page and in the news item
  const [first, second, last] = titles.map(([, day]) => Number(day));
  const statement = new RegExp(
    `regressa [^.!]*\\b${first}, ${second} e ?${last} de ${month}\\b[^.!]*`,
    "iu",
  );
  const description = /<meta name="description" content="([^"]*)"/.exec(home.body)?.[1] ?? "";
  const proofs = [
    [news, statement.exec(textOf(news))?.[0]],
    [home, statement.exec(decode(description))?.[0]],
  ];
  const bills = pages.map((page, index) =>
    readActs(page, `${titles[index][1]} ${month.slice(0, 3).toUpperCase()}`, edition),
  );
  if (!proofs.every(([, proof]) => proof?.includes(city)) || !bills.every(({ length }) => length))
    return { status: "withheld" };
  const acts = new Map();
  for (const name of bills.flat())
    if (!acts.has(name.toLowerCase())) acts.set(name.toLowerCase(), name);
  const lineup = [...acts.values()];
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const facts = Object.entries({ startDate, endDate, city });
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      ...proofs.flatMap(([page, proof]) =>
        facts.map(([field, value]) => claim(page, field, value, proof)),
      ),
      claim(home, "status", "partial", proofs[1][1]),
      // An excerpt has at most 2,000 characters.
      ...pages.map((page, index) =>
        claim(page, "lineup", lineup, bills[index].join(", ").slice(0, 2000)),
      ),
    ],
    warnings: documents.some((page) => isStopped(page, year)) ? [NOTICE] : [],
  };
}
