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
            <p>Thirteen small puzzles teach you how search really works. Each one you solve adds a wagon to your train, and the finished train can search.</p>
            <div className="acts"><StartButton /><span>About three minutes a level. No sign-up.</span></div>
          </div>
        </section>
        <LevelMap />
        <section className="g-final band">
          <div className="head"><h2>Full steam</h2><p>Type anything and watch your own train answer, wagon by wagon. You can take it out early, but it is more fun once you know what each wagon does.</p></div>
          <MyTrain />
          <Link href="/play/full-steam" className="g-btn big">Go to the finale</Link>
        </section>
        <section className="g-deeper band">
          <div className="head"><h2>Then open the hood</h2><p>The game gives you the idea. The book gives you the machine: a complete search engine in TypeScript, with every number on the page computed as you read.</p></div>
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
