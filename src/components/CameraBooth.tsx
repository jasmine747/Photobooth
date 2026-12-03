import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  FlipHorizontal2,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Timer,
  Video,
  Zap,
  ZapOff,
} from 'lucide-react';
import { PHOTOBOOTH_FRAMES, type PhotoboothFrame } from '../lib/frames';
import { getPreparedFrame } from '../lib/chromaKey';
import { playCountdownTick, playShutterSound } from '../lib/sounds';

export type CameraStatus = 'idle' | 'requesting' | 'ready' | 'denied' | 'unavailable';

interface CameraBoothProps {
  selectedFrame: PhotoboothFrame;
  onSelectFrame: (frame: PhotoboothFrame) => void;
  poseCount: 3 | 4;
  onChangePoseCount: (count: 3 | 4) => void;
  countdownSeconds: 3 | 5 | 10;
  onChangeCountdown: (sec: 3 | 5 | 10) => void;
  capturedPhotos: string[];
  onPhotosChange: (photos: string[]) => void;
  onSessionComplete: (photos: string[]) => void;
  autoRequestSignal: number;
}

export function CameraBooth({
  selectedFrame,
  onSelectFrame,
  poseCount,
  onChangePoseCount,
  countdownSeconds,
  onChangeCountdown,
  capturedPhotos,
  onPhotosChange,
  onSessionComplete,
  autoRequestSignal,
}: CameraBoothProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeSessionRef = useRef(false);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraErrorMessage, setCameraErrorMessage] = useState<string>('');
  const [isMirrored, setIsMirrored] = useState(true);
  const [flashEnabled, setFlashEnabled] = useState(true);
  const [flashKey, setFlashKey] = useState(0);
  const [isFlashing, setIsFlashing] = useState(false);

  const [isCapturing, setIsCapturing] = useState(false);
  const [activeCountdown, setActiveCountdown] = useState<number | null>(null);
  const [activePoseNumber, setActivePoseNumber] = useState<number>(1);
  const [frameThumbs, setFrameThumbs] = useState<Record<string, string>>({});

  // Preload clean cropped thumbnails of all 4 authentic user frames
  useEffect(() => {
    let mounted = true;
    Promise.all(
      PHOTOBOOTH_FRAMES.map(async (frame) => {
        try {
          const prepared = await getPreparedFrame(frame, 3);
          return [frame.id, prepared.previewDataUrl] as const;
        } catch {
          return [frame.id, frame.assetUrl] as const;
        }
      })
    ).then((entries) => {
      if (!mounted) return;
      const map: Record<string, string> = {};
      for (const [id, url] of entries) {
        map[id] = url;
      }
      setFrameThumbs(map);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    activeSessionRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const requestCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('unavailable');
      setCameraErrorMessage(
        'Your browser does not support webcam access. Please try Chrome, Edge, or Safari over HTTPS.'
      );
      return;
    }

    setCameraStatus('requesting');
    setCameraErrorMessage('');

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraStatus('ready');
    } catch (err) {
      const error = err as DOMException;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setCameraStatus('denied');
        setCameraErrorMessage(
          'Camera permission was denied. Please allow camera access in your browser address bar, then click Try Again.'
        );
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        setCameraStatus('unavailable');
        setCameraErrorMessage(
          'No webcam was detected on this device. Connect a camera and try again.'
        );
      } else {
        setCameraStatus('unavailable');
        setCameraErrorMessage(
          'Unable to start the camera. Make sure no other app is using it, then try again.'
        );
      }
    }
  }, [stopCamera]);

  // Attach stream whenever video element mounts while stream is active
  useEffect(() => {
    if (cameraStatus === 'ready' && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [cameraStatus]);

  // Trigger permission request when hero "Start Photobooth" CTA is clicked
  useEffect(() => {
    if (autoRequestSignal > 0 && cameraStatus === 'idle') {
      requestCamera();
    }
  }, [autoRequestSignal, cameraStatus, requestCamera]);

  const captureCurrentVideoFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (isMirrored) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    if (flashEnabled) {
      setIsFlashing(true);
      setFlashKey((k) => k + 1);
      window.setTimeout(() => setIsFlashing(false), 380);
    }
    playShutterSound();

    return canvas.toDataURL('image/jpeg', 0.95);
  }, [flashEnabled, isMirrored]);

  const cancelCapture = useCallback(() => {
    activeSessionRef.current = false;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsCapturing(false);
    setActiveCountdown(null);
  }, []);

  const runCountdownAndCaptureOne = useCallback(
    (poseIndex: number, currentList: string[], continueAuto: boolean) => {
      activeSessionRef.current = true;
      setIsCapturing(true);
      setActivePoseNumber(poseIndex + 1);

      let remaining: number = countdownSeconds;
      setActiveCountdown(remaining);
      playCountdownTick(remaining === 1);

      timerRef.current = window.setInterval(() => {
        if (!activeSessionRef.current) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          return;
        }

        remaining -= 1;
        if (remaining > 0) {
          setActiveCountdown(remaining);
          playCountdownTick(remaining === 1);
        } else {
          if (timerRef.current) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
          }
          setActiveCountdown(null);

          const shot = captureCurrentVideoFrame();
          if (!shot) {
            setIsCapturing(false);
            activeSessionRef.current = false;
            return;
          }

          const updated = [...currentList];
          updated[poseIndex] = shot;
          onPhotosChange(updated);

          const nextIndex = poseIndex + 1;
          if (nextIndex >= poseCount) {
            // Session complete!
            activeSessionRef.current = false;
            setIsCapturing(false);
            window.setTimeout(() => {
              onSessionComplete(updated.slice(0, poseCount));
            }, 420);
          } else if (continueAuto && activeSessionRef.current) {
            // Brief 850ms breather before starting next pose countdown
            window.setTimeout(() => {
              if (activeSessionRef.current) {
                runCountdownAndCaptureOne(nextIndex, updated, true);
              }
            }, 850);
          } else {
            activeSessionRef.current = false;
            setIsCapturing(false);
          }
        }
      }, 1000);
    },
    [captureCurrentVideoFrame, countdownSeconds, onPhotosChange, onSessionComplete, poseCount]
  );

  // "Start" button: runs full automated 3-pose or 4-pose timed session from Pose 1
  const handleStartFullSession = () => {
    if (cameraStatus !== 'ready') {
      requestCamera();
      return;
    }
    if (isCapturing) {
      cancelCapture();
      return;
    }
    onPhotosChange([]);
    runCountdownAndCaptureOne(0, [], true);
  };

  // "Take Photo" shutter button: captures the next needed pose using the selected countdown
  const handleTakeSinglePhoto = () => {
    if (cameraStatus !== 'ready') {
      requestCamera();
      return;
    }
    if (isCapturing) {
      cancelCapture();
      return;
    }

    const baseList =
      capturedPhotos.length >= poseCount ? [] : [...capturedPhotos];
    if (capturedPhotos.length >= poseCount) {
      onPhotosChange([]);
    }
    const nextSlot = baseList.length;
    runCountdownAndCaptureOne(nextSlot, baseList, false);
  };

  const handleReset = () => {
    cancelCapture();
    onPhotosChange([]);
  };

  const handleChangePoseCountSafe = (nextCount: 3 | 4) => {
    if (isCapturing) return;
    onChangePoseCount(nextCount);
    if (capturedPhotos.length > nextCount) {
      onPhotosChange(capturedPhotos.slice(0, nextCount));
    }
  };

  return (
    <section id="studio" className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      {/* Editorial Section Header matching TampilanLayar2 */}
      <div className="mb-10 text-center">
        <div className="mb-2.5 flex items-center justify-center gap-3 text-xs font-semibold tracking-[0.16em] text-[#B91C2E]">
          <span className="h-px w-6 bg-[#B91C2E]/40" aria-hidden="true" />
          <span>Your Christmas Moment</span>
          <span className="h-px w-6 bg-[#B91C2E]/40" aria-hidden="true" />
        </div>
        <h2 className="font-serif text-3xl font-bold tracking-tight text-[#12372A] sm:text-5xl">
          Step into the <span className="italic font-semibold text-[#B91C2E]">magic</span>
        </h2>
        <p className="mx-auto mt-2.5 max-w-xl text-sm text-[#4A6158] sm:text-[15px]">
          Choose a festive frame, set your countdown timer, and capture {poseCount} holiday
          poses in one photostrip.
        </p>
      </div>

      {/* Main Studio Grid: Left Session Progress + Center Camera Card */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Sidebar Card: Live Pose Tray & Selected Frame Info */}
        <aside className="order-2 rounded-3xl border border-[#12372A]/10 bg-white p-5 shadow-[0_14px_38px_rgba(18,55,42,0.06)] lg:order-1 lg:col-span-3">
          <div className="flex items-center gap-2.5 border-b border-[#12372A]/8 pb-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F2] text-[#B91C2E]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif text-base font-bold text-[#12372A]">
                Session Poses
              </h3>
              <p className="text-xs text-[#5E746B] tabular-nums">
                {Math.min(capturedPhotos.length, poseCount)} of {poseCount} captured
              </p>
            </div>
          </div>

          {/* Pose Thumbnail Slots */}
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
            {Array.from({ length: poseCount }).map((_, idx) => {
              const photo = capturedPhotos[idx];
              const isCurrent = isCapturing && activePoseNumber - 1 === idx;
              return (
                <div
                  key={idx}
                  className={`relative aspect-[4/3] overflow-hidden rounded-xl border transition-all ${
                    isCurrent
                      ? 'border-[#B91C2E] ring-2 ring-[#B91C2E]/25'
                      : photo
                        ? 'border-[#12372A]/15'
                        : 'border-dashed border-[#12372A]/20 bg-[#FAF5EB]'
                  }`}
                >
                  {photo ? (
                    <>
                      <img
                        src={photo}
                        alt={`Captured pose ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#12372A]/85 text-[10px] font-bold text-white tabular-nums">
                        {idx + 1}
                      </span>
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-[#788D84]">
                      <span className="text-xs font-semibold tabular-nums">
                        Pose {idx + 1}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active Frame Summary */}
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#FAF5EB] p-3">
            <div className="h-16 w-10 shrink-0 overflow-hidden rounded-md border border-[#12372A]/10 bg-white shadow-xs">
              <img
                src={frameThumbs[selectedFrame.id] || selectedFrame.assetUrl}
                alt={selectedFrame.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#6B8077]">Active Frame</p>
              <p className="truncate font-serif text-sm font-bold text-[#12372A]">
                {selectedFrame.name}
              </p>
              <p className="truncate text-xs text-[#5E746B]">{selectedFrame.subtitle}</p>
            </div>
          </div>

          {capturedPhotos.length >= poseCount && (
            <button
              type="button"
              onClick={() => onSessionComplete(capturedPhotos.slice(0, poseCount))}
              className="mt-4 w-full cursor-pointer rounded-xl bg-[#12372A] px-4 py-2.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-[#0D291F]"
            >
              Open Result Editor
            </button>
          )}
        </aside>

        {/* Main Center Camera Card */}
        <div className="order-1 lg:order-2 lg:col-span-9">
          <div className="overflow-hidden rounded-3xl border border-[#12372A]/10 bg-white p-4 shadow-[0_20px_55px_rgba(18,55,42,0.09)] sm:p-6">
            {/* Booth Card Top Header */}
            <div className="mb-3.5 flex items-center justify-between px-1">
              <div className="text-xs font-medium text-[#5E746B]">
                {isCapturing
                  ? `Capturing Pose ${activePoseNumber} of ${poseCount}`
                  : `${poseCount}-Pose Photostrip`}
              </div>

              <span className="font-serif text-sm font-bold tracking-[0.18em] text-[#12372A]">
                MERRYBOOTH
              </span>

              <span className="text-xs font-semibold text-[#12372A]">
                {cameraStatus === 'ready'
                  ? 'LIVE CAMERA'
                  : cameraStatus === 'requesting'
                    ? 'CONNECTING'
                    : 'CAMERA OFF'}
              </span>
            </div>

            {/* Live Camera Viewport */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 border-[#12372A] bg-[#2C4B44] sm:aspect-[16/10]">
              {/* Real HTML5 Video Element (always rendered when ready so stream binds immediately) */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover transition-opacity duration-300 ${
                  cameraStatus === 'ready' ? 'opacity-100' : 'opacity-0'
                } ${isMirrored ? '-scale-x-100' : ''}`}
              />

              {/* Subtle Decorative Festive Corner Viewfinder Brackets */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 z-10"
              >
                <span className="absolute top-0 left-0 h-6 w-6 border-t-2 border-l-2 border-white/70" />
                <span className="absolute top-0 right-0 h-6 w-6 border-t-2 border-r-2 border-white/70" />
                <span className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-white/70" />
                <span className="absolute right-0 bottom-0 h-6 w-6 border-r-2 border-b-2 border-white/70" />
              </div>

              {/* Camera Idle / Permission Prompt Overlay */}
              {(cameraStatus === 'idle' || cameraStatus === 'requesting') && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-[#2A4C45]/95 via-[#1F3D36]/95 to-[#16302A]/95 p-6 text-center text-white">
                  <button
                    type="button"
                    onClick={requestCamera}
                    disabled={cameraStatus === 'requesting'}
                    className="group flex h-16 w-16 cursor-pointer items-center justify-center rounded-full bg-white text-[#B91C2E] shadow-lg transition-transform duration-200 hover:scale-105 disabled:opacity-60"
                    aria-label="Turn on your camera"
                  >
                    <Camera className="h-7 w-7" />
                  </button>
                  <h3 className="mt-4 font-serif text-2xl font-bold text-white">
                    {cameraStatus === 'requesting'
                      ? 'Requesting Camera Access...'
                      : 'Turn on your camera'}
                  </h3>
                  <p className="mt-1.5 max-w-sm text-xs text-[#DCE6DF]/85 sm:text-sm">
                    Allow browser camera permission to start your live Christmas photobooth
                    preview.
                  </p>
                  <button
                    type="button"
                    onClick={requestCamera}
                    disabled={cameraStatus === 'requesting'}
                    className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#B91C2E] px-5 py-2.5 text-xs font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9E1626] disabled:opacity-60"
                  >
                    <Video className="h-4 w-4" />
                    <span>
                      {cameraStatus === 'requesting' ? 'Waiting for Permission...' : 'Enable Camera'}
                    </span>
                  </button>
                </div>
              )}

              {/* Camera Permission Denied / Unavailable Error Overlay */}
              {(cameraStatus === 'denied' || cameraStatus === 'unavailable') && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#18332C]/96 p-6 text-center text-white">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#B91C2E]/20 text-[#FCA5A5]">
                    <AlertCircle className="h-7 w-7" />
                  </div>
                  <h3 className="mt-3 font-serif text-xl font-bold text-white">
                    {cameraStatus === 'denied'
                      ? 'Camera Permission Needed'
                      : 'Camera Not Available'}
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#DCE6DF]/90 sm:text-sm">
                    {cameraErrorMessage}
                  </p>
                  <button
                    type="button"
                    onClick={requestCamera}
                    className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#12372A] transition-all duration-200 hover:bg-[#FAF5EB]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Try Again</span>
                  </button>
                </div>
              )}

              {/* Countdown Overlay */}
              {activeCountdown !== null && (
                <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/25">
                  <span className="mb-2 text-xs font-semibold tracking-[0.2em] text-[#FAF5EB] uppercase drop-shadow">
                    Pose {activePoseNumber} of {poseCount}
                  </span>
                  <div
                    key={`${activePoseNumber}-${activeCountdown}`}
                    className="animate-countdown-pop flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/80 bg-[#12372A]/75 font-serif text-6xl font-bold text-white shadow-2xl backdrop-blur-xs tabular-nums"
                  >
                    {activeCountdown}
                  </div>
                </div>
              )}

              {/* Shutter Flash Effect */}
              {isFlashing && (
                <div
                  key={flashKey}
                  aria-hidden="true"
                  className="animate-shutter-flash pointer-events-none absolute inset-0 z-30 bg-white"
                />
              )}
            </div>

            {/* Studio Action Controls Row (matching TampilanLayar2) */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-4 sm:gap-7">
              {/* Flip / Mirror */}
              <button
                type="button"
                onClick={() => setIsMirrored((m) => !m)}
                disabled={cameraStatus !== 'ready'}
                className="group flex cursor-pointer flex-col items-center gap-1.5 text-[#12372A] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-200 group-hover:-translate-y-0.5 ${
                    isMirrored
                      ? 'border-[#12372A]/20 bg-[#FAF5EB] text-[#12372A]'
                      : 'border-[#12372A] bg-[#12372A] text-white'
                  }`}
                >
                  <FlipHorizontal2 className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-medium text-[#536860]">Flip</span>
              </button>

              {/* Start Auto Session Button */}
              <button
                type="button"
                onClick={handleStartFullSession}
                className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-5 py-3 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 sm:text-sm ${
                  isCapturing
                    ? 'bg-[#12372A] text-white hover:bg-[#0D291F]'
                    : 'bg-[#12372A] text-[#FAF5EB] shadow-md hover:bg-[#0D291F]'
                }`}
              >
                {isCapturing ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Start ({poseCount} Poses)</span>
                  </>
                )}
              </button>

              {/* Big Red Shutter — Take Photo */}
              <button
                type="button"
                onClick={handleTakeSinglePhoto}
                title="Take Photo"
                className="group flex cursor-pointer flex-col items-center gap-1.5"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#B91C2E] p-1 transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-[#B91C2E] text-white shadow-inner transition-colors group-hover:bg-[#9E1626]">
                    <Camera className="h-6 w-6" />
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-[#B91C2E]">
                  Take Photo
                </span>
              </button>

              {/* Reset Poses */}
              <button
                type="button"
                onClick={handleReset}
                disabled={capturedPhotos.length === 0 && !isCapturing}
                className="group flex cursor-pointer flex-col items-center gap-1.5 text-[#12372A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#12372A]/20 bg-[#FAF5EB] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[#B91C2E]/40 group-hover:text-[#B91C2E]">
                  <RotateCcw className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-medium text-[#536860]">Reset</span>
              </button>
            </div>
          </div>

          {/* Segmented Timer, Pose Count & Flash Bar (matching TampilanLayar2 bottom bar) */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#12372A]/10 bg-white/85 px-4 py-2.5 shadow-xs">
            {/* Countdown 3s / 5s / 10s */}
            <div className="flex items-center gap-1.5">
              <Timer className="h-3.5 w-3.5 text-[#5E746B]" />
              <span className="mr-1 text-xs font-medium text-[#5E746B]">Countdown</span>
              {([3, 5, 10] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  disabled={isCapturing}
                  onClick={() => onChangeCountdown(sec)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors tabular-nums disabled:opacity-50 ${
                    countdownSeconds === sec
                      ? 'bg-[#12372A] text-white'
                      : 'text-[#4A6158] hover:bg-[#12372A]/8'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <span className="hidden h-4 w-px bg-[#12372A]/15 sm:block" aria-hidden="true" />

            {/* Pose Count 3 / 4 */}
            <div className="flex items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-[#5E746B]">Layout</span>
              {([3, 4] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  disabled={isCapturing}
                  onClick={() => handleChangePoseCountSafe(cnt)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors tabular-nums disabled:opacity-50 ${
                    poseCount === cnt
                      ? 'bg-[#B91C2E] text-white'
                      : 'text-[#4A6158] hover:bg-[#12372A]/8'
                  }`}
                >
                  {cnt} Poses
                </button>
              ))}
            </div>

            <span className="hidden h-4 w-px bg-[#12372A]/15 sm:block" aria-hidden="true" />

            {/* Flash Toggle */}
            <button
              type="button"
              onClick={() => setFlashEnabled((f) => !f)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                flashEnabled
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'text-[#5E746B] hover:bg-[#12372A]/8'
              }`}
            >
              {flashEnabled ? (
                <Zap className="h-3.5 w-3.5" />
              ) : (
                <ZapOff className="h-3.5 w-3.5" />
              )}
              <span>{flashEnabled ? 'Flash on' : 'Flash off'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Christmas Frame Selector Strip (matching TampilanLayar3) */}
      <div
        id="frames"
        className="mt-8 rounded-3xl border border-[#12372A]/10 bg-white p-5 shadow-[0_14px_38px_rgba(18,55,42,0.06)] sm:p-7"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF2F2] text-[#B91C2E]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-serif text-xl font-bold text-[#12372A]">
                Choose your Christmas frame
              </h3>
              <p className="text-xs text-[#5E746B] sm:text-sm">
                Green screen placeholders are replaced automatically with your captured photos
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-[#5E746B]">
            Original designs · 3 &amp; 4 pose compatible
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {PHOTOBOOTH_FRAMES.map((frame) => {
            const isSelected = frame.id === selectedFrame.id;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() => onSelectFrame(frame)}
                className={`group relative flex cursor-pointer flex-col items-center rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                  isSelected
                    ? 'border-[#B91C2E] bg-[#FFF8F6] ring-2 ring-[#B91C2E]/20'
                    : 'border-[#12372A]/12 bg-[#FAF5EB]/55 hover:border-[#12372A]/30 hover:bg-white'
                }`}
              >
                {isSelected && (
                  <span className="absolute top-3 right-3 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#B91C2E] text-white shadow-sm">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}

                <div className="flex h-48 w-full items-center justify-center overflow-hidden rounded-xl bg-[#F4EFE4] p-2 sm:h-56">
                  <img
                    src={frameThumbs[frame.id] || frame.assetUrl}
                    alt={`${frame.name} Christmas photobooth frame`}
                    className="h-full w-auto rounded-sm object-contain shadow-md transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="mt-3 w-full">
                  <p className="font-serif text-sm font-bold text-[#12372A]">
                    {frame.name}
                  </p>
                  <p className="truncate text-xs text-[#5E746B]">{frame.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
