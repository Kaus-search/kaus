/** The game's table of contents: every level, the wagon it earns, and what it teaches. */

export type ActId = "find" | "rank" | "forgive" | "survive";

export interface Act { id: ActId; name: string; line: string }

export const ACTS: Act[] = [
  { id: "find", name: "Find it", line: "Someone asks for a thing. Know where it is without looking everywhere." },
  { id: "rank", name: "Rank it", line: "Many pages match. Put the best one on top." },
  { id: "forgive", name: "Forgive it", line: "People misspell things and ask for places nearby. Help them anyway." },
  { id: "survive", name: "Keep it running", line: "New pages arrive, the power fails, machines break. Lose nothing." },
];

export type Cargo =
  | "engine" | "blade" | "drawers" | "switch" | "scales" | "star" | "clock"
  | "brush" | "tree" | "map" | "crates" | "safe" | "twins";

/** The same search before and after the level, as a visitor would see it. */
export interface Moment { q: string; before: string; after: string }

export interface Level {
  number: number;
  slug: string;
  act: ActId;
  title: string;
  wagon: string;
  cargo: Cargo;
  /** One line that makes someone want to press play. */
  hook: string;
  /** What the player is asked to do, for someone who has never heard of any of this. */
  goal: string;
  moment: Moment;
  /** Shown after winning: what they just worked out, without a single technical word. */
  built: string[];
  /** The name an engineer would use for it. */
  term: string;
  /** How Lucene, and so Elasticsearch and OpenSearch, does it. */
  real: string;
  /** How Wagon does it. Checked against its documentation. */
  wagonNote: string;
  chapters: string[];
}

export const LEVELS: Level[] = [
  {
    number: 1, slug: "open-every-crate", act: "find", title: "Open every crate", wagon: "The engine", cargo: "engine",
    hook: "Find the lanterns. The only way is to look in every box.",
    goal: "A customer wants a lantern. Count the crates that have one inside.",
    moment: { q: "lantern", before: "Still looking. Opening every page, one by one…", after: "3 results, found with one look." },
    built: [
      "Looking in every box is slow, and you can never stop early, because the last box might have one too.",
      "So you wrote a card: “lantern: crates 2, 5 and 11”. A search engine does the same with web pages. It reads them all once, ahead of time, and writes a card for every word.",
    ],
    term: "Full scan and index lookup",
    real: "Lucene writes these cards when a document arrives, so a search touches only the words you typed, not the documents you have.",
    wagonNote: "Wagon builds its index as documents come in, using the Rust library Tantivy.",
    chapters: ["what-a-search-engine-does", "documents-fields-types"],
  },
  {
    number: 2, slug: "cut-the-words", act: "find", title: "Cut the words", wagon: "The cutting car", cargo: "blade",
    hook: "To a computer, “Café” and “cafe” are two different words. Fix that.",
    goal: "Cut a sentence into words. Then make the customer’s words match the words on the page.",
    moment: { q: "cafe", before: "No results. The page says “Café”.", after: "The Café Car" },
    built: [
      "A computer compares letter by letter, so RED and red look like two different words to it. Your machines tidied both sides until they looked the same.",
      "The trick is to tidy the search and the page in the same way, and to change as little as you can.",
    ],
    term: "The analyzer: tokenizer and filters",
    real: "Lucene calls this the analysis chain. The machine that cuts endings here is the Porter stemmer, written in 1979.",
    wagonNote: "Wagon ships six built-in analyzers, with word cutting that keeps Indic scripts whole.",
    chapters: ["tokenization-normalization-stemming", "text-vs-keyword"],
  },
  {
    number: 3, slug: "fill-the-drawers", act: "find", title: "Fill the drawers", wagon: "The drawer car", cargo: "drawers",
    hook: "Sort ten words. Then answer questions without opening a parcel.",
    goal: "Put each word in the drawer with the same name. Then answer three questions just by reading the drawers.",
    moment: { q: "blue boat", before: "Which pages say both? Reading them all again…", after: "Parcels 2 and 4 say both." },
    built: [
      "Before, you had to open a parcel to see its words. Now you open a word and see its parcels.",
      "That flip is the heart of every search engine. One drawer for each word, and in the drawer, the list of pages that use it.",
    ],
    term: "The inverted index and its postings",
    real: "Each drawer is a postings list. Lucene also stores where in the text each word sits, which is how it can match an exact phrase.",
    wagonNote: "Wagon’s phrase search reads those stored positions, and can allow a gap between the words.",
    chapters: ["inverted-index", "postings-positions", "phrase-prefix-wildcard-regex"],
  },
  {
    number: 4, slug: "two-rails", act: "find", title: "Two rails, one stop", wagon: "The switch car", cargo: "switch",
    hook: "Two lists of numbers. Find where they meet in the fewest moves.",
    goal: "The numbers are parcels. Find the parcels that are on both lists.",
    moment: { q: "train whistle", before: "Comparing every page with every other page…", after: "2 pages have both words." },
    built: [
      "Both lists run from small to big. So whoever is behind can move ahead, and nothing gets missed.",
      "When one word is rare, you can leap over most of the long list. That is why adding a word to your search does not make it slow.",
    ],
    term: "Leapfrog intersection with skipping",
    real: "Lucene calls the jump advance(), and stores skip data beside long lists so that a jump does not read what it passes.",
    wagonNote: "In Wagon, a match query with the operator “and” runs this way.",
    chapters: ["query-execution", "match-term-bool-range"],
  },
  {
    number: 5, slug: "rare-words", act: "rank", title: "The word that matters", wagon: "The weighing car", cargo: "scales",
    hook: "You may use two words. Which two find the right parcel?",
    goal: "Only one parcel has the red outline. Pick two of its words so that no other parcel stays lit.",
    moment: { q: "the train whistle", before: "16 results. They all say “the”.", after: "The whistle comes first, because few pages say it." },
    built: [
      "Every parcel says “the”, so it tells you nothing. Only three say “whistle”, so it tells you a lot.",
      "Search engines give rare words more weight. That is why you can type a whole question and the little words do no harm.",
    ],
    term: "Inverse document frequency (IDF)",
    real: "Lucene computes ln(1 + (N − n + 0.5) / (n + 0.5)), where N is all documents and n is those with the word.",
    wagonNote: "Wagon sums these counts across all its shards, so a word weighs the same wherever a document lives.",
    chapters: ["ranking", "unknown-words"],
  },
  {
    number: 6, slug: "tune-the-judge", act: "rank", title: "Beat the cheat", wagon: "The judge’s car", cargo: "star",
    hook: "A page says “train” forty times to win. Stop it.",
    goal: "Slide the two dials until the most helpful page is on top.",
    moment: { q: "train tickets", before: "TRAIN TRAIN TRAIN", after: "How to buy train tickets" },
    built: [
      "One dial stops cheats: saying a word forty times is hardly better than saying it a few times. The other is fair to short pages: a very long page has almost every word in it by accident.",
      "Those two dials and the rare words from the last level decide the order in most of the search boxes you use.",
    ],
    term: "BM25",
    real: "It dates from 1990s London research and is still the default in Lucene, Elasticsearch and OpenSearch, with k1 = 1.2 and b = 0.75.",
    wagonNote: "Wagon starts from BM25 too, and can mix in live numbers such as likes without reindexing.",
    chapters: ["bm25", "scripted-scoring"],
  },
  {
    number: 7, slug: "score-or-skip", act: "rank", title: "Open it or not?", wagon: "The express car", cargo: "clock",
    hook: "You only need the best three. How many crates can you leave shut?",
    goal: "Find the three most valuable crates. Open a crate only if it could still make the top three.",
    moment: { q: "best picnic spot", before: "Checking every page before showing you three…", after: "Your top 3. Most pages were never opened." },
    built: [
      "Each label told you the most a crate could be worth. Once you had three good ones, you could wave past any crate that could not beat them.",
      "You got exactly the same top three as if you had opened them all. That is the rule for every shortcut in search: faster is fine, different is not.",
    ],
    term: "Top-K search with WAND",
    real: "Lucene stores these promises for blocks of 128 documents at a time and skips whole blocks. The idea is called Block-Max WAND.",
    wagonNote: "Wagon sits on Tantivy, which uses the same block-by-block promises for its top results.",
    chapters: ["query-planning", "caching", "concurrency"],
  },
  {
    number: 8, slug: "fix-the-sign", act: "forgive", title: "Fix the sign", wagon: "The sign painter’s car", cargo: "brush",
    hook: "Three misspelled signs. Repair each with as little paint as possible.",
    goal: "Change, add or remove letters until the sign is right. Use as few strokes as you can.",
    moment: { q: "serch", before: "No results for “serch”.", after: "Showing results for “search”." },
    built: [
      "You measured how wrong a word is by counting the strokes it takes to fix it. “Serch” is one stroke from “search”, so that is probably what the person meant.",
      "Allowing one or two strokes catches most typing slips. Allow more, and wrong words sneak in.",
    ],
    term: "Levenshtein edit distance",
    real: "Lucene stops at two edits. It can also count swapping two neighbouring letters as a single edit, because that is such a common slip.",
    wagonNote: "By default Wagon allows no edits in short words and more as words get longer, up to two.",
    chapters: ["edit-distance", "levenshtein-automata"],
  },
  {
    number: 9, slug: "close-dead-tracks", act: "forgive", title: "Close dead tracks", wagon: "The junction car", cargo: "tree",
    hook: "Ten words share one tree. Close whole branches with a single tap.",
    goal: "Someone typed “trin”. Close the branches that lead to words they cannot have meant.",
    moment: { q: "trin", before: "Comparing with every word there is…", after: "Did you mean train, trip, grin or tin?" },
    built: [
      "Words that start the same share the same track. Close one gate, and every word behind it is ruled out at once.",
      "That is how a search engine can guess what you meant from a million words while you are still typing.",
    ],
    term: "A trie walked by a Levenshtein automaton",
    real: "Lucene squeezes the tree further by sharing endings as well as beginnings. The result is called an FST.",
    wagonNote: "Wagon uses the same pairing: a compact word tree, walked by an automaton that allows up to two edits.",
    chapters: ["tries", "candidate-terms-expansion", "finite-state-machines", "fsts", "blocktree"],
  },
  {
    number: 10, slug: "search-the-map", act: "forgive", title: "Search the map", wagon: "The map car", cargo: "map",
    hook: "Thirty-two stations, one white frame. Check as few as you can.",
    goal: "Which stations are inside the white frame? Decide for a whole box at a time.",
    moment: { q: "stations near me", before: "Measuring the way to every station on Earth…", after: "Stations in this part of the map." },
    built: [
      "You did not check every station. You asked about a whole box first: all inside, all outside, or partly.",
      "Only the boxes on the edge needed a closer look. The same trick finds shoes between 20 and 40 dollars, or photos from last week.",
    ],
    term: "The BKD tree",
    real: "Lucene uses this for numbers, dates and locations, with up to 512 points in each of the smallest boxes.",
    wagonNote: "Wagon takes another road for numbers: it keeps them in columns and scans those quickly.",
    chapters: ["points-range-indexing", "kd-trees", "bkd-trees"],
  },
  {
    number: 11, slug: "merge-yard", act: "survive", title: "The crowded yard", wagon: "The coupling car", cargo: "crates",
    hook: "Only four stacks fit in the yard, and another is always coming.",
    goal: "Twelve deliveries are coming, one crate each. Keep at most four stacks, and move as few crates as you can.",
    moment: { q: "news from today", before: "Searching through hundreds of tiny piles…", after: "Four tidy stacks, searched in a moment." },
    built: [
      "New pages arrive all day. It is quickest to put each batch in its own small stack. But too many stacks make every search slow, so you join them up now and then.",
      "You found the cheap way: join small stacks with small stacks, and leave the big ones alone.",
    ],
    term: "Immutable segments and tiered merging",
    real: "Lucene’s TieredMergePolicy does this. Deleted documents are only crossed out, and really disappear at the next merge.",
    wagonNote: "Wagon’s text index is made of segments like these. Its live counters are kept apart, so changing one rewrites nothing.",
    chapters: ["segments", "byte-level-formats", "compression-checksums", "mmap-page-cache", "performance-engineering"],
  },
  {
    number: 12, slug: "beat-the-storm", act: "survive", title: "Beat the storm", wagon: "The strongbox car", cargo: "safe",
    hook: "Lightning clears the shelves. Will your parcels survive?",
    goal: "Visitors can only find what is on the shelf. Storms destroy everything that is not in the strongbox. Spend your coal wisely.",
    moment: { q: "my new parcel", before: "No results. It has only just arrived.", after: "Found it. And no storm can take it." },
    built: [
      "Being easy to find and being safe are two different things. The shelf is quick but fragile. The strongbox is safe but costly.",
      "The log book was the clever way out: jot down each parcel as it arrives, and after a storm, read your notes. Computers do exactly this in case the power goes.",
    ],
    term: "Refresh, flush and the write-ahead log",
    real: "OpenSearch refreshes about once a second by default, and calls its log book the translog.",
    wagonNote: "Wagon keeps a write-ahead log with a checksum on every record, and lets you choose how often it is forced to disk.",
    chapters: ["refresh-flush-commit", "recovery-replication"],
  },
  {
    number: 13, slug: "spare-engines", act: "survive", title: "Lose an engine, lose nothing", wagon: "The twin car", cargo: "twins",
    hook: "One of these engines is about to break. Load them so nobody notices.",
    goal: "Load two copies of every part onto the engines. Then we break the engines, one at a time.",
    moment: { q: "anything at all", before: "Sorry, the machine is broken.", after: "Here you go. The spare machine answered." },
    built: [
      "One machine is too small for everything, so the work is split into parts. And one copy is never enough, so each part gets a spare on another machine.",
      "The spares are not lazy, either. They answer searches too, so being safe also makes you faster.",
    ],
    term: "Shards, replicas and allocation awareness",
    real: "OpenSearch never puts two copies of a shard on one machine, and can be told about racks and zones, the towns in this level.",
    wagonNote: "Wagon supports sharding and replication, and has a Kubernetes operator to run them.",
    chapters: ["shards", "replicas", "distributed-query-fetch", "routing-rescoring", "cluster-management", "capacity-planning", "observability", "implementation-roadmap", "testing-strategy", "book-to-opensearch"],
  },
];

export const levelBySlug = (slug: string) => LEVELS.find((l) => l.slug === slug);
export const levelForChapter = (slug: string) => LEVELS.find((l) => l.chapters.includes(slug));
export const levelsIn = (act: ActId) => LEVELS.filter((l) => l.act === act);

export const WAGON_URL = "https://github.com/wagonse/wagon";
export const BOOK_REPO_URL = "https://github.com/wagonse/search-engines-book";
