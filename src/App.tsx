import { useState } from 'react';
import { CameraBooth } from './components/CameraBooth';
import { DonateSection } from './components/DonateSection';
import { HeroSection } from './components/HeroSection';
import { ResultEditor } from './components/ResultEditor';
import { SnowfallCanvas } from './components/SnowfallCanvas';
import { PHOTOBOOTH_FRAMES, type PhotoboothFrame } from './lib/frames';
import type { PlacedSticker, StripBackdropStyle } from './lib/chromaKey';

type AppView = 'booth' | 'result';

export default function App() {
  const [view, setView] = useState<AppView>('booth');
  const [selectedFrame, setSelectedFrame] = useState<PhotoboothFrame>(PHOTOBOOTH_FRAMES[0]);
  const [poseCount, setPoseCount] = useState<3 | 4>(3);
  const [countdownSeconds, setCountdownSeconds] = useState<3 | 5 | 10>(3);
  const [capturedPhotos, setCapturedPhotos] = useState<string[]>([]);

  const [backgroundColor, setBackgroundColor] = useState<string>('#B91C2E');
  const [backdropStyle, setBackdropStyle] = useState<StripBackdropStyle>('card');
  const [stickers, setStickers] = useState<PlacedSticker[]>([]);
  const [autoRequestSignal, setAutoRequestSignal] = useState<number>(0);

  const scrollToElement = (id: string) => {
    window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleStartFromHero = () => {
    setView('booth');
    setAutoRequestSignal((n) => n + 1);
    scrollToElement('studio');
  };

  const handleSessionComplete = (photos: string[]) => {
    setCapturedPhotos(photos);
    setView('result');
    scrollToElement('result-editor');
  };

  const handleRetake = () => {
    setCapturedPhotos([]);
    setView('booth');
    scrollToElement('studio');
  };

  const handleStartAgain = () => {
    setCapturedPhotos([]);
    setStickers([]);
    setBackgroundColor('#B91C2E');
    setBackdropStyle('card');
    setView('booth');
    scrollToElement('studio');
  };

  return (
    <div className="relative min-h-screen bg-[#FAF5EB] text-[#153027]">
      <SnowfallCanvas />

      <HeroSection
        onStartPhotobooth={handleStartFromHero}
        hasResult={capturedPhotos.length >= poseCount}
      />

      <main>
        {view === 'booth' ? (
          <CameraBooth
            selectedFrame={selectedFrame}
            onSelectFrame={setSelectedFrame}
            poseCount={poseCount}
            onChangePoseCount={setPoseCount}
            countdownSeconds={countdownSeconds}
            onChangeCountdown={setCountdownSeconds}
            capturedPhotos={capturedPhotos}
            onPhotosChange={setCapturedPhotos}
            onSessionComplete={handleSessionComplete}
            autoRequestSignal={autoRequestSignal}
          />
        ) : (
          <ResultEditor
            frame={selectedFrame}
            onSelectFrame={setSelectedFrame}
            poseCount={poseCount}
            photos={capturedPhotos}
            backgroundColor={backgroundColor}
            onChangeBackgroundColor={setBackgroundColor}
            backdropStyle={backdropStyle}
            onChangeBackdropStyle={setBackdropStyle}
            stickers={stickers}
            onChangeStickers={setStickers}
            onRetake={handleRetake}
            onStartAgain={handleStartAgain}
          />
        )}

        <DonateSection />
      </main>

      {/* Festive Pine Footer matching TampilanLayar3 */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0D291F] text-[#DCE6DF]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-7 text-center sm:flex-row sm:text-left">
          <a
            href="#top"
            className="flex items-center gap-2 font-serif text-base font-bold text-[#FAF5EB]"
          >
            <span className="flex h-6 w-6 rotate-45 items-center justify-center rounded-sm bg-[#B91C2E]">
              <svg
                viewBox="0 0 16 16"
                className="-rotate-45 h-3 w-3 text-[#F6D379]"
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

          <p className="text-xs text-[#DCE6DF]/75">
            Made with Christmas magic and a little bit of sparkle.
          </p>

          <p className="text-xs text-[#DCE6DF]/60">
            &copy; {new Date().getFullYear()} MerryBooth
          </p>
        </div>
      </footer>
    </div>
  );
}
