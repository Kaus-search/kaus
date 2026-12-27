import Link from "next/link";
import { Footer, TopBar } from "@/components/game/chrome";
import { LevelMap, Scene, StartButton } from "@/components/game/home";
import { MyTrain } from "@/components/game/train";
import { CHAPTERS } from "@/lib/chapters";

export default function Home() {
  return (
    <div className="g">
      <TopBar />
      <main>
        <section className="g-hero">
          <Scene />
          <div className="copy">
            <h1>Build a search engine. Then drive it.</h1>
            <p>You type a word, and the right page appears. How? Find out by playing thirteen small puzzles. You don’t need to know anything about computers.</p>
            <div className="acts"><StartButton /><span>About three minutes each. Free, no sign-up.</span></div>
          </div>
        </section>
        <LevelMap />
        <section className="g-final band">
          <div className="head"><h2>Full steam</h2><p>Each puzzle adds a wagon to your train. At the end, type anything and watch your own train find the answer.</p></div>
          <MyTrain />
          <Link href="/play/full-steam" className="g-btn big">Go to the finale</Link>
        </section>
        <section className="g-deeper band">
          <div className="head"><h2>Want to go deeper?</h2><p>This part is for people who write software: the same ideas as a complete, working search engine, with every number computed as you read.</p></div>
          <div className="links">
            <Link href="/book"><b>{CHAPTERS.length}</b><strong>chapters, each with a lab</strong><span>From a hash map to a cluster you can break.</span></Link>
            <Link href="/playground"><b>1</b><strong>playground</strong><span>See the plan and the arithmetic behind any query.</span></Link>
            <Link href="/tests"><b>2</b><strong>answers to everything</strong><span>Each fast method is checked against a slow, obvious one, live in your browser.</span></Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
