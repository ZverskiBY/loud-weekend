// Reads the source texts: the year from the publishing date of the news, the first day from the address of the
// festival in the shop, the last day from its tickets, and the bands from the English text of the shop.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const REMARK = "An act has a remark or a sign that the recipe does not know";
const STOPPED = [
  // "abgesagt", "fällt leider aus", "findet 2027 nicht statt", "wird es kein Rodeo geben"
  /absag|abgesag|abzusagen|abgeblasen|gestrichen|(?<!vor)aussetz|ausgesetzt|insolven|schweren herzens/i,
  /entfäll|entfiel|entfallen|ausf[aä]ll|ausgefallen|\bf(?:ällt|iel|allen)\b[^.!?]{0,60}\baus\b/i,
  /verschieb|verschob|verleg(?:t|en|ung)|nachgeholt|(?:ersatz|nachhol|neue[nr]? |andere[nr]? )termin/i,
  /pausier|(?:festival|zwangs)pause|\b(?:macht|legt|machen|legen)\b[^.!?]{0,60}\bpause\b/i,
  /\b(?:nicht|erst)\b[^.!?]{0,60}\b(?:statt|stattfinden|durchgef|durchf|veranstaltet)/i,
  /\bnicht (?:mehr )?geben\b|\bkeine?n? (?:\S+ ){0,2}(?:festival|rodeo|ausgabe|jubiläum)\b/i,
  /\b(?:zieht|ziehen) (?:\S+ ){0,4}um\b|umgezogen|\bneue[nrsm]? (?:gelände|location|ort)\b/i,
  /cancel|postpon|reschedul|called off/i,
  /\b(?:not|no longer|won['’]t) (?:\S+ ){0,6}(?:tak(?:e|ing) place|happen)/i,
];
const MONTHS = "jan feb mär apr mai jun jul aug sep okt nov dez".split(" ");
const COUNTS = "zwei drei vier fünf sechs sieben acht neun zehn elf zwölf".split(" ");
// An entry with a word of OPEN, or with no other words than the fillers, is no act.
const OPEN =
  "tba tbc tbd folgt folgen angekündigt bekannt bekanntgegeben announced".split(" ");
const FILLERS = (
  "act acts aftershow and artist artists band bands bald be coming confirmed demnächst die dj gast geheim " +
  "geheime geheimer gäste guest guests headliner in kürze künstler local many mehr more mystery name namen " +
  "newcomer nn noch opener party platzhalter secret set show soon special stay support surprise to top tuned u " +
  "uam und uva uvm v m viele warmup weitere weiterer werden wird donnerstag freitag samstag sonntag"
).split(" ");
const decode = (source) => cheerio.load(source, null, false).text();
const plain = (source) =>
  decode(source.replace(/<(script|style)\b[^]*?<\/\1>|<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
const between = (source, start, end) => source.split(start)[1]?.split(end)[0] ?? "";

function isAct(name) {
  const words =
    name
      .toLowerCase()
      .replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1")
      .match(/[\p{L}\d]+/gu) ?? [];
  const text = words.filter((word) => !/^\d+$/.test(word));
  if (!text.length) return words.length > 0;
  const isOpen = (word) => OPEN.includes(word) || word.startsWith("überraschung");
  return !text.some(isOpen) && !text.every((word) => FILLERS.includes(word));
}

// "Freitag:", "(UK)", "(USA/DE)" and "(live)" are no part of a name, and "- a tribute to …" is a remark.
const CUT = [
  /^(?:donnerstag|freitag|samstag|sonntag)\b[^:]{0,12}: */i,
  / [-–] (?:an? )?tribute to .+$/i,
  / ?[([][A-Z]{1,3}(?: ?[,/&-] ?[A-Z]{1,3})*[)\]]$/,
  / ?[([](?:live|live set|dj[ -]?set|akustik|acoustic|solo)[)\]]$/i,
];
function cleanName(name) {
  const act = CUT.reduce((rest, form) => rest.replace(form, ""), name.trim());
  return act === name ? name : cleanName(act);
}
// "Terror (Revival)", but also "Hauptbühne: Terror", "Terror / Discharge" or "Terror. Jetzt Tickets sichern!"
const isUnclear = (name) =>
  (/[([]/.test(name) && !/tribute|cover/i.test(name)) ||
  /[:;|•·]| [/+–-] |\p{L}{4}[.!?] /u.test(name);

/** The commas outside of brackets separate the acts, and so does the last "und" before a capital letter. */
function splitNames(list) {
  const names = list.match(/(?:[^,(]|\([^)]*\)|\()+/g) ?? [];
  const last = names.pop() ?? "";
  const words = [...last.matchAll(/ und (?=[\p{Lu}\d])/gu)].at(-1);
  names.push(...(words ? [last.slice(0, words.index), last.slice(words.index + 5)] : [last]));
  return names.map(cleanName).filter((name) => name && isAct(name));
}

function readNews({ body }) {
  const published = /<time datetime="(\d{4})-(\d\d)-\d\dT[^"]*" itemprop="datePublished">/.exec(
    body,
  );
  const text = plain(between(body, 'itemprop="articleBody">', '<ul class="pager'));
  const days =
    /Vom (\d+)\. bis (\d+)\. (\p{L}{3})\p{L}* feiern wir .{0,40}Ruhrpott Rodeo in ([\p{L}-]+)/u.exec(
      text,
    );
  if (!published || !days) return;
  const [excerpt, first, last, name, city] = days;
  const month = MONTHS.indexOf(name.toLowerCase()) + 1;
  // The news speaks of the next summer.
  const year = Number(published[1]) + (month < Number(published[2]) ? 1 : 0);
  const date = (day) => new Date(Date.UTC(year, month - 1, Number(day))).toISOString().slice(0, 10);
  const [, bill, count] = /Mit (.+) wächst unser .+? um (\p{L}+) weitere Acts/u.exec(text) ?? [];
  const acts = splitNames(bill ?? "");
  if (COUNTS.indexOf(count) + 2 !== acts.length) return;
  return {
    text,
    excerpt,
    year,
    facts: { startDate: date(first), endDate: date(last), city },
    bill,
    acts,
  };
}

/** The data of the shop hold one text for each event, from its number to the number of the next one. */
function readShop({ body }, year) {
  const data = decode(between(body, 'data-page="', '"'));
  const events = data
    .split(/\{"id":\d+,"brand_id":\d+,/)
    .filter((part) => part.includes(`,"name":"Ruhrpott Rodeo ${year}","slug":`));
  if (events.length !== 1) return;
  const [event] = events;
  const values = (key) =>
    [...event.matchAll(new RegExp(`"${key}":("(?:[^"\\\\]|\\\\.)*")`, "g"))].map(([, text]) =>
      JSON.parse(text),
    );
  const first = new RegExp(`-${year}(\\d\\d)(\\d\\d)$`).exec(values("slug")[0]);
  const [endDate] = values("date_end")
    .map((day) => day.slice(0, 10))
    .sort()
    .reverse();
  const [german, english] = ["description_de", "description_en"].map((key) =>
    decode(values(key)[0] ?? ""),
  );
  if (!first || !endDate) return;
  return {
    facts: { startDate: `${year}-${first[1]}-${first[2]}`, endDate, city: values("city")[0] },
    german,
    english,
    names: values("name").join(". "),
  };
}

function readBill(description) {
  const [, list = ""] = /\bbands\b[^:<]*:([^<\n\r]*)/i.exec(description) ?? [];
  // "u.v.m." or "und viele mehr" ends the list, whatever follows.
  const end = /\bu\. ?v\. ?[ma]\b|\buv[ma]\b|(?:\bund|\band|&|\+) (?:viele|weitere|mehr|many|more)\b/i;
  return splitNames(list.split(end)[0].replace(/[\s,]*(?:\.{3}|…)?\s*$/, ""));
}

function parse({ documents }) {
  const [home, article, shop] = documents;
  const news = readNews(article);
  const event = news && readShop(shop, news.year);
  if (!event || JSON.stringify(event.facts) !== JSON.stringify(news.facts))
    return { status: "withheld" };
  if (!news.text.includes(`Ruhrpott Rodeo ${news.year}`)) return { status: "withheld" };
  const order = readBill(event.german);
  const bill = readBill(event.english).filter((name) => order.includes(name));
  bill.sort((left, right) => order.indexOf(left) - order.indexOf(right));
  if (!bill.length) return { status: "withheld" };
  const known = new Set();
  const lineup = [...bill, ...news.acts].filter((name) => {
    const isNew = !known.has(name.toLowerCase());
    known.add(name.toLowerCase());
    return isNew;
  });
  const texts = [
    plain(between(home.body, "<body", "</body>")),
    news.text,
    event.german,
    event.english,
    event.names,
  ];
  const stopped = texts.some(
    (text) => text.includes(`${news.year + 1}`) || STOPPED.some((form) => form.test(text)),
  );
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const facts = (page, excerpt) =>
    Object.entries(news.facts).map(([field, value]) => claim(page, field, value, excerpt));
  return {
    status: "confirmed",
    editionYear: news.year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: [...(stopped ? [NOTICE] : []), ...(lineup.some(isUnclear) ? [REMARK] : [])],
    claims: [
      ...facts(article, news.excerpt),
      claim(article, "status", "partial", `Ruhrpott Rodeo ${news.year}`),
      claim(article, "lineup", lineup, news.bill),
      ...facts(shop, Object.values(event.facts).join(", ")),
      // An excerpt has at most 2,000 characters.
      claim(shop, "lineup", lineup, event.german.slice(0, 2000)),
    ],
  };
}
