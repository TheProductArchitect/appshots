import type { Metadata } from "next";
import Link from "next/link";
import { DEVICE_LABELS, EXPORT_DIMENSIONS } from "@/lib/constants";

const URL = "https://theproductarchitect.github.io/appshots/sizes/";
const APPLE = "https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications";
const GOOGLE = "https://support.google.com/googleplay/android-developer/answer/9866151";
const title = "App Store and Google Play screenshot sizes";
const description =
  "Which App Store and Google Play screenshot sizes you need, in pixels, and a free tool that makes them in your browser.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: URL },
  openGraph: { title, description, url: URL, images: ["/og-image.png"] },
};

const FAQ = [
  {
    q: "What screenshot sizes does the App Store require?",
    a: "Apple requires at least one screenshot for the medium iPhone with Dynamic Island (1179 × 2556 or 1206 × 2622 pixels). It also asks for the 6.5-inch iPhone (1284 × 2778 or 1242 × 2688), unless you provide the large iPhone with Dynamic Island (1320 × 2868, 1290 × 2796 or 1260 × 2736). If your app runs on iPad, it also requires one for the 13-inch iPad (2064 × 2752 or 2048 × 2732).",
  },
  {
    q: "Do I need a screenshot for every iPhone size?",
    a: "No. If your app looks the same across sizes, App Store Connect scales your screenshots for the devices you skip.",
  },
  {
    q: "How many screenshots can I upload?",
    a: "The App Store allows up to 10 per device size. Google Play needs at least 2 to publish and allows up to 8 for phones.",
  },
  {
    q: "What size is the Google Play feature graphic?",
    a: "1024 × 500 pixels, as a JPEG or a 24-bit PNG without transparency. Google Play requires one.",
  },
  {
    q: "How can I make these sizes for free?",
    a: "AppShots takes your screenshots, adds a headline and background, and downloads the sizes as a ZIP. It is free, needs no account and runs in your browser, so nothing is uploaded.",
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

export default function SizesPage() {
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
            Checked against <a className={link} href={APPLE}>Apple&apos;s</a> and{" "}
            <a className={link} href={GOOGLE}>Google&apos;s</a> pages on 31 December 2026.
          </p>
        </section>

        <section className="space-y-8">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <h2 className="text-lg font-bold text-gray-900 mb-2">{q}</h2>
              <p className="text-gray-600 leading-relaxed">{a}</p>
            </div>
          ))}
          <p className="text-gray-600">
            More on the <Link className={link} href="/feature-graphic/">Google Play feature graphic</Link>.
          </p>
          <Link href="/" className="inline-block rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white">
            Make your screenshots
          </Link>
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Every size AppShots exports</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="text-gray-900">
                <tr><th className="py-2 pr-4">For</th><th className="py-2 pr-4">Size</th><th className="py-2 pr-4">Pixels</th><th className="py-2">Required</th></tr>
              </thead>
              <tbody>
                {EXPORT_DIMENSIONS.map(d => (
                  <tr key={d.id} className="border-t border-gray-100">
                    <td className="py-2 pr-4">{DEVICE_LABELS[d.device]}</td>
                    <td className="py-2 pr-4">{d.name}</td>
                    <td className="py-2 pr-4 whitespace-nowrap">{d.width} × {d.height}</td>
                    <td className="py-2">{d.required ? (d.device === "ipad" ? "If it runs on iPad" : d.id === "ios-69" ? "Yes, or 6.5\"" : "Yes") : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
