import type { Metadata } from "next";
import Link from "next/link";

const URL = "https://theproductarchitect.github.io/appshots/feature-graphic/";
const GOOGLE = "https://support.google.com/googleplay/android-developer/answer/9866151";
const title = "Google Play feature graphic: size and rules";
const description =
  "The Google Play feature graphic is 1024 × 500 pixels, with no transparency. What Google requires, what it recommends, and a free way to make one.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: URL },
  openGraph: { title, description, url: URL, images: ["/og-image.png"] },
};

const FAQ = [
  {
    q: "What size is the Google Play feature graphic?",
    a: "1024 × 500 pixels, as a JPEG or a 24-bit PNG. It can't have transparency (an alpha channel), even if nothing in the picture looks see-through.",
  },
  {
    q: "Do I need one?",
    a: "Yes. Google Play won't let you publish a store listing without it.",
  },
  {
    q: "Where does it appear?",
    a: "Behind the play button of your preview video, if you have one, and in places where Google Play shows apps in a large format, including ads.",
  },
  {
    q: "Where should the text and logo go?",
    a: "Near the centre. Google Play crops the edges in some places, so keep only background there.",
  },
  {
    q: "What should I leave out?",
    a: "Words about price, ranking or awards, such as “Free”, “New”, “Best” or “#1”, and store badges. Google also advises against pictures of devices, tiny details, a large copy of your app icon, and plain white, black or dark grey backgrounds. Google's help page lists these as strong recommendations, and says ignoring them can limit where it promotes your app.",
  },
  {
    q: "Can AppShots make one?",
    a: "Yes, for free and in your browser. Add an Android screenshot, a headline and a background, and the 1024 × 500 graphic comes with the other Google Play sizes. It puts your text on the left and your app in a phone frame on the right. If you want to follow Google's advice on devices and centring to the letter, use a design tool instead.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

const link = "underline underline-offset-2 hover:text-gray-900";

export default function FeatureGraphicPage() {
  return (
    <div className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="border-b border-gray-100 px-5 sm:px-8 py-4 max-w-3xl mx-auto">
        <Link href="/" className="text-sm font-bold text-gray-900 lowercase tracking-tight">
          ← appshots.
        </Link>
      </nav>
      <main className="max-w-3xl mx-auto px-5 sm:px-8 py-16 space-y-14">
        <section>
          <h1 className="text-4xl font-bold text-gray-900 tracking-tight mb-4">{title}</h1>
          <p className="text-lg text-gray-500 leading-relaxed">
            Checked against <a className={link} href={GOOGLE}>Google&apos;s page</a> on 31 December 2026.
          </p>
        </section>

        <section className="space-y-8">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <h2 className="text-lg font-bold text-gray-900 mb-2">{q}</h2>
              <p className="text-gray-600 leading-relaxed">{a}</p>
            </div>
          ))}
          <Link href="/" className="inline-block rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white">
            Make your graphic
          </Link>
          <p className="text-gray-600">
            Need the screenshots too? See <Link className={link} href="/sizes/">every App Store and Google Play size</Link>.
          </p>
        </section>
      </main>
    </div>
  );
}
