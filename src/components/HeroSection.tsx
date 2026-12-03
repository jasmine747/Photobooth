import { useRef, useState } from 'react';
import { Camera, ChevronRight, Volume2, VolumeX } from 'lucide-react';

interface HeroSectionProps {
  onStartPhotobooth: () => void;
  hasResult: boolean;
}

export function HeroSection({ onStartPhotobooth, hasResult }: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);

  const toggleAudio = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <section className="relative overflow-hidden bg-[#12372A] text-[#FAF5EB]">
      {/* Subtle festive diagonal pine pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 25%, rgba(226,180,90,0.22), transparent 45%), radial-gradient(circle at 80% 70%, rgba(185,28,46,0.16), transparent 50%)',
        }}
      />

      {/* Top Bar Contract: 3 exact zones (Brand — Nav Links — Primary CTA) */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-8 border-b border-white/10 px-6 py-5">
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-serif text-xl font-bold tracking-tight text-[#FAF5EB]"
        >
          <span className="flex h-7 w-7 rotate-45 items-center justify-center rounded-md bg-[#B91C2E] shadow-sm">
            <svg
              viewBox="0 0 16 16"
              className="-rotate-45 h-3.5 w-3.5 text-[#F6D379]"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M8 1l1.7 5.3L15 8l-5.3 1.7L8 15l-1.7-5.3L1 8l5.3-1.7L8 1z" />
            </svg>
          </span>
          <span>
            Merry<span className="text-[#E2B45A]">Booth</span>
          </span>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#E8E2D5]/85 md:flex">
          <a
            href="#studio"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-white"
          >
            Studio
          </a>
          <a
            href="#frames"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-white"
          >
            Frames
          </a>
          <a
            href={hasResult ? '#result-editor' : '#studio'}
            className="shrink-0 whitespace-nowrap transition-colors hover:text-white"
          >
            Stickers
          </a>
          <a
            href="#donate-admin"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-white"
          >
            Donate
          </a>
        </nav>

        <button
          type="button"
          onClick={onStartPhotobooth}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-[#FAF5EB] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B45A]"
        >
          <span>Open the booth</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </header>

      {/* Main Split Hero Content */}
      <div
        id="top"
        className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-10 px-6 pt-12 pb-20 lg:grid-cols-12 lg:gap-12 lg:pt-14 lg:pb-24"
      >
        {/* Left Column: Typography & CTA */}
        <div className="flex flex-col justify-center lg:col-span-6">
          <div className="mb-4 flex items-center gap-3 text-xs font-medium tracking-[0.16em] text-[#E2B45A]">
            <span className="h-px w-6 bg-[#E2B45A]/60" aria-hidden="true" />
            <span>The Most Magical Photo of the Year</span>
            <span className="h-px w-6 bg-[#E2B45A]/60" aria-hidden="true" />
          </div>

          <h1 className="font-serif text-4xl leading-[1.08] font-bold tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
            Merry Christmas
            <span className="mt-1 block italic font-semibold text-[#E2B45A]">
              Photobooth
            </span>
          </h1>

          <p className="mt-5 text-base font-semibold text-[#FAF5EB] sm:text-lg">
            Capture Your Sweetest Christmas Moments!
          </p>

          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#DCE6DF]/85 sm:text-[15px]">
            Step in front of your camera, pick a handcrafted holiday photostrip frame,
            decorate with playful Christmas stickers, customize your backdrop color, and
            download a crisp keepsake strip.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartPhotobooth}
              className="group inline-flex cursor-pointer items-center gap-3 whitespace-nowrap rounded-full bg-[#B91C2E] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(185,28,46,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9E1626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B45A]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#B91C2E] transition-transform duration-200 group-hover:scale-105">
                <Camera className="h-4 w-4" />
              </span>
              <span>Start Photobooth</span>
              <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>

            <a
              href="#frames"
              className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm font-medium text-[#E8E2D5]/90 transition-colors hover:text-[#E2B45A]"
            >
              Explore 4 Holiday Frames
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#DCE6DF]/70">
            <span>Live Webcam</span>
            <span aria-hidden="true">·</span>
            <span>3 or 4 Poses</span>
            <span aria-hidden="true">·</span>
            <span>Green Screen Chroma Key</span>
            <span aria-hidden="true">·</span>
            <span>High-Res PNG</span>
          </div>
        </div>

        {/* Right Column: User's Animated Holiday Hero Video Showcase */}
        <div className="flex items-center justify-center lg:col-span-6">
          <div className="relative aspect-[5/4] w-full max-w-[520px] overflow-hidden rounded-3xl border border-white/15 bg-[#0D291F] shadow-[0_24px_60px_rgba(0,0,0,0.38)] lg:h-full lg:min-h-[380px]">
            {!videoFailed ? (
              <video
                ref={videoRef}
                src="/assets/aistudio/BackgroundTampilanLayar1_d5a10d05.mp4"
                autoPlay
                loop
                muted={isMuted}
                playsInline
                onError={() => setVideoFailed(true)}
                className="h-full w-full object-cover object-[86%_center] scale-[1.04]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#174635] to-[#0D291F] p-8 text-center">
                <p className="font-serif text-2xl font-bold text-[#FAF5EB]">
                  Merry &amp; Bright
                </p>
                <p className="mt-1 text-xs text-[#E2B45A]">December Memories</p>
              </div>
            )}

            {/* Soft edge vignette blending seamlessly into pine hero */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#12372A]/45 via-transparent to-transparent"
            />

            {/* Optional festive chime toggle for the video's soundtrack */}
            {!videoFailed && (
              <button
                type="button"
                onClick={toggleAudio}
                aria-label={isMuted ? 'Unmute festive chimes' : 'Mute festive chimes'}
                title={isMuted ? 'Play holiday chimes' : 'Mute holiday chimes'}
                className="absolute right-4 bottom-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-[#0D291F]/75 text-[#FAF5EB] backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-[#0D291F]"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#E2B45A]" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Gentle snowy hill wave divider into the cream photobooth studio */}
      <div aria-hidden="true" className="relative h-10 w-full overflow-hidden sm:h-14">
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="absolute bottom-0 h-full w-full fill-[#FAF5EB]"
        >
          <path d="M0,48 C360,4 1080,4 1440,48 L1440,80 L0,80 Z" />
        </svg>
      </div>
    </section>
  );
}
