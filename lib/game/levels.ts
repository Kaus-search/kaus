/** The game's table of contents: every level, the wagon it earns, and what it teaches. */

export type ActId = "find" | "rank" | "forgive" | "survive";

export interface Act { id: ActId; name: string; line: string }

export const ACTS: Act[] = [
  { id: "find", name: "Find it", line: "Stop opening every box. Build something that already knows where things are." },
  { id: "rank", name: "Rank it", line: "Forty pages match. Decide which one deserves to be first." },
  { id: "forgive", name: "Forgive it", line: "People mistype, and they ask about places and numbers. Cope with both." },
  { id: "survive", name: "Keep it running", line: "New documents, storms and broken machines. Lose nothing." },
];

export type Cargo =
  | "engine" | "blade" | "drawers" | "switch" | "scales" | "star" | "clock"
  | "brush" | "tree" | "map" | "crates" | "safe" | "twins";

export interface Level {
  number: number;
  slug: string;
  act: ActId;
  title: string;
  wagon: string;
  cargo: Cargo;
  /** One line that makes someone want to press play. */
  hook: string;
  /** What the player is asked to do. */
  goal: string;
  /** Shown after winning: what they just worked out for themselves. */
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
    goal: "Count the crates that hold a lantern. Open as many as you need, then give your answer.",
    built: [
      "Without an index you can never stop early. The last crate might be the one that matters, so every search costs as much as the whole warehouse.",
      "One card written in advance, “lantern: crates 2, 5 and 11”, turned twelve openings into one look. Writing those cards ahead of time is the whole idea of a search engine.",
    ],
    term: "Full scan and index lookup",
    real: "Lucene writes these cards when a document arrives, so a search touches only the words you typed, not the documents you have.",
    wagonNote: "Wagon builds its index as documents come in, using the Rust library Tantivy.",
    chapters: ["what-a-search-engine-does", "documents-fields-types"],
  },
  {
    number: 2, slug: "cut-the-words", act: "find", title: "Cut the words", wagon: "The cutting car", cargo: "blade",
    hook: "“Café” and “cafe” are different words to a computer. Fix that.",
    goal: "Cut a sentence into words, then choose the machines that make a search and a document agree.",
    built: [
      "A computer compares letters exactly, so RED, Red and red are three strangers. The cutting car turns text into plain, matching pieces called terms.",
      "The trick is to run the same machines on the document and on the search. If only one side goes through, they never meet. And every extra machine blurs a little meaning, so good engines use as few as they need.",
    ],
    term: "The analyzer: tokenizer and filters",
    real: "Lucene calls this the analysis chain. The machine that cuts endings here is the Porter stemmer, written in 1979.",
    wagonNote: "Wagon ships six built-in analyzers, with word cutting that keeps Indic scripts whole.",
    chapters: ["tokenization-normalization-stemming", "text-vs-keyword"],
  },
  {
    number: 3, slug: "fill-the-drawers", act: "find", title: "Fill the drawers", wagon: "The drawer car", cargo: "drawers",
    hook: "Sort ten words, then answer questions without opening a parcel.",
    goal: "File each word in its drawer. Then answer three questions from the drawers alone.",
    built: [
      "You turned the collection inside out. Parcels used to list their words. Now each word lists its parcels, which is why it is called an inverted index.",
      "You also kept a count. Knowing that parcel 3 says “red” twice costs almost nothing to store, and it is what makes ranking possible later.",
    ],
    term: "The inverted index and its postings",
    real: "Each drawer is a postings list. Lucene also stores where in the text each word sits, which is how it can match an exact phrase.",
    wagonNote: "Wagon’s phrase search reads those stored positions, and can allow a gap between the words.",
    chapters: ["inverted-index", "postings-positions", "phrase-prefix-wildcard-regex"],
  },
  {
    number: 4, slug: "two-rails", act: "find", title: "Two rails, one stop", wagon: "The switch car", cargo: "switch",
    hook: "Two lists, two fingers. Find where they meet in the fewest moves.",
    goal: "Collect every number that is on both rails. Only move a train when it is behind.",
    built: [
      "Because both lists are sorted, the train that is behind can move without missing anything. You never compared every number with every other number.",
      "Then you learned to jump. The rare word leads and the common word leaps to catch up, so searching for “the whistle” costs about as much as “whistle”.",
    ],
    term: "Leapfrog intersection with skipping",
    real: "Lucene calls the jump advance(), and stores skip data beside long lists so that a jump does not read what it passes.",
    wagonNote: "In Wagon, a match query with the operator “and” runs this way.",
    chapters: ["query-execution", "match-term-bool-range"],
  },
  {
    number: 5, slug: "rare-words", act: "rank", title: "The word that matters", wagon: "The weighing car", cargo: "scales",
    hook: "You may use two words. Which two find the right parcel?",
    goal: "Pick two words that leave only the marked parcel lit.",
    built: [
      "“The” is on every parcel, so it tells you nothing. “Whistle” is on three, so it does nearly all the work. A word is worth more the fewer places it appears.",
      "That weight has a formula, and the scales on this wagon are using it. It is why you can type a whole question into a search box and the small words do no harm.",
    ],
    term: "Inverse document frequency (IDF)",
    real: "Lucene computes ln(1 + (N − n + 0.5) / (n + 0.5)), where N is all documents and n is those with the word.",
    wagonNote: "Wagon sums these counts across all its shards, so a word weighs the same wherever a document lives.",
    chapters: ["ranking", "unknown-words"],
  },
  {
    number: 6, slug: "tune-the-judge", act: "rank", title: "Beat the word stuffer", wagon: "The judge’s car", cargo: "star",
    hook: "A page says “train” forty times to win. Turn two dials and stop it.",
    goal: "Turn the dials until the pages stand in the right order.",
    built: [
      "The first dial, k1, makes repeats fade: the second mention helps, the fortieth barely counts. The second dial, b, asks how long the page is, because long pages collect words by accident.",
      "Those two dials and the rare-word weight from the last level are the entire formula that ranks most of the world’s search boxes.",
    ],
    term: "BM25",
    real: "It dates from 1990s London research and is still the default in Lucene, Elasticsearch and OpenSearch, with k1 = 1.2 and b = 0.75.",
    wagonNote: "Wagon starts from BM25 too, and can mix in live numbers such as likes without reindexing.",
    chapters: ["bm25", "scripted-scoring"],
  },
  {
    number: 7, slug: "score-or-skip", act: "rank", title: "Score or skip", wagon: "The express car", cargo: "clock",
    hook: "You only need the best three. How many crates can you refuse to open?",
    goal: "Fill the shelf with the three best crates. Open one only if it could still win a place.",
    built: [
      "Each crate’s label was a promise: never more than this. Once the shelf is full, any crate that promises less than your third place can be waved past unopened.",
      "The answer is exactly the same as if you had opened them all. That is the rule for every shortcut in a search engine: it may be faster, it may never be different.",
    ],
    term: "Top-K search with WAND",
    real: "Lucene stores these promises for blocks of 128 documents at a time and skips whole blocks. The idea is called Block-Max WAND.",
    wagonNote: "Wagon sits on Tantivy, which uses the same block-by-block promises for its top results.",
    chapters: ["query-planning", "caching", "concurrency"],
  },
  {
    number: 8, slug: "fix-the-sign", act: "forgive", title: "Fix the sign", wagon: "The sign painter’s car", cargo: "brush",
    hook: "Three misspelled signs. Repair each with as little paint as possible.",
    goal: "Change, add or remove letters until each sign is right. Fewer strokes is better.",
    built: [
      "You measured how wrong a word is by counting the strokes to repair it. That count is called edit distance, and it is how a computer knows that “serch” is near “search” and far from “supper”.",
      "Allowing one or two strokes catches most typing mistakes. Allowing more lets in strangers, as you saw with “trane”.",
    ],
    term: "Levenshtein edit distance",
    real: "Lucene stops at two edits. It can also count swapping two neighbouring letters as a single edit, because that is such a common slip.",
    wagonNote: "By default Wagon allows no edits in short words and more as words get longer, up to two.",
    chapters: ["edit-distance", "levenshtein-automata"],
  },
  {
    number: 9, slug: "close-dead-tracks", act: "forgive", title: "Close dead tracks", wagon: "The junction car", cargo: "tree",
    hook: "Ten words share one tree. Close whole branches with a single tap.",
    goal: "Someone typed “trin”. Close every branch that cannot reach a word within one mistake.",
    built: [
      "Words that start alike share the same track, so one closed gate rules out everything behind it. You never had to measure most of those words at all.",
      "With a million words in the dictionary, this is the difference between checking a million and walking a few hundred letters.",
    ],
    term: "A trie walked by a Levenshtein automaton",
    real: "Lucene squeezes the tree further by sharing endings as well as beginnings. The result is called an FST.",
    wagonNote: "Wagon uses the same pairing: a compact word tree, walked by an automaton that allows up to two edits.",
    chapters: ["tries", "candidate-terms-expansion", "finite-state-machines", "fsts", "blocktree"],
  },
  {
    number: 10, slug: "search-the-map", act: "forgive", title: "Search the map", wagon: "The map car", cargo: "map",
    hook: "Thirty-two stations, one rectangle. Decide by the box, not by the dot.",
    goal: "For each box, choose: take everything, skip everything, or open it and look closer.",
    built: [
      "Words live in drawers, but places and prices have neighbours. So you group nearby points in boxes and ask about the box first.",
      "A box fully inside is taken whole. A box fully outside is skipped whole. Only boxes on the border need opening, and there are never many of those.",
    ],
    term: "The BKD tree",
    real: "Lucene uses this for numbers, dates and locations, with up to 512 points in each of the smallest boxes.",
    wagonNote: "Wagon takes another road for numbers: it keeps them in columns and scans those quickly.",
    chapters: ["points-range-indexing", "kd-trees", "bkd-trees"],
  },
  {
    number: 11, slug: "merge-yard", act: "survive", title: "The merge yard", wagon: "The coupling car", cargo: "crates",
    hook: "Only four fit in the yard and another is always coming.",
    goal: "Take in twelve deliveries. Never leave more than four stacks standing, and rewrite as little as you can.",
    built: [
      "A search engine never edits its files. New documents go in a new small file, called a segment, and segments are merged later. Too many and every search slows down. Merge too eagerly and you rewrite the same documents again and again.",
      "The cheap way is to merge things of similar size and leave the big stacks alone.",
    ],
    term: "Immutable segments and tiered merging",
    real: "Lucene’s TieredMergePolicy does this. Deleted documents are only crossed out, and really disappear at the next merge.",
    wagonNote: "Wagon’s text index is made of segments like these. Its live counters are kept apart, so changing one rewrites nothing.",
    chapters: ["segments", "byte-level-formats", "compression-checksums", "mmap-page-cache", "performance-engineering"],
  },
  {
    number: 12, slug: "beat-the-storm", act: "survive", title: "Beat the storm", wagon: "The strongbox car", cargo: "safe",
    hook: "Lightning wipes the shelves. Is your parcel findable, or is it safe?",
    goal: "Spend your coal so that visitors find every parcel and the storm destroys none.",
    built: [
      "Findable and safe are different promises. Putting parcels on the shelf lets people find them. Only the strongbox survives a power cut, and it is expensive to open.",
      "The log book is the clever middle way: scribble each parcel down as it arrives, and after a crash read the book back. It is cheap enough to do every time.",
    ],
    term: "Refresh, flush and the write-ahead log",
    real: "OpenSearch refreshes about once a second by default, and calls its log book the translog.",
    wagonNote: "Wagon keeps a write-ahead log with a checksum on every record, and lets you choose how often it is forced to disk.",
    chapters: ["refresh-flush-commit", "recovery-replication"],
  },
  {
    number: 13, slug: "spare-engines", act: "survive", title: "Lose an engine, lose nothing", wagon: "The twin car", cargo: "twins",
    hook: "One of these engines is about to break. Load them so nobody notices.",
    goal: "Place the copies, then break every engine in turn and see what survives.",
    built: [
      "One machine cannot hold everything, so the index is split into shards. One copy is never enough, so each shard gets a replica. A replica beside its original is no protection at all.",
      "The spare copies are not idle either. They answer searches too, so the thing that keeps you safe also makes you faster.",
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

export const WAGON_URL = "https://github.com/wagondb/wagondb";
export const BOOK_REPO_URL = "https://github.com/wagondb/search-engines-book";
