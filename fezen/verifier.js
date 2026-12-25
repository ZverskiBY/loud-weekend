// Reads the data for search engines: the days, the town and the acts of the festival, on the home page and on the
// list of the acts. The programme has to show the same days and the same acts.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const STOPPED = new RegExp(
  [
    // "elhalasztjuk", "el kell halasztanunk", "törölve", but not "törölköző"
    "elmarad(?!hatatlan)|kimarad|halaszt(?!hatatlan)|töröl(?!köz)|törlés|lemond|lefúj|elnapol|eltol|csúsz(?:ik|tat)",
    // "le kell mondanunk", "fújtuk le", "el fog maradni"
    "(?<!\\p{L})le (?:\\S+ ){1,3}(?:mond|fúj)|(?:mond|fúj)\\p{L}* le(?!\\p{L})",
    "(?<!\\p{L})el (?:\\S+ ){1,3}(?:marad|napol(?!aj)|tol)|leállít|felfüggeszt",
    "(?<!\\p{L})át(?: \\S+){0,2} ?(?:helyez|ütemez|tes?sz|tett|tenn|rak|kerül)",
    "(?:helyez|ütemez|tes?sz|tett|rak)\\p{L}* át(?!\\p{L})|(?:megtart|megrendez)\\p{L}* (?:\\S+ ){0,2}nem(?!\\p{L})",
    "(?<!\\p{L})nem (?:\\S+ ){0,3}(?:(?:meg)?(?:rendez(?!vény|ő)|valós[uí])|megtart|jön létre|kerül sor)",
    "(?<!\\p{L})nem tart\\p{L}* meg|(?:nem lesz|nincs) (?:\\S+ ){0,2}(?:fezen|fesztivál)",
    "(?:fezen|fesztivál)(?: \\d{4}| idén| sajnos)* nem lesz|szünetel|szünetet tart|meghiúsul|megszűn|kihagyj",
    "(?:új|más|másik|későbbi|módosult|változott) (?:időpont|dátum)|későbbre|új helyszín(?:re|en)",
    "(?:időpont|dátum)(?:ja )?(?:megvált|módos|vált)|megváltoz\\p{L}* (?:\\S+ ){0,2}(?:időpont|dátum)",
    // The next year: "2028-ban találkozunk"
    "(?<!\\d)2028(?!\\d)|cancel|postpon|reschedul|called off|moved to|new dates?(?!\\p{L})",
    "(?:not|n['’]t)(?: \\S+){0,3} (?:tak(?:e|ing) place|go(?:ing)? ahead|be held)",
  ].join("|"),
  "iu",
);
// These words show a placeholder wherever they stand: "Headliner - hamarosan"
const LATER =
  "tb[acd]|t b [acd]|to be (?:announced|confirmed)|coming soon|hamarosan|nemsokára|később|" +
  "(?:headliner|bejelent)\\p{L}*|(?:egyeztetés|szervezés) alatt";
// "További nevek januárban", "És még többen"
const START =
  "(?:és )?(?:további|újabb|még több|még többen|még sokan)|(?:and )?(?:many )?more (?:acts|artists|bands|names)|" +
  "and more|more to come";
// A name with nothing but such words is a placeholder too: "Meglepetés!", "Titkos fellépő"
const FILLER =
  "(?:titkos|meglepetés|sztárvendég|vendég|fellépő|előadó|zenekar|további|újabb|érkez)\\p{L}*|" +
  "név|nevek|sokan|mások|jön|jönnek|secret|special|surprise|mystery|many|" +
  "(?:act|artist|band|guest|name)s?";
const SMALL = "a|az|és|egy|is|még|több|sok|más|új|and|more";
const PLACEHOLDER = new RegExp(
  `(?:^| )(?:${LATER})(?: |$)|^(?:${START})(?: |$)|` +
    `^(?=(?:.* )?(?:${FILLER})(?: |$))(?:(?:${FILLER}|${SMALL})(?: |$))+$`,
  "u",
);
/** Only the letters count: "TBA 2", "T.B.A." and "Meglepetés!" */
const words = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, " ")
    .trim();
const isPlaceholder = (name) => /^[?.…\s]+$/.test(name) || PLACEHOLDER.test(words(name));
const MONTHS =
  "Január Február Március Április Május Június Július Augusztus Szeptember Október November December";
const WEEKDAYS = "Vasárnap Hétfő Kedd Szerda Csütörtök Péntek Szombat".split(" ");
const text = (source) =>
  cheerio
    .load(source.replace(/<[^>]*>/g, " "))
    .text()
    .replace(/\s+/g, " ")
    .trim();
const plain = ({ body }) => text(body.replace(/<(script|style|svg)\b[^]*?<\/\1>/g, " "));

function readFestival({ body }) {
  const [, data] = /<script type="application\/ld\+json">([^]*?)<\/script>/.exec(body) ?? [];
  const festival = data && JSON.parse(data)["@graph"].find((item) => item["@type"] === "Festival");
  const year = Number(/^FEZEN (\d{4})$/.exec(festival?.name)?.[1]);
  if (!year || festival.eventStatus !== "https://schema.org/EventScheduled") return;
  const { startDate, endDate, location, performer } = festival;
  return { year, facts: { startDate, endDate, city: location.address.addressLocality }, performer };
}

/** "Csütörtök Június 17." for each day of the festival, as the programme writes its days */
function dayNames({ startDate, endDate }) {
  const names = [];
  for (let time = Date.parse(startDate); time <= Date.parse(endDate); time += 86400000) {
    const day = new Date(time);
    const month = MONTHS.split(" ")[day.getUTCMonth()];
    names.push(`${WEEKDAYS[day.getUTCDay()]} ${month} ${day.getUTCDate()}.`);
  }
  return names;
}

/** Placeholders go before the comparison, because several of them may share one address. */
const isAct = ([, name]) => !isPlaceholder(cleanName(name));

/** The days of the programme and the name of each act by its address. */
function readProgramme({ body }) {
  const [days] = body.split('id="nezet-panel-stages"');
  const tabs = [...days.matchAll(/<button [^>]*data-day-tab="\d+"[^>]*>([^]*?)<\/button>/g)];
  const links = days
    .slice(days.indexOf('data-day-panel="'))
    .matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g);
  return {
    days: tabs.map(([, tab]) => text(tab)),
    acts: new Map([...links].map(([, address, name]) => [address, text(name)]).filter(isAct)),
  };
}

/** "Band (HUN)" loses the remark, "Band (Queen tribute)" does not. */
function cleanName(name) {
  const [, act, remark] = /^(.+) [([]([^()[\]]*)[)\]]$/.exec(name) ?? [];
  return act && !/tribute|revival|emlék|cover/i.test(remark) ? act : name;
}

function parse({ documents }) {
  const [home, list, programme] = documents;
  const [festival, repeated] = [home, list].map(readFestival);
  if (!festival || !repeated) return { status: "withheld" };
  const { year, facts } = festival;
  const { days, acts } = readProgramme(programme);
  const performers = repeated.performer
    .map(({ url, name }) => [url, name.replace(/\s+/g, " ").trim()])
    .filter(isAct);
  const proved =
    repeated.year === year &&
    JSON.stringify(repeated.facts) === JSON.stringify(facts) &&
    facts.startDate.startsWith(`${year}-`) &&
    days.join() === dayNames(facts).join() &&
    acts.size === performers.length &&
    performers.every(([address, name]) => acts.get(address) === name);
  const lineup = [...new Set(performers.map(([, name]) => cleanName(name)))];
  if (!proved || !lineup.length) return { status: "withheld" };
  const texts = documents.map(plain);
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  const claims = (page) =>
    Object.entries(facts).map(([field, value]) =>
      claim(page, field, value, `FEZEN ${year}: ${value}`),
    );
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    artistListMode: "additive",
    lineupScope: "announcement",
    claims: [
      ...claims(home),
      ...claims(list),
      claim(list, "status", "partial", `FEZEN ${year}`),
      // An excerpt has at most 2,000 characters.
      claim(list, "lineup", lineup, lineup.join(", ").slice(0, 1000)),
    ],
    warnings: [...texts, ...lineup].some((page) => STOPPED.test(page)) ? [NOTICE] : [],
  };
}
