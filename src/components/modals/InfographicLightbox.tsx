import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { toKhmerDigits } from '../../utils/khmer';

interface InfographicLightboxProps {
  dataUrl: string | null;
  caption: string;
  sourcePage?: number;
  onClose: () => void;
}

/**
 * Classroom Lightbox Zoom Overlay: smooth zoom (1x-3x) & drag-to-pan so participants
 * in the back row of an auditorium can read fine infographic details clearly.
 */
export const InfographicLightbox: React.FC<InfographicLightboxProps> = ({
  dataUrl,
  caption,
  sourcePage,
  onClose,
}) => {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [dataUrl]);

  useEffect(() => {
    if (!dataUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)));
      if (e.key === '-') setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dataUrl, onClose]);

  if (!dataUrl) return null;

  const handlePointerDown = (e: React.PointerEvent) => {
    if (zoom <= 1) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#090C1F]/95 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="ពង្រីកមើល Infographic ពេញអេក្រង់"
    >
      {/* Top Toolbar */}
      <div className="shrink-0 px-6 py-3.5 bg-[#161B45] border-b border-[#B6975B]/60 flex items-center justify-between gap-4 text-white">
        <div className="min-w-0">
          <div className="kh-heading font-bold text-base truncate">{caption}</div>
          {sourcePage && (
            <div className="kh-body text-xs text-[#B6975B]">
              ប្រភព៖ សៀវភៅគោល ទំព័រ {toKhmerDigits(sourcePage)}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="បង្រួម"
            onClick={() => setZoom((z) => Math.max(1, +(z - 0.35).toFixed(2)))}
            className="p-2 bg-white/10 hover:bg-white/20 rounded cursor-pointer"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="kh-heading font-bold text-sm w-14 text-center text-[#F4E6C3] kh-tabular">
            {toKhmerDigits(Math.round(zoom * 100))}%
          </span>
          <button
            type="button"
            aria-label="ពង្រីក"
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.35).toFixed(2)))}
            className="p-2 bg-white/10 hover:bg-white/20 rounded cursor-pointer"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="កំណត់ឡើងវិញ"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="p-2 bg-white/10 hover:bg-white/20 rounded cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="បិទផ្ទាំងពង្រីក"
            onClick={onClose}
            className="ml-2 flex items-center gap-1.5 px-3.5 py-2 bg-[#B6975B] text-[#161B45] kh-heading font-bold text-sm rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
            បិទ (Esc)
          </button>
        </div>
      </div>

      {/* Zoomable Pannable Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={(e) => {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.2 : -0.2;
          setZoom((z) => Math.max(1, Math.min(3, +(z + delta).toFixed(2))));
        }}
        className={`flex-1 flex items-center justify-center overflow-hidden p-6 select-none ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
        onClick={() => {
          if (zoom === 1) setZoom(1.75);
        }}
      >
        <img
          src={dataUrl}
          alt={caption}
          draggable={false}
          referrerPolicy="no-referrer"
          className="max-w-full max-h-full object-contain shadow-2xl border-2 border-[#B6975B]/70 bg-white transition-transform duration-150"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          }}
        />
      </div>
    </div>
  );
};
