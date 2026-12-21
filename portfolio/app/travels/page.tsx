import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import SoundToggle from "../components/SoundToggle";
import TravelMap from "./TravelMap";
import styles from "./travels.module.css";

export const metadata: Metadata = {
  title: "Travels · Fauzaan",
  description:
    "Why Fauzaan travels, and twenty-four countries drawn as contour maps with the places he has been.",
};

/** A place the essay names. The map flies there when it reaches mid-screen. */
function Place({
  country,
  place,
  children,
}: {
  country: string;
  place?: string;
  children: string;
}) {
  return (
    <span className={styles.mention} data-country={country} data-place={place}>
      {children}
    </span>
  );
}

export default function TravelsPage() {
  return (
    <main className={styles.page}>
      <SiteHeader tools={<SoundToggle src="/audio/mos-twinkles.mp3" />} />
      <TravelMap
        intro={
          <div className={styles.copy}>
            <h1 className={styles.title}>Travel philosophy</h1>
            <p className={styles.line}>
              The activity is the excuse. Everything I didn’t plan for is
              the reason.
            </p>
            <a href="#why" className={styles.readCue}>
              Why I travel <span aria-hidden="true">↓</span>
            </a>
          </div>
        }
      >
        {/* The owner's essay, verbatim (spaced hyphens set as em dashes). */}
        <article id="why" className={styles.essay} aria-labelledby="why-title">
          <h2 id="why-title" className={styles.essayTitle}>
            Why I travel
          </h2>
          <p>
            As long as a trip gives me something different from my daily life,
            it has done its job. I travel to learn, and I come back from each
            place with something I couldn’t have picked up at home. My
            trips start with an excuse, usually a dive, a surf break or a hike.
            The excuse just gets me on the plane. What I bring back is
            everything I didn’t plan for, so I read as little as I can
            beforehand — like artificially engineering a surprise. The lower the
            bar, the more room there is to be surprised.
          </p>
          <p>
            Once I’m there, I try to live the way locals do, despite my
            limited time there. I pick up a few words, eat where they eat and
            get around the way they get around. In{" "}
            <Place country="egypt" place="Dahab">
              Dahab
            </Place>{" "}
            there were no cabs, and people got around by hitchhiking. A day that
            began with a canyon hike ended in a street football game I
            hadn’t planned on. I learn the most when I travel alone,
            because with no one to lean on, I end up talking to everyone. The
            people are what stay with me. Many I’ve met on my travels left
            the path laid out for them, and they seemed lighter for it. Travel
            keeps showing me what it looks like when someone takes control of
            their own life.
          </p>
          <p>
            I travel in two modes. Some trips ask something of me, like{" "}
            <Place country="jordan">Jordan</Place>, where I went with Humanity
            Matters as a photographer to watch aid for Gaza being received.
            Others let me slow down, like surfing in{" "}
            <Place country="philippines" place="Siargao">
              Siargao
            </Place>
            . I used to think these pulled against each other. Now I think I
            need both. The more I travel and read, paradoxes unveil themselves
            in remarkable ways — both in my own self, and in the world around me
            — systems, places, people and governments. On my first day in{" "}
            <Place country="egypt">Egypt</Place>, a stranger offered me his
            number in case I needed help, and shortly after, a taxi driver
            threatened to kidnap me over a tip. Every place holds contradictions
            like that; and there’s no need to resolve them; noticing them
            is half the point. Living with them is the other.
          </p>
          <a href="#top" className={styles.backToMap}>
            Back to the map <span aria-hidden="true">↑</span>
          </a>
        </article>
      </TravelMap>
    </main>
  );
}
