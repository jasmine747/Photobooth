import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  Palette,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BACKGROUND_PRESETS,
  PHOTOBOOTH_FRAMES,
  type PhotoboothFrame,
} from '../lib/frames';
import {
  exportPhotostripPngBlob,
  renderPhotostripToCanvas,
  type PlacedSticker,
  type StripBackdropStyle,
} from '../lib/chromaKey';
import {
  CHRISTMAS_SVG_STICKERS,
  loadExtractedPropStickers,
  type StickerDefinition,
} from '../lib/stickers';

interface ResultEditorProps {
  frame: PhotoboothFrame;
  onSelectFrame: (frame: PhotoboothFrame) => void;
  poseCount: 3 | 4;
  photos: string[];
  backgroundColor: string;
  onChangeBackgroundColor: (color: string) => void;
  backdropStyle: StripBackdropStyle;
  onChangeBackdropStyle: (style: StripBackdropStyle) => void;
  stickers: PlacedSticker[];
  onChangeStickers: (stickers: PlacedSticker[]) => void;
  onRetake: () => void;
  onStartAgain: () => void;
}

type DragMode =
  | {
      type: 'move';
      instanceId: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
    }
  | {
      type: 'resize';
      instanceId: string;
      startClientX: number;
      startClientY: number;
      origWidthRatio: number;
    };

export function ResultEditor({
  frame,
  onSelectFrame,
  poseCount,
  photos,
  backgroundColor,
  onChangeBackgroundColor,
  backdropStyle,
  onChangeBackdropStyle,
  stickers,
  onChangeStickers,
  onRetake,
  onStartAgain,
}: ResultEditorProps) {
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [canvasAspect, setCanvasAspect] = useState<number>(0.38);
  const [isRendering, setIsRendering] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const [propStickers, setPropStickers] = useState<StickerDefinition[]>([]);
  const [activeStickerTab, setActiveStickerTab] = useState<'christmas' | 'props'>('christmas');
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragMode | null>(null);

  // Extract the user's real photo booth props from stiker_9554c239.jpg
  useEffect(() => {
    let mounted = true;
    loadExtractedPropStickers().then((items) => {
      if (mounted) setPropStickers(items);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Re-render the base chroma-keyed photostrip canvas whenever frame, photos, or background changes
  useEffect(() => {
    let cancelled = false;
    const canvas = baseCanvasRef.current;
    if (!canvas) return;

    setIsRendering(true);
    renderPhotostripToCanvas(canvas, {
      frame,
      poseCount,
      photos,
      backgroundColor,
      backdropStyle,
      stickers: [], // Interactive DOM layer displays live draggable stickers; export bakes all layers
      exportScale: 1,
    })
      .then(({ width, height }) => {
        if (cancelled) return;
        if (height > 0) setCanvasAspect(width / height);
        setIsRendering(false);
      })
      .catch(() => {
        if (!cancelled) setIsRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [frame, poseCount, photos, backgroundColor, backdropStyle]);

  // Global pointer tracking for smooth drag & resize on mouse and touch
  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (dragState.type === 'move') {
        const dx = (e.clientX - dragState.startClientX) / rect.width;
        const dy = (e.clientY - dragState.startClientY) / rect.height;
        const nextX = Math.min(0.96, Math.max(0.04, dragState.origX + dx));
        const nextY = Math.min(0.97, Math.max(0.03, dragState.origY + dy));

        onChangeStickers(
          stickers.map((s) =>
            s.instanceId === dragState.instanceId ? { ...s, x: nextX, y: nextY } : s
          )
        );
      } else if (dragState.type === 'resize') {
        const dx = (e.clientX - dragState.startClientX) / rect.width;
        const dy = (e.clientY - dragState.startClientY) / rect.width;
        const delta = (dx + dy) * 0.9;
        const nextWidth = Math.min(0.65, Math.max(0.1, dragState.origWidthRatio + delta));

        onChangeStickers(
          stickers.map((s) =>
            s.instanceId === dragState.instanceId ? { ...s, widthRatio: nextWidth } : s
          )
        );
      }
    };

    const handlePointerUp = () => {
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragState, stickers, onChangeStickers]);

  const handleAddSticker = (def: StickerDefinition) => {
    // Stagger new stickers slightly so multiple additions don't pile directly on top of each other
    const offset = (stickers.length % 5) * 0.035;
    const newSticker: PlacedSticker = {
      instanceId: `st-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      stickerId: def.id,
      name: def.name,
      src: def.src,
      x: 0.45 + offset,
      y: 0.22 + (stickers.length % 4) * 0.16,
      widthRatio: def.category === 'props' ? 0.34 : 0.26,
      aspectRatio: def.aspectRatio,
      rotation: 0,
    };
    onChangeStickers([...stickers, newSticker]);
    setSelectedStickerId(newSticker.instanceId);
  };

  const selectedSticker = stickers.find((s) => s.instanceId === selectedStickerId) || null;

  const updateSelectedSticker = (updater: (s: PlacedSticker) => PlacedSticker) => {
    if (!selectedStickerId) return;
    onChangeStickers(
      stickers.map((s) => (s.instanceId === selectedStickerId ? updater(s) : s))
    );
  };

  const removeSticker = (instanceId: string) => {
    onChangeStickers(stickers.filter((s) => s.instanceId !== instanceId));
    if (selectedStickerId === instanceId) {
      setSelectedStickerId(null);
    }
  };

  const handleDownloadPng = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setDownloadSuccess(false);

    try {
      const blob = await exportPhotostripPngBlob({
        frame,
        poseCount,
        photos,
        backgroundColor,
        backdropStyle,
        stickers,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `merrybooth-${frame.id}-${poseCount}poses.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      setDownloadSuccess(true);
      window.setTimeout(() => setDownloadSuccess(false), 3000);
    } finally {
      setIsDownloading(false);
    }
  };

  const activeCatalog =
    activeStickerTab === 'christmas' ? CHRISTMAS_SVG_STICKERS : propStickers;

  return (
    <section
      id="result-editor"
      className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14"
    >
      {/* Top Section Header */}
      <div className="mb-8 flex flex-col items-center justify-between gap-4 border-b border-[#12372A]/12 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-[#B91C2E]">
            Preview Result &amp; Customizer
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold tracking-tight text-[#12372A] sm:text-4xl">
            Your Christmas <span className="italic font-semibold text-[#B91C2E]">Photostrip</span>
          </h2>
          <p className="mt-1 text-sm text-[#536860]">
            Change background colors, add &amp; drag holiday stickers anywhere, then save as
            high-resolution PNG.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#12372A]/20 bg-white px-4 py-2.5 text-xs font-semibold text-[#12372A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#12372A]/40"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Retake</span>
          </button>

          <button
            type="button"
            onClick={onStartAgain}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#12372A]/20 bg-white px-4 py-2.5 text-xs font-semibold text-[#12372A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B91C2E]/40 hover:text-[#B91C2E]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Start Again</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isDownloading}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-[#B91C2E] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(185,28,46,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9E1626] disabled:opacity-65"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : downloadSuccess ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>
              {isDownloading
                ? 'Rendering PNG...'
                : downloadSuccess
                  ? 'Photo Saved!'
                  : 'Download Photo'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Editor Grid: Interactive Photostrip Preview (Left) + Customization Panel (Right) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Live Photostrip Canvas & Free-Placement Sticker Stage */}
        <div className="flex flex-col items-center rounded-3xl border border-[#12372A]/10 bg-white p-5 shadow-[0_20px_50px_rgba(18,55,42,0.08)] sm:p-7 lg:col-span-5">
          <div className="mb-3 flex w-full items-center justify-between text-xs text-[#5E746B]">
            <span>Drag stickers freely onto your photostrip</span>
            <span className="font-semibold text-[#12372A] tabular-nums">
              {stickers.length} sticker{stickers.length === 1 ? '' : 's'}
            </span>
          </div>

          {/* Interactive Stage */}
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget || e.target === baseCanvasRef.current) {
                setSelectedStickerId(null);
              }
            }}
            style={{ aspectRatio: `${canvasAspect}` }}
            className="relative w-full max-w-[330px] touch-none select-none overflow-hidden rounded-xl border border-[#12372A]/12 shadow-lg"
          >
            <canvas
              ref={baseCanvasRef}
              className="block h-full w-full"
            />

            {isRendering && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#FAF5EB]/70 backdrop-blur-[1px]">
                <Loader2 className="h-6 w-6 animate-spin text-[#B91C2E]" />
              </div>
            )}

            {/* Interactive Placed Stickers Layer */}
            {stickers.map((st) => {
              const isSelected = st.instanceId === selectedStickerId;
              return (
                <div
                  key={st.instanceId}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedStickerId(st.instanceId);
                    setDragState({
                      type: 'move',
                      instanceId: st.instanceId,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: st.x,
                      origY: st.y,
                    });
                  }}
                  style={{
                    left: `${st.x * 100}%`,
                    top: `${st.y * 100}%`,
                    width: `${st.widthRatio * 100}%`,
                    transform: `translate(-50%, -50%) rotate(${st.rotation}deg)`,
                  }}
                  className={`absolute cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'z-20 rounded-lg ring-2 ring-[#B91C2E] ring-offset-2 ring-offset-white/60'
                      : 'z-10 hover:ring-1 hover:ring-white/80'
                  }`}
                >
                  <img
                    src={st.src}
                    alt={st.name}
                    draggable={false}
                    className="pointer-events-none block h-auto w-full drop-shadow-md"
                  />

                  {isSelected && (
                    <>
                      {/* Delete Handle */}
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => removeSticker(st.instanceId)}
                        aria-label={`Remove ${st.name}`}
                        className="absolute -top-3 -right-3 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#B91C2E] text-white shadow-md transition-transform hover:scale-110"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>

                      {/* Bottom-Right Resize Handle */}
                      <button
                        type="button"
                        aria-label={`Resize ${st.name}`}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDragState({
                            type: 'resize',
                            instanceId: st.instanceId,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origWidthRatio: st.widthRatio,
                          });
                        }}
                        className="absolute -right-3 -bottom-3 flex h-6 w-6 cursor-nwse-resize items-center justify-center rounded-full bg-[#12372A] text-white shadow-md transition-transform hover:scale-110"
                      >
                        <Maximize2 className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Selected Sticker Quick Precision Controls */}
          {selectedSticker ? (
            <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#12372A]/12 bg-[#FAF5EB] px-3.5 py-2.5">
              <span className="max-w-[110px] truncate text-xs font-semibold text-[#12372A]">
                {selectedSticker.name}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  title="Make smaller"
                  onClick={() =>
                    updateSelectedSticker((s) => ({
                      ...s,
                      widthRatio: Math.max(0.1, s.widthRatio - 0.04),
                    }))
                  }
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white text-[#12372A] shadow-xs transition-colors hover:bg-[#12372A] hover:text-white"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Make larger"
                  onClick={() =>
                    updateSelectedSticker((s) => ({
                      ...s,
                      widthRatio: Math.min(0.65, s.widthRatio + 0.04),
                    }))
                  }
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white text-[#12372A] shadow-xs transition-colors hover:bg-[#12372A] hover:text-white"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Rotate left"
                  onClick={() =>
                    updateSelectedSticker((s) => ({
                      ...s,
                      rotation: s.rotation - 15,
                    }))
                  }
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white text-[#12372A] shadow-xs transition-colors hover:bg-[#12372A] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Rotate right"
                  onClick={() =>
                    updateSelectedSticker((s) => ({
                      ...s,
                      rotation: s.rotation + 15,
                    }))
                  }
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white text-[#12372A] shadow-xs transition-colors hover:bg-[#12372A] hover:text-white"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete sticker"
                  onClick={() => removeSticker(selectedSticker.instanceId)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#FDF2F2] text-[#B91C2E] shadow-xs transition-colors hover:bg-[#B91C2E] hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-center text-xs text-[#6B8077]">
              Tip: Click any sticker on the right to add it, then drag or resize it on your strip.
            </p>
          )}
        </div>

        {/* Right: Background Color Picker, Frame Switcher & Sticker Studio */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Background Color Panel */}
          <div className="rounded-3xl border border-[#12372A]/10 bg-white p-5 shadow-[0_14px_38px_rgba(18,55,42,0.06)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF2F2] text-[#B91C2E]">
                  <Palette className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#12372A]">
                    Background Color
                  </h3>
                  <p className="text-xs text-[#5E746B]">
                    Updates live without tinting your photos or frame decorations
                  </p>
                </div>
              </div>

              {/* Backdrop Padding Style */}
              <div className="flex items-center gap-1 rounded-xl bg-[#FAF5EB] p-1">
                <button
                  type="button"
                  onClick={() => onChangeBackdropStyle('card')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    backdropStyle === 'card'
                      ? 'bg-[#12372A] text-white'
                      : 'text-[#4A6158] hover:text-[#12372A]'
                  }`}
                >
                  Card Backdrop
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBackdropStyle('border')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    backdropStyle === 'border'
                      ? 'bg-[#12372A] text-white'
                      : 'text-[#4A6158] hover:text-[#12372A]'
                  }`}
                >
                  Slim Border
                </button>
              </div>
            </div>

            {/* Preset Swatches: Classic + Pastel */}
            <div className="mt-5 grid grid-cols-6 gap-2.5 sm:grid-cols-12">
              {BACKGROUND_PRESETS.map((preset) => {
                const isActive =
                  backgroundColor.toLowerCase() === preset.color.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.label}
                    aria-label={`Set background to ${preset.label}`}
                    onClick={() => onChangeBackgroundColor(preset.color)}
                    style={{ backgroundColor: preset.color }}
                    className={`relative flex h-9 w-full cursor-pointer items-center justify-center rounded-xl border transition-transform duration-150 hover:scale-105 ${
                      isActive
                        ? 'border-[#12372A] ring-2 ring-[#12372A] ring-offset-2'
                        : 'border-[#12372A]/20'
                    }`}
                  >
                    {isActive && (
                      <Check
                        className={`h-4 w-4 ${
                          preset.color === '#FFFFFF' || preset.group === 'pastel'
                            ? 'text-[#12372A]'
                            : 'text-white'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Custom Color Picker Row */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#12372A]/8 pt-4">
              <label className="inline-flex cursor-pointer items-center gap-3 text-xs font-semibold text-[#12372A]">
                <span>Custom Color Picker</span>
                <span className="relative flex h-9 w-12 overflow-hidden rounded-lg border border-[#12372A]/20 shadow-xs">
                  <input
                    type="color"
                    value={backgroundColor}
                    onChange={(e) => onChangeBackgroundColor(e.target.value)}
                    aria-label="Pick a custom background color"
                    className="absolute -inset-2 h-14 w-16 cursor-pointer border-0 bg-transparent p-0"
                  />
                </span>
                <span className="font-mono text-xs font-medium text-[#5E746B] uppercase">
                  {backgroundColor}
                </span>
              </label>

              {/* Quick Frame Switch inside Result View */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-[#5E746B]">Switch Frame:</span>
                {PHOTOBOOTH_FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onSelectFrame(f)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      f.id === frame.id
                        ? 'bg-[#12372A] text-white'
                        : 'bg-[#FAF5EB] text-[#4A6158] hover:bg-[#12372A]/10'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Festive Sticker Editor Panel */}
          <div className="rounded-3xl border border-[#12372A]/10 bg-white p-5 shadow-[0_14px_38px_rgba(18,55,42,0.06)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF2F2] text-[#B91C2E]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#12372A]">
                    Christmas Sticker Editor
                  </h3>
                  <p className="text-xs text-[#5E746B]">
                    Tap any sticker to place it on your photostrip
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-xl bg-[#FAF5EB] p-1">
                  <button
                    type="button"
                    onClick={() => setActiveStickerTab('christmas')}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeStickerTab === 'christmas'
                        ? 'bg-[#B91C2E] text-white'
                        : 'text-[#4A6158] hover:text-[#12372A]'
                    }`}
                  >
                    Christmas Icons
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStickerTab('props')}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeStickerTab === 'props'
                        ? 'bg-[#B91C2E] text-white'
                        : 'text-[#4A6158] hover:text-[#12372A]'
                    }`}
                  >
                    Photo Props ({propStickers.length})
                  </button>
                </div>

                {stickers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeStickers([]);
                      setSelectedStickerId(null);
                    }}
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#B91C2E] transition-colors hover:bg-[#FDF2F2]"
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
              {activeCatalog.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleAddSticker(item)}
                  className="group flex cursor-pointer flex-col items-center justify-between rounded-2xl border border-[#12372A]/10 bg-[#FAF5EB]/65 p-2.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#B91C2E]/40 hover:bg-white hover:shadow-sm"
                >
                  <div className="flex h-14 w-full items-center justify-center">
                    <img
                      src={item.src}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain transition-transform duration-150 group-hover:scale-110"
                    />
                  </div>
                  <span className="mt-1.5 w-full truncate text-center text-[11px] font-medium text-[#3C5249]">
                    {item.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Primary Bottom Download CTA Bar for Easy Mobile/Desktop Saving */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#12372A]/10 bg-[#12372A] p-5 text-[#FAF5EB] sm:px-6">
            <div>
              <p className="font-serif text-lg font-bold text-white">
                Ready to save your holiday keepsake?
              </p>
              <p className="text-xs text-[#DCE6DF]/80">
                Combines your photos, chroma-keyed frame, background color, and stickers into one high-res PNG.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isDownloading}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-[#B91C2E] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9E1626] disabled:opacity-65"
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>{isDownloading ? 'Exporting PNG...' : 'Download Photo'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
