import Link from "next/link";
import { notFound } from "next/navigation";
import { CHAPTERS, chapterBySlug, neighbours, PARTS } from "@/lib/chapters";
import { LabLoader } from "@/components/labs/loader";
import { PartMindMapPanelLoader } from "@/components/labs/part-mind-map-loader";
import type { ConceptStep } from "@/components/part-mind-map";
import { levelForChapter } from "@/lib/game/levels";

export function generateStaticParams() {
  return CHAPTERS.map((chapter) => ({ slug: chapter.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const chapter = chapterBySlug(slug);
  if (!chapter) return { title: "Not found" };
  return {
    title: `${chapter.number}. ${chapter.title}`,
    description: chapter.summary,
  };
}

/** Map a chapter to 3–4 concept steps for the flow strip */
function conceptSteps(partNumber: number): ConceptStep[] {
  if (partNumber === 1) return [
    { label: "Documents", sublabel: "raw input", tone: "index" },
    { label: "Analysis", sublabel: "char/token/stem", tone: "index" },
    { label: "Terms", sublabel: "what's indexed", tone: "index" },
    { label: "Retrieve", sublabel: "query hits", tone: "query" },
  ];
  if (partNumber === 2) return [
    { label: "Terms", tone: "index" },
    { label: "Inverted index", sublabel: "term→docs", tone: "index" },
    { label: "Postings", sublabel: "docId+freq+pos", tone: "index" },
    { label: "Query", tone: "query" },
  ];
  if (partNumber === 3) return [
    { label: "Candidates", tone: "query" },
    { label: "Scoring", sublabel: "BM25", tone: "query" },
    { label: "Top K", tone: "query" },
    { label: "Ranked results", tone: "query" },
  ];
  if (partNumber === 4) return [
    { label: "Field type", tone: "index" },
    { label: "Query type", tone: "query" },
    { label: "Match rules", tone: "query" },
  ];
  if (partNumber === 5) return [
    { label: "Edit distance", tone: "query" },
    { label: "Automaton", tone: "index" },
    { label: "Candidates", tone: "query" },
  ];
  if (partNumber === 6) return [
    { label: "Prefix trie", tone: "index" },
    { label: "FSM/FST", sublabel: "compressed", tone: "index" },
    { label: "Term lookup", tone: "query" },
  ];
  if (partNumber === 7) return [
    { label: "Numeric", tone: "index" },
    { label: "KD/BKD tree", sublabel: "spatial partition", tone: "index" },
    { label: "Range query", tone: "query" },
  ];
  if (partNumber === 8) return [
    { label: "Segment", sublabel: "immutable", tone: "index" },
    { label: "Byte format", tone: "index" },
    { label: "Page cache", tone: "neutral" },
  ];
  if (partNumber === 9) return [
    { label: "Query plan", tone: "query" },
    { label: "Cache", tone: "neutral" },
    { label: "Concurrency", tone: "neutral" },
  ];
  if (partNumber === 10) return [
    { label: "Shards", tone: "index" },
    { label: "Replicas", tone: "neutral" },
    { label: "Scatter-gather", tone: "query" },
  ];
  if (partNumber === 11) return [
    { label: "Refresh", tone: "index" },
    { label: "Flush", tone: "index" },
    { label: "Recovery", tone: "neutral" },
  ];
  if (partNumber === 12) return [
    { label: "Measure", tone: "neutral" },
    { label: "Capacity", tone: "neutral" },
    { label: "Observe", tone: "neutral" },
  ];
  return [
    { label: "Implement", tone: "index" },
    { label: "Test", tone: "neutral" },
    { label: "Ship", tone: "query" },
  ];
}

export default async function ChapterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const chapter = chapterBySlug(slug);
  if (!chapter) notFound();

  const part = PARTS.find((p) => p.number === chapter.partNumber)!;
  const { previous, next } = neighbours(slug);
  const steps = conceptSteps(chapter.partNumber);

  const level = levelForChapter(slug)!;

  return (
    <article className="mx-auto max-w-[1180px] px-4 py-6 lg:px-8 lg:py-8">
      <header className={`on-${level.act} act-${level.act} mb-6 rounded-2xl p-5 lg:p-8`}>
        <p className="text-[15px] font-medium">Part {chapter.partNumber}, {part.title}</p>
        <h1 className="book-h1 mt-2">{chapter.number}. {chapter.title}</h1>
        <p className="mt-3 max-w-[62ch] text-[17px] leading-relaxed">{chapter.summary}</p>
        <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <dl className="max-w-[70ch] text-[15px] leading-relaxed">
            <dt className="font-bold">{chapter.question}</dt>
            <dd>{chapter.structure}</dd>
            <dt className="mt-2 font-bold">In this lab</dt>
            <dd>{chapter.lab}</dd>
          </dl>
          <Link href={`/play/${level.slug}`} className="g-btn go">Play it first: {level.title}</Link>
        </div>
      </header>

      {/* Concept overview — collapsed by default; opens into flow strip + mind map */}
      <PartMindMapPanelLoader slug={slug} steps={steps} />

      <div className="mt-6">
        <LabLoader slug={chapter.slug} />
      </div>

      <nav className="mt-10 flex flex-wrap items-stretch justify-between gap-3 border-t border-edge pt-5">
        {previous ? (
          <Link
            href={`/ch/${previous.slug}`}
            className="group max-w-[46%] rounded-lg border border-edge bg-raised px-3 py-2 transition-colors hover:border-edge-strong"
          >
            <div className="text-[13px] text-faint">
              ← Chapter {previous.number}
            </div>
            <div className="mt-0.5 text-[13px] font-medium text-ink">{previous.title}</div>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`/ch/${next.slug}`}
            className="group max-w-[46%] rounded-lg border border-edge bg-raised px-3 py-2 text-right transition-colors hover:border-edge-strong"
          >
            <div className="text-[13px] text-faint">
              Chapter {next.number} →
            </div>
            <div className="mt-0.5 text-[13px] font-medium text-ink">{next.title}</div>
          </Link>
        ) : (
          <Link
            href="/tests"
            className="max-w-[46%] rounded-lg border border-edge bg-raised px-3 py-2 text-right transition-colors hover:border-edge-strong"
          >
            <div className="text-[13px] text-faint">Finish →</div>
            <div className="mt-0.5 text-[13px] font-medium text-ink">Run the differential tests</div>
          </Link>
        )}
      </nav>
    </article>
  );
}
