import type { Metadata } from "next";
import Link from "next/link";
import { CHAPTERS, PARTS, QUESTION_TO_STRUCTURE, ROADMAP } from "@/lib/chapters";
import { CORPUS } from "@/lib/engine/corpus";
import { HomePipelineViz } from "@/components/home-pipeline-viz";
import { PointIndexRangeViz, PostingsIntersectViz, Reveal, Spotlight, TokenStreamViz, TriePruningViz } from "@/components/motion";

export const metadata: Metadata = {
  title: "All chapters",
  description: "Forty-three chapters on building a search engine, each with a working lab.",
};

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII"];

function chapterHref(number: number): string {
  return `/ch/${CHAPTERS.find((c) => c.number === number)?.slug ?? ""}`;
}

// Part color accent (used for left border of part cards)
const PART_ACCENT: Record<number, string> = {
  1: "var(--vis-index)",
  2: "var(--vis-index)",
  3: "var(--vis-query)",
  4: "var(--vis-query)",
  5: "var(--vis-query)",
  6: "var(--vis-index)",
  7: "var(--vis-index)",
  8: "var(--vis-neutral)",
  9: "var(--vis-neutral)",
  10: "var(--vis-neutral)",
  11: "var(--vis-neutral)",
  12: "var(--vis-neutral)",
  13: "var(--vis-neutral)",
};

export default function BookPage() {
  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-8 lg:py-12">
      <header className="mb-12">
        <h1 className="book-h1">Open the hood</h1>
        <p className="mt-4 max-w-[62ch] text-[17px] leading-relaxed text-muted">
          The <Link href="/" className="underline underline-offset-4">game</Link> gives you the idea. These {CHAPTERS.length} chapters
          give you the machine: every structure is implemented here in TypeScript and runs in your browser over {CORPUS.length} real
          documents. Nothing is a recorded result, so change a slider and the arithmetic changes with it.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/ch/what-a-search-engine-does" className="g-btn go">Start at chapter 1</Link>
          <Link href="/playground" className="g-btn">Open the playground</Link>
        </div>
      </header>

      <section className="mb-14">
        <h2 className="book-h2">The whole pipeline</h2>
        <p className="mb-5 max-w-[62ch] text-[15px] leading-relaxed text-muted">
          A search engine builds structures that make retrieval fast, then uses them to find and rank documents. Pick any stage to jump to its chapter.
        </p>
        <HomePipelineViz chapters={CHAPTERS} />
      </section>

      <section className="mb-14">
        <h2 className="book-h2">Four ideas in motion</h2>
        <p className="mb-5 max-w-[62ch] text-[15px] leading-relaxed text-muted">
          Each of these runs the real algorithm, step by step.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Reveal delay={0}>
            <Spotlight className="h-full rounded-xl">
              <figure className="flex h-full flex-col">
                <figcaption className="mb-2 flex items-baseline justify-between text-[13px] font-semibold text-muted">
                  <span>Text to terms</span>
                  <span>ch 03</span>
                </figcaption>
                <div className="flex-1">
                  <TokenStreamViz />
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  <strong>Text to Terms:</strong> Step-by-step tokenization, delimiter expansion, case folding,
                  and stemming before tokens reach inverted index postings.
                </p>
              </figure>
            </Spotlight>
          </Reveal>

          <Reveal delay={100}>
            <Spotlight className="h-full rounded-xl" color="var(--vis-index)">
              <figure className="flex h-full flex-col">
                <figcaption className="mb-2 flex items-baseline justify-between text-[13px] font-semibold text-muted">
                  <span>Two lists, one answer</span>
                  <span>ch 04 · ch 08</span>
                </figcaption>
                <div className="flex-1">
                  <PostingsIntersectViz />
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  <strong>DocId Lockstep & Scoring:</strong> Multi-term AND queries advance iterators across sorted
                  posting lists and calculate live BM25 saturation scores.
                </p>
              </figure>
            </Spotlight>
          </Reveal>

          <Reveal delay={180}>
            <Spotlight className="h-full rounded-xl" color="var(--vis-query)">
              <figure className="flex h-full flex-col">
                <figcaption className="mb-2 flex items-baseline justify-between text-[13px] font-semibold text-muted">
                  <span>Closing dead branches</span>
                  <span>ch 14 · ch 15</span>
                </figcaption>
                <div className="flex-1">
                  <TriePruningViz />
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  <strong>Fuzzy Search Without Scanning:</strong> The Levenshtein DFA walks the trie and prunes entire
                  subtrees the moment edit distance exceeds the max threshold (d &gt; 2).
                </p>
              </figure>
            </Spotlight>
          </Reveal>

          <Reveal delay={260}>
            <Spotlight className="h-full rounded-xl" color="var(--vis-neutral)">
              <figure className="flex h-full flex-col">
                <figcaption className="mb-2 flex items-baseline justify-between text-[13px] font-semibold text-muted">
                  <span>Finding a range</span>
                  <span>ch 20 · ch 22</span>
                </figcaption>
                <div className="flex-1">
                  <PointIndexRangeViz />
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  <strong>Fast Numeric Retrieval:</strong> Numbers and dates use 1D/2D spatial trees instead of text
                  terms, isolating target doc ranges in O(log N) time.
                </p>
              </figure>
            </Spotlight>
          </Reveal>
        </div>
      </section>

      <section className="mb-14">
        <h2 className="book-h2">There is not one search data structure</h2>
        <p className="mb-5 max-w-[62ch] text-[15px] leading-relaxed text-muted">
          Different questions need different structures. This table is the spine of the whole book.
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {QUESTION_TO_STRUCTURE.map((row, i) => {
            // Assign tone based on chapter range
            const tone =
              row.chapter <= 7
                ? "index"
                : row.chapter <= 15
                  ? "query"
                  : "neutral";
            const borderColor = {
              index:   "var(--vis-index)",
              query:   "var(--vis-query)",
              neutral: "var(--border-strong)",
            }[tone];
            const bgColor = {
              index:   "var(--vis-index-soft)",
              query:   "var(--vis-query-soft)",
              neutral: "var(--bg-sunken)",
            }[tone];
            const textColor = {
              index:   "var(--vis-index-text)",
              query:   "var(--vis-query-text)",
              neutral: "var(--text-muted)",
            }[tone];
            return (
              <Spotlight key={row.question} className="rounded-r-xl" color={borderColor}>
                <Link
                  href={chapterHref(row.chapter)}
                  className="fade-in group block h-full rounded-r-xl border border-edge py-3 pl-4 pr-3 transition-colors hover:border-edge-strong"
                  style={{
                    borderLeftColor: borderColor,
                    borderLeftWidth: 3,
                    background: bgColor,
                    animationDelay: `${i * 40}ms`,
                  }}
                >
                  <div className="text-[12.5px] text-ink">{row.question}</div>
                  <div className="mt-1 font-mono text-[11.5px] font-semibold" style={{ color: textColor }}>
                    {row.structure}
                  </div>
                  <div className="mt-1 font-mono text-[10.5px] opacity-60" style={{ color: textColor }}>
                    ch {row.chapter}
                  </div>
                </Link>
              </Spotlight>
            );
          })}
        </div>

      </section>

      <section className="mb-14">
        <h2 className="book-h2 mb-5">Thirteen parts, forty-three chapters</h2>
        <div className="space-y-5">
          {PARTS.map((part) => {
            const chapters = CHAPTERS.filter((c) => c.partNumber === part.number);
            const accent = PART_ACCENT[part.number] ?? "var(--border-strong)";
            return (
              <Reveal key={part.number} y={16}>
                <div
                  className="relative overflow-hidden rounded-xl border border-edge bg-raised p-4"
                  style={{ borderLeftColor: accent, borderLeftWidth: 3 }}
                >
                <div className="relative">
                <div className="mb-1 flex flex-wrap items-baseline gap-2">
                  <span
                    className="font-mono text-[12px] font-bold"
                    style={{ color: accent === "var(--vis-index)" ? "var(--vis-index-text)" : accent === "var(--vis-query)" ? "var(--vis-query-text)" : "var(--text-faint)" }}
                  >
                    {ROMAN[part.number]}
                  </span>
                  <h3 className="text-[15px] font-semibold tracking-tight text-ink">{part.title}</h3>
                  <span className="ml-auto font-mono text-[11px] text-faint">
                    {chapters.length} chapter{chapters.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <p className="mb-3 max-w-[76ch] text-[12.5px] leading-relaxed text-muted">{part.blurb}</p>
                <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                  {chapters.map((chapter) => (
                    <Link
                      key={chapter.slug}
                      href={`/ch/${chapter.slug}`}
                      className="group rounded-lg border border-edge bg-bg px-3 py-2 transition-colors hover:border-edge-strong"
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-[11px] tabular-nums text-faint">{chapter.number}</span>
                        <span className="text-[12.5px] font-medium leading-snug text-ink">{chapter.title}</span>
                      </div>
                      <div className="mt-0.5 pl-6 font-mono text-[11px] leading-snug" style={{ color: accent, opacity: 0.8 }}>
                        {chapter.structure}
                      </div>
                        </Link>
                      ))}
                    </div>
                </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="mb-14">
        <h2 className="book-h2">Fifteen stages, one replacement each</h2>
        <p className="mb-5 max-w-[62ch] text-[15px] leading-relaxed text-muted">
          Do not skip a stage because you already know the name of the final structure. Meet the problem first.
        </p>
        <Reveal y={14}>
        <div className="scroll-x relative rounded-xl border border-edge">
          <table className="w-full min-w-max border-collapse">
            <thead>
              <tr className="border-b border-edge bg-sunken">
                <th className="px-3 py-2 text-left text-[10.5px] font-medium uppercase tracking-wider text-faint">Stage</th>
                <th className="px-3 py-2 text-left text-[10.5px] font-medium uppercase tracking-wider text-faint">Build</th>
                <th className="px-3 py-2 text-left text-[10.5px] font-medium uppercase tracking-wider text-faint">Replace later with</th>
                <th className="px-3 py-2 text-right text-[10.5px] font-medium uppercase tracking-wider text-faint">Chapter</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {ROADMAP.map((row) => (
                <tr key={row.stage} className="hover:bg-sunken/60">
                  <td className="px-3 py-1.5 font-mono text-[12px] text-faint">{row.stage}</td>
                  <td className="px-3 py-1.5 font-mono text-[12.5px] text-ink">{row.build}</td>
                  <td className="px-3 py-1.5 font-mono text-[12.5px]" style={{ color: "var(--vis-index-text)" }}>{row.replaceWith}</td>
                  <td className="px-3 py-1.5 text-right">
                    <Link href={chapterHref(row.chapter)} className="text-[12px] text-muted underline underline-offset-2 hover:text-ink">
                      {row.chapter}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </Reveal>
      </section>
    </div>
  );
}
