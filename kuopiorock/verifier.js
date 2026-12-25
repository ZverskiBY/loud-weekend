// The home page says it in a sentence: "Kuopiorock juhlitaan seuraavan kerran 29.–31.7.2027." The date for
// phones on /ohjelma/ has to agree. The names come from the labels of the buttons "add to my favourites".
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
const plainText = (source) =>
  decode(source.replace(/<(script|style|noscript)\b[^]*?<\/\1>/g, " ").replace(/<[^>]*>/g, " "));
const plain = ({ body }) => plainText(body);

/** The days in a text, with the words before them as the quote. */
function readDates(text, words) {
  const line = new RegExp(
    `${words}(\\d{1,2})\\. ?[–-] ?(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4})`,
    "u",
  ).exec(text);
  if (!line) return;
  const [excerpt, first, last, month, year] = line;
  const date = (day) => [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-");
  return { excerpt, startDate: date(first), endDate: date(last) };
}

/** Cut a remark in brackets at the end, but keep one that names a tribute as a part of the name. */
function cleanName(name) {
  const [, act, remark] = /^(.+?) ([([][^()[\]]*[)\]])$/.exec(name) ?? [];
  if (!act) return name;
  return TRIBUTE.test(remark) ? `${cleanName(act)} ${remark}` : cleanName(act);
}

// The points in "29. heinäkuuta" and "29.–31.7." end no sentence.
const SENTENCE_END = /[!?]|(?<!\d)\.|\.(?=\s+\p{Lu})/u;
const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];

function isPlaceholder(name) {
  const words = wordsOf(name);
  return words.some((word) => OPEN.test(word)) || words.every((word) => FILLER.test(word));
}

/** The texts for readers, and those for search engines and screen readers. */
const readTexts = (page) => [
  plain(page),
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
  const [home, programme] = documents;
  const paragraphs = home.body.match(/<p\b[^>]*>[^]*?<\/p>/g) ?? [];
  const sentence = readDates(plainText(paragraphs.join(" ")), "Kuopiorock [^.!?]*?");
  const [phone] = /<div class="festival-date-mobile">[^<]*/.exec(programme.body) ?? [""];
  const repeated = readDates(plainText(phone), "^");
  if (
    !sentence ||
    sentence.startDate !== repeated?.startDate ||
    sentence.endDate !== repeated.endDate
  )
    return { status: "withheld" };
  const year = Number(sentence.startDate.slice(0, 4));
  const labels = [...programme.body.matchAll(/ aria-label="Lisää suosikkilistaasi ([^"]*)"/g)];
  const names = labels.map(([, label]) => cleanName(decode(label)));
  const lineup = [...new Set(names)].filter((name) => !isPlaceholder(name));
  const claim = ({ stepId: role }, field, value, excerpt) => ({ field, value, role, excerpt });
  return {
    status: "confirmed",
    editionYear: year,
    documents: documents.map(({ stepId: role, url, observedAt }) => ({ role, url, observedAt })),
    requiredFields: ["startDate", "endDate", "status", "lineup"],
    editionInterval: { startDate: sentence.startDate, endDate: sentence.endDate },
    artistListMode: "additive",
    lineupScope: "announcement",
    warnings: readWarnings(documents, programme, year),
    claims: [
      claim(home, "startDate", sentence.startDate, sentence.excerpt),
      claim(home, "endDate", sentence.endDate, sentence.excerpt),
      claim(programme, "startDate", repeated.startDate, repeated.excerpt),
      claim(programme, "endDate", repeated.endDate, repeated.excerpt),
      claim(programme, "status", "partial", repeated.excerpt),
      // A quote has at most 2,000 characters.
      claim(programme, "lineup", lineup, lineup.join(", ").slice(0, 1000)),
    ],
  };
}
