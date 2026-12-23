import type { Metadata, Viewport } from "next";
import { Anek_Latin, Hind } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { config, studio } from "@/content/site";
import { businessSchema } from "@/lib/seo";
import "./globals.css";

const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek" });
const hind = Hind({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-hind" });

export const metadata: Metadata = {
  metadataBase: new URL(config.url),
  title: { default: `Interior designer in New Delhi | ${studio.name}`, template: `%s | ${studio.name}` },
  description: studio.about,
  robots: config.isLive ? undefined : { index: false, follow: false },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#e9e6dc" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${anek.variable} ${hind.variable}`} suppressHydrationWarning>
      <body>
        {/* before first paint: skip the home page loader if it has been seen in this visit */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(sessionStorage.getItem("visited"))document.documentElement.dataset.seen=""}catch(e){}` }} />
        <a href="#main" className="skip btn">Skip to content</a>
        <SiteHeader />
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter />
        {config.isLive && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessSchema()).replace(/</g, "\\u003c") }} />
        )}
      </body>
    </html>
  );
}
