// The info page says it in a sentence: "Ilosaarirock on [...] musiikkifestivaali, joka järjestetään
// 16.–18. heinäkuuta 2027 Joensuun Laulurinteellä". The menu of the other pages has to show the same days.
// The names come from the labels of the cards for screen readers.
const NOTICE = "The official site mentions a cancellation, a postponement or a move";
const OTHER_YEAR = "The programme names another year";
// One word of a cancellation or a move, or two words of a sentence: "ei [voida] järjestää", "jää [...] väliin".
const STOPPED = new RegExp(
  "^(?:peru(?!s|na)|siirt|siirr(?!yt?$|ytte$)|lykk?ä|välivuo|konkurss|" +
    "luovumme$|luovutaan$|tau(?:oll|koa)|järjestämättä|pitämättä|toteutumatta|cancel|postpon|reschedul)",
);
const PAIRS = [
  [/^(?:ei|eikä|eivät|emme)$/, /^(?:järjest(?:et(?!ään)|ä(?!j))|toteu|pidetä$|nähdä$)/],
  [/^järjestämi/, /^(?:ei|mahdoton)$/],
  [/^(?:jää|jäi|jätetään)$/, /^väliin$/],
  [/^pitää$/, /^tauon$/],
  [/^uu[ds]/, /^(?:ajankohta|ajankohda|päivämäär)/],
  [/^(?:not|cannot|unable|t)$/, /^(?:place|held|happen|ahead|host|organi[sz])/],
  [/^(?:called|moved|new)$/, /^(?:off|to|dates?)$/],
];
// Two ordinary sentences of the info page: tickets when single acts cancel, and the way to the site.
const ORDINARY = /artistien peruuntumisten takia|siirtyminen festivaalialueelle/g;
const MONTHS = "tammi helmi maalis huhti touko kesä heinä elo syys loka marras joulu".split(" ");
// A remark that names a tribute, a cover band or another performer.
const TRIBUTE = /trib|cover|revival|hom+age|kunnia|muisto|esittä|\bby /i;
// An announcement has one of the first words, or no other words than the fillers.
const OPEN = new RegExp(
  "^(?:julki|julkist.*|julkais.*|tulossa|ilmoitetaan|vahvist.*|myöhemmin|pääesiintyj.*|" +
    "nimiä|nimeä|artisteja|esiintyjiä|bändejä|tb[acd]|announced|confirmed|revealed)$",
);
const FILLER = new RegExp(
  `^(?:${[
    "ja|sekä|ynnä|monet|monia|monta|paljon|loput|loppukattaus|lisää|muut|muita|muuta|nimet|pian|vielä",
    "salainen|salaiset|(?:yllätys)?(?:esiintyjät?|artistit?|bändit?|nimi|vieras|vieraat|vieraita)",
    ".+kuussa|20\\d\\d",
    "and|plus|many|much|more|others|to|come|coming|soon|names|bands|artists?|acts?|guests?|headliners?|sets?",
    "secret|surprise|mystery|special",
  ].join("|")})$`,
);
const decode = (source) => cheerio.load(source, null, false).text().replace(/\s+/g, " ").trim();
const plain = ({ body }) =>
  decode(body.replace(/<(script|style|noscript)\b[^]*?<\/\1>/g, " ").replace(/<[^>]*>/g, " "));

function interval(first, last, month, year) {
  const date = (day) => [year, String(month).padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { startDate: date(first), endDate: date(last) };
}

function readSentence(page) {
  const sentence =
    /Ilosaarirock [^.]*?järjestetään (\d{1,2})\. ?[–-] ?(\d{1,2})\. (\p{L}+)kuuta (\d{4}) /u.exec(
      plain(page),
    );
  if (!sentence) return;
  const [excerpt, first, last, month, year] = sentence;
  return { excerpt, dates: interval(first, last, MONTHS.indexOf(month) + 1, year) };
}

/** "16.–18.7.2027 • JOENSUU" */
function readMenu({ body }) {
  const [, excerpt] = /<span class="sg-main-navigation__brand-text">([^<]+)</.exec(body) ?? [];
  const line = /^(\d{1,2})\.[–-](\d{1,2})\.(\d{1,2})\.(\d{4}) • /.exec(excerpt);
  return line && { excerpt, dates: interval(...line.slice(1)) };
}

/** Cut a remark in brackets at the end, but keep one that names a tribute as a part of the name. */
function cleanName(name) {
  const [, act, remark] = /^(.+?) ([([][^()[\]]*[)\]])$/.exec(name) ?? [];
  if (!act) return name;
  return TRIBUTE.test(remark) ? `${cleanName(act)} ${remark}` : cleanName(act);
}

function readActs({ body }) {
  const cards = body.match(/<a\s[^>]*\sdata-artist-type="artist"[^>]*>[^]*?<\/a>/g) ?? [];
  const names = cards.map((card) => {
    const label = decode(/\saria-label="([^"]*)"/.exec(card)[1]);
    // The label joins the name and the country: "Nothing But ThievesUK".
    const [country] = /(?<=<sup>\s*)[A-Z]{2,3}(?:\/[A-Z]{2,3})*(?=\s*<)/.exec(card) ?? [];
    const end = country && label.endsWith(country) ? -country.length : undefined;
    return cleanName(label.slice(0, end).trim());
  });
  return [...new Set(names)].filter((name) => !isPlaceholder(name));
}

// The points in "16. heinäkuuta" and "16.–18.7." end no sentence.
const SENTENCE_END = /[!?]|(?<!\d)\.|\.(?=\s+\p{Lu})/u;
const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];

function isPlaceholder(name) {
  const words = wordsOf(name);
  return words.some((word) => OPEN.test(word)) || words.every((word) => FILLER.test(word));
}

/** The texts for readers, and those for search engines and screen readers. */
const readTexts = (page) => [
  plain(page).replace(ORDINARY, " "),
  ...[...page.body.matchAll(/ (?:content|alt|title|aria-label)="([^"]+)"/g)].map(([, text]) => text),
];
const isStopped = (page) =>
  readTexts(page).some((text) =>
    text.split(SENTENCE_END).some((sentence) => {
      const words = wordsOf(sentence);
      return words.some(
        (word, index) =>
          STOPPED.test(word) ||
          PAIRS.some(
            ([first, second]) =>
              first.test(word) && words.slice(index + 1, index + 10).some((next) => second.test(next)),
          ),
      );
    }),
  );
const namesYear = (page, matches) =>
  wordsOf(plain(page)).some((word) => /^20\d\d$/.test(word) && matches(Number(word)));

function readWarnings(documents, programme, year) {
  const stopped = documents.some(
    (page) => isStopped(page) || namesYear(page, (named) => named === year + 1),
  );
  const other = namesYear(programme, (named) => named !== year);
  return [...(stopped ? [NOTICE] : []), ...(other ? [OTHER_YEAR] : [])];
}

function parse({ documents }) {
  const [home, info, programme] = documents;
  const sentence = readSentence(info);
  const menus = [home, programme].map(readMenu);
  if (
    !sentence ||
    menus.some((menu) => JSON.stringify(menu?.dates) !== JSON.stringify(sentence.dates))
  )
    return { status: "withheld" };
  const { startDate, endDate } = sentence.dates;
  const lineup = readActs(programme);
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: Number(startDate.slice(0, 4)),
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    editionInterval: sentence.dates,
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: readWarnings(documents, programme, Number(startDate.slice(0, 4))),
    claims: [
      claim(home, "startDate", startDate, menus[0].excerpt),
      claim(home, "endDate", endDate, menus[0].excerpt),
      claim(home, "status", "partial", menus[0].excerpt),
      claim(info, "startDate", startDate, sentence.excerpt),
      claim(info, "endDate", endDate, sentence.excerpt),
      // A quote has at most 2,000 characters.
      claim(programme, "lineup", lineup, lineup.join(", ").slice(0, 1000)),
    ],
  };
}
