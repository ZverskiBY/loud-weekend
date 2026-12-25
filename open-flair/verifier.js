// The dates come from the news of 5 December 2026 ("jede Menge weiterer Acts für das 43. Open Flair Festival vom
// 4. bis 8. August 2027"), the town from the footer. The address of an act's page has to fit the name on its card.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// One sentence at most. The point in "4. August" does not end it.
const PART = "(?:\\d\\.|[^.!?]){0,80}";
const STOPPED = new RegExp(
  [
    "ab(?:ge|zu)?sag|ausf[aä]ll|auszufallen|ausgefallen\\b|entf[aä]ll|entfiel|gestrichen|insolven",
    "verschieb|verschob|verleg|\\bpaus(?:e\\b|ier)|ersatztermin|neue[nrs] (?:termin|datum)\\b",
    `\\bf(?:ällt|allen|iel(?:en)?)\\b${PART}\\baus\\b(?! de[mnr]\\b)`,
    `nicht statt|\\bf[ai]nd(?:e[nt])?\\b${PART}\\b(?:nicht|erst)\\b${PART}\\bstatt\\b`,
    `\\b(?:nicht|erst)\\b${PART}(?:statt(?:ge|zu)?f[aiu]nd|durch(?:ge)?führ|veranstalte[nt]\\b)`,
    `\\bdurchführung\\b${PART}\\bnicht\\b|\\b2028\\b`,
    "\\b(?:kein|no) (?!ander|other)(?:\\S+ )?(?:festival|open flair)\\b",
    "cancel|postpon|reschedul|called off|moved to|new dates?\\b",
    `(?:not|n['’]t|no longer)\\b${PART}(?:tak(?:e|ing) place|go(?:ing)? ahead|be held|happen)`,
  ].join("|"),
  "iu",
);
const ACTS = "(?:acts?|artists?|bands?|gast|gäste|guests?|headliner|künstler|namen?|names?|shows?)";
const LATER = "(?:tb[acd]|t b [acd]|n n|coming soon|demnächst|folg(?:t|en)|in kürze)";
const PLACEHOLDER = new RegExp(
  `^(?:${[
    `(?:${ACTS} |line up )?${LATER}\\b.*|headliner|stay tuned.*|wird noch .*|to be (?:announced|confirmed)`,
    `(?:ein |a )?(?:(?:geheime[rs]?|mystery|secret|special|surprise) |überraschungs)${ACTS}(?: ${LATER}.*)?`,
    `(?:(?:und|and|noch|viele|many) )*(?:mehr|more|weitere)(?: (?:${ACTS}|${LATER}|to come|soon)\\b.*)?`,
  ].join("|")})$`,
  "u",
);
/** Only the words count: "...und viele mehr", "5 weitere Acts" and "N.N." */
const isPlaceholder = (name) =>
  PLACEHOLDER.test(
    name
      .toLowerCase()
      .replace(/[^\p{L}]+/gu, " ")
      .trim(),
  );
const MONTHS = ["jan", "feb", "mär", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "dez"];
const ANNOUNCEMENT =
  /weiterer Acts für das \d+\. Open Flair Festival vom (\d{1,2})\. bis (\d{1,2})\. (\p{L}+) (\d{4})\b/u;
const TOWN = /Arbeitskreis Open Flair e\.V\. in (\p{Lu}[\p{L}-]+) veranstaltet/u;
const plain = ({ body }) =>
  cheerio
    .load(body.replace(/<script\b[^]*?<\/script>|<[^>]*>/g, " "))
    .text()
    .replace(/\s+/g, " ");
/** Only a country, a way to play or a day is a remark. "Queen (Tribute)" is not Queen, so it stays whole. */
const REMARK = new RegExp(
  "(.)(?: [([](?:\\p{L}{1,3}|live|solo|akustik|acoustic|unplugged|dj[ -]?set|" +
    "(?:\\p{L}+tag|mittwoch)(?:, \\p{L}*bühne)?)[)\\]])+$",
  "iu",
);
const actName = (name) => name.replace(REMARK, "$1");

/** "Die Ärzte" and "die-aerzte": the plain letters of the name follow each other in the address. */
function fits(name, address) {
  let next = 0;
  const letters = name.toLowerCase().match(/[a-z0-9]/g) ?? [];
  return letters.every((letter) => (next = address.indexOf(letter, next) + 1));
}

function readActs({ body }, year) {
  const music = body.split("<h3 ").find((section) => section.startsWith('id="music">')) ?? "";
  const cards = [...music.matchAll(/ id="artist-(\d+)">([^]*?)<\/h5>/g)];
  const names = cheerio
    .load(cards.map(([, , card]) => card.slice(card.lastIndexOf(">") + 1)).join("<br>\n"))
    .text()
    .split("\n")
    .map((name) => name.replace(/\s+/g, " ").trim());
  const linked = cards.every(([, number, card], index) => {
    const start = `<a href="/${year}/artists/${number}-`;
    return card.startsWith(start) && fits(names[index], card.slice(start.length).split('"')[0]);
  });
  if (!cards.length || !linked) return [];
  return [...new Set(names.map(actName))].filter((name) => !isPlaceholder(name));
}

function parse({ documents }) {
  const [home, artists, news] = documents;
  const texts = documents.map(plain);
  const announcement = ANNOUNCEMENT.exec(texts[2]);
  const town = TOWN.exec(texts[0]);
  if (!announcement || !town) return { status: "withheld" };
  const [sentence, first, last, month, year] = announcement;
  const [, city] = town;
  const [from, to] = [first, last].map((day) => day.padStart(2, "0"));
  // The home page and the artists page have to show the same days, year and town in their top bar.
  const bar = `${from}.-${to}. ${month} ${year} ${city}, Germany`;
  const lineup = readActs(artists, year);
  if (!texts[0].includes(bar) || !texts[1].includes(bar) || !lineup.length)
    return { status: "withheld" };
  const number = MONTHS.indexOf(month.slice(0, 3).toLowerCase()) + 1;
  const date = (day) => `${year}-${String(number).padStart(2, "0")}-${day}`;
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      claim(home, "startDate", date(from), bar),
      claim(home, "endDate", date(to), bar),
      claim(home, "city", city, town[0]),
      claim(news, "startDate", date(from), sentence),
      claim(news, "endDate", date(to), sentence),
      claim(news, "status", "partial", sentence),
      // An excerpt has at most 2,000 characters.
      claim(artists, "lineup", lineup, lineup.join(", ").slice(0, 1000)),
    ],
    warnings: texts.some((text) => STOPPED.test(text)) ? [NOTICE] : [],
  };
}
