// Reads the source text. The title and the event data of the ticket page prove the days. The home page has to repeat
// them. The names come from the descriptions of the logos, and the address of each act has to fit its name.
// "#MOA2027" stands at the bottom of every page. So the text of the ticket page has to prove the year of the bill.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
// One sentence at most. The point in "11. června" does not end it.
const PART = "(?:\\d\\.|[^.!?]){0,60}";
const STOPPED = new RegExp(
  [
    // "je zrušen", "se ruší", "rušíme", but not "vzrušující", "rušný" or "podložka"
    "(?<!\\p{L})(?:z?ruš(?!n|iv)|od(?:lož(?!te)|klád|sun|souv|volán(?!í)|volal|pad(?:á|l|ne)))",
    "přesun|přesouv|přelož|překlád|stěhuj|pos(?:un|ouv)(?!k|\\p{L}* hranic)|pozastav|pozdrž|(?<!\\p{L})vynech",
    "ne(?:koná|kona[jl]|usku|proběh|odehraj|uspořád|pořádá)|anulov|pauz(?:u|ír)",
    `(?<!\\p{L})ne(?:bud|mů|moh|lze)\\p{L}*${PART}(?:kon(?:at|án)|uskuteč|pořád(?:at|án)|proběh|odehrá)`,
    "(?:konat|uskutečnit|pořádat|proběhnout) (?:se )?ne(?:bud|mů|moh)",
    "(?:metalfest|festival|ročník)(?: open air| v roce| \\d{4}| letos| bohužel)* nebude(?! (?:chybět|jen|nikdo))",
    "(?:nebude|žádný) (?:metalfest|festival|ročník)(?!\\p{L})|na neurčito|o rok později|až za rok|stornov",
    "(?:nov|změn|jin|náhradn|pozděj)\\p{L}* (?:termín|dat(?:um|a|u)(?!\\p{L})|míst\\p{L}* konání)",
    "(?:termín|datum)\\p{L}* (?:\\S+ ){0,3}z?měn|mění\\p{L}* (?:se )?(?:termín|datum|místo)",
    // The next year: "uvidíme se v roce 2028"
    "(?<!\\d)2028(?!\\d)|cancel|postpon|reschedul|called off|moved to|new dates?(?!\\p{L})",
    `(?:not|n['’]t)${PART}(?:tak(?:e|ing) place|go(?:ing)? ahead|be held)`,
  ].join("|"),
  "iu",
);
// These words show a placeholder wherever they stand: "Headliner TBA", "Kapela bude oznámena"
const LATER =
  "tb[acd]|t b [acd]|to be (?:announced|confirmed)|coming soon|brzy|" +
  "(?:headliner|oznám|odhal|upřesn|zveřejn|dopln|připravuj)\\p{L}*";
// "Další jména v lednu", "And more"
const START =
  "(?:a )?(?:mnoho |řada )?další(?:ch)?|a více|(?:and )?(?:many )?more (?:acts|artists|bands|names)|" +
  "and more|more to come";
// A name with nothing but such words is a placeholder too: "Tajný host", "Speciální host večera"
const FILLER =
  "(?:tajn|tajemn|speciáln|překvapen|další|kapel|interpret|jmén)\\p{L}*|" +
  "hosté|mnoho|řada|secret|special|surprise|mystery|many|" +
  "(?:act|artist|band|guest|name)s?";
// HOST and MORE are also bands, so these words alone do not count.
const SMALL =
  "a|i|and|host|more|více|již|už|ještě|nov\\p{L}|jeden|jedna|večer\\p{L}*|pátek|sobota|neděle";
const PLACEHOLDER = new RegExp(
  `(?:^| )(?:${LATER})(?: |$)|^(?:${START})(?: |$)|` +
    `^(?=(?:.* )?(?:${FILLER})(?: |$))(?:(?:${FILLER}|${SMALL})(?: |$))+$`,
  "u",
);
/** Only the letters count: "TBA 2", "T.B.A." and "Překvapení!" */
const words = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, " ")
    .trim();
const isPlaceholder = (name) => /^[?.…\s]+$/.test(name) || PLACEHOLDER.test(words(name));
const TITLE =
  /<title>(\d{1,2})\.-(\d{1,2})\.(\d{2})\.(\d{4}) \| METALFEST OPEN AIR \| (\p{Lu}\p{L}+) \| Metalfest Open Air</u;
// "od pátku 11. června do neděle 13. června 2027" in the announcement, as long as it is on the page
const SENTENCE = /od \p{L}+ (\d{1,2})\. (\p{L}+) do \p{L}+ (\d{1,2})\. (\p{L}+) (\d{4})/u;
const MONTHS = "led únor břez dub květ červn červen srp září říj listop pros".split(" ");
const CARD =
  /onclick="location\.href='https:\/\/www\.metalfest\.cz\/cs\/([^']+)';"(?:(?!onclick)[^])*?\salt="([^"]*)"/g;
const source = ({ body }) =>
  body.replace(/<!--[^]*?-->/g, " ").replace(/<(script|style)\b[^]*?<\/\1>/g, " ");
const plain = (page) =>
  cheerio
    .load(source(page).replace(/<[^>]*>/g, " "))
    .text()
    .replace(/\s+/g, " ");

/** The letters of "U.D.O." follow each other in the address "udo". */
function fits(name, address) {
  let next = 0;
  const letters = name.toLowerCase().match(/[a-z0-9]/g) ?? [];
  return letters.every((letter) => (next = address.indexOf(letter, next) + 1));
}

/** "Band (SWE)" loses the remark, "Band (Queen tribute)" does not. */
function cleanName(name) {
  const [, act, remark] = /^(.+) [([]([^()[\]]*)[)\]]$/.exec(name) ?? [];
  return act && !/tribute|revival|cover/i.test(remark) ? act : name;
}

/** The acts of a page, or nothing if an address belongs to another name. A placeholder needs no page of its own. */
function readActs(page) {
  const acts = [...source(page).matchAll(CARD)]
    .map(([, address, label]) => {
      const name = cleanName(cheerio.load(label).text().replace(/\s+/g, " ").trim());
      return { name, proved: name && fits(name, address) };
    })
    .filter(({ name }) => !isPlaceholder(name));
  return acts.every(({ proved }) => proved) ? [...new Set(acts.map(({ name }) => name))] : [];
}

/** The announcement mentions other bands in passing, also one of 2026. Three acts of the bill are no accident. */
function announces(text, acts) {
  const announcement = ` ${words(text)} `;
  return acts.filter((name) => announcement.includes(` ${words(name)} `)).length >= 3;
}

/** Another text of the announcement is fine, but it may not name other days. */
function contradicts(text, [first, last, month, year]) {
  const sentence = SENTENCE.exec(text);
  if (!sentence) return false;
  const [, from, fromMonth, to, toMonth, named] = sentence;
  const number = (name) => MONTHS.findIndex((start) => name.startsWith(start)) + 1;
  return (
    [from, number(fromMonth), to, number(toMonth), named].map(Number).join() !==
    [first, month, last, month, year].map(Number).join()
  );
}

function parse({ documents }) {
  const [home, tickets, bands] = documents;
  const texts = documents.map(plain);
  const title = TITLE.exec(tickets.body);
  if (!title) return { status: "withheld" };
  const [, first, last, month, year, city] = title;
  const date = (day) => [year, month, day.padStart(2, "0")].join("-");
  // "METALFEST OPEN AIR 11.-13.06.2027 Amfiteátr Lochotín - Plzeň"
  const days = `METALFEST OPEN AIR ${first}\\.-${last}\\.${month}\\.${year}`;
  const line = new RegExp(`${days} [^.!?]{1,60} - ${city}(?!\\p{L})`, "u").exec(texts[0])?.[0];
  const lineup = readActs(bands);
  const shown = readActs(home);
  const proved =
    line &&
    tickets.body.includes(`"startDate": "${date(first)}`) &&
    !contradicts(texts[1], [first, last, month, year]) &&
    announces(texts[1], lineup) &&
    texts[2].includes(`# MOA${year} `) &&
    // The home page shows some of the acts below the days of this edition.
    shown.length &&
    shown.every((name) => lineup.includes(name));
  if (!proved) return { status: "withheld" };
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const heading = title[0].slice("<title>".length, -1);
  return {
    status: "confirmed",
    editionYear: Number(year),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      claim(home, "startDate", date(first), line),
      claim(home, "endDate", date(last), line),
      claim(home, "city", city, line),
      claim(tickets, "startDate", date(first), heading),
      claim(tickets, "endDate", date(last), heading),
      claim(tickets, "city", city, heading),
      claim(bands, "status", "partial", `MOA${year}`),
      // An excerpt has at most 2,000 characters.
      claim(bands, "lineup", lineup, lineup.join(", ").slice(0, 1000)),
    ],
    warnings: [...texts, ...lineup].some((text) => STOPPED.test(text)) ? [NOTICE] : [],
  };
}
