import { useState } from 'react';
import { Expand, Heart, X } from 'lucide-react';

export function DonateSection() {
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  return (
    <section
      id="donate-admin"
      className="relative z-10 mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-6 lg:pb-20"
    >
      <div className="relative overflow-hidden rounded-[2rem] border border-[#12372A]/12 bg-[#12372A] px-6 py-10 text-[#FAF5EB] shadow-[0_22px_55px_rgba(18,55,42,0.16)] sm:px-10 sm:py-12">
        {/* Festive Christmas backdrop glow & subtle ornament accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 12% 20%, rgba(185,28,46,0.38), transparent 46%), radial-gradient(circle at 88% 80%, rgba(226,180,90,0.22), transparent 48%)',
          }}
        />

        {/* Subtle decorative pine branch & snowflake SVG accents */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute top-4 left-4 h-20 w-20 text-white/10"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <line x1="60" y1="10" x2="60" y2="110" />
          <line x1="17" y1="35" x2="103" y2="85" />
          <line x1="103" y1="35" x2="17" y2="85" />
          <circle cx="60" cy="60" r="14" />
        </svg>

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          {/* Left Copy */}
          <div className="text-center md:col-span-6 md:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#E2B45A]">
              <Heart className="h-3.5 w-3.5 fill-[#B91C2E] text-[#B91C2E]" />
              <span>Holiday Appreciation</span>
            </div>

            <h2 className="mt-2.5 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Donate Admin
            </h2>

            <p className="mt-3 text-lg font-semibold text-[#F6D379]">
              Support the Admin ❤️
            </p>

            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#DCE6DF]/85 md:mx-0 mx-auto">
              Enjoying MerryBooth for your Christmas memories? Scan the official QRIS DANA
              code to buy the admin a warm cup of holiday cocoa and help keep this
              photobooth free for everyone.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <button
                type="button"
                onClick={() => setIsZoomOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              >
                <Expand className="h-3.5 w-3.5" />
                <span>View Larger QRIS</span>
              </button>
              <span className="text-xs text-[#DCE6DF]/70">
                Supports DANA, GoPay, OVO, ShopeePay &amp; Mobile Banking
              </span>
            </div>
          </div>

          {/* Right Official QRIS DANA Card (Uncropped & Crisp) */}
          <div className="flex justify-center md:col-span-6 md:justify-end">
            <div className="w-full max-w-[300px] rounded-3xl bg-white p-4 shadow-[0_18px_45px_rgba(0,0,0,0.32)]">
              <button
                type="button"
                onClick={() => setIsZoomOpen(true)}
                className="group relative block w-full cursor-pointer overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C2E]"
                aria-label="Open full-size QRIS DANA donation image"
              >
                <img
                  src="/assets/aistudio/qrishDanaDonate_f539d1c6.jpeg"
                  alt="QRIS DANA Donate Admin — Photobooth Service"
                  className="block h-auto w-full object-contain"
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen QRIS Lightbox Modal for Effortless Scanning */}
      {isZoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Donate Admin QRIS DANA"
          onClick={() => setIsZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#12372A]">
                  Donate Admin
                </h3>
                <p className="text-xs text-[#5E746B]">Support the Admin ❤️</p>
              </div>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                aria-label="Close QRIS preview"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FAF5EB] text-[#12372A] transition-colors hover:bg-[#B91C2E] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src="/assets/aistudio/qrishDanaDonate_f539d1c6.jpeg"
              alt="QRIS DANA Donate Admin — Full Size"
              className="mx-auto max-h-[75vh] w-auto rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
