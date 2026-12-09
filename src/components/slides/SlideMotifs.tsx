/**
 * Signature Khmer Executive Heritage-Modern Architectural Motifs & Inline WYSIWYG Editor
 * Implements all 7 requested visual motifs with crisp SVG geometry and Framer Motion reveals.
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Cpu,
  Globe2,
  Layers,
  Shield,
  Sparkles,
  Target,
  Users,
  Zap,
} from 'lucide-react';
import type { AnimationIntensity, SlideCardItem } from '../../types/slide';
import { toKhmerDigits } from '../../utils/khmer';

export const SPRING_CONFIG = {
  energetic: { type: 'spring' as const, stiffness: 300, damping: 22 },
  executive: { type: 'spring' as const, stiffness: 260, damping: 24 },
  off: { duration: 0 },
};

/**
 * Motif 1: Gold Inner Corner L-Brackets (⌜ ⌝ ⌞ ⌟) inset 12px inside rectangular cards.
 */
export const GoldCornerBrackets: React.FC<{ color?: string; inset?: number; size?: number }> = ({
  color = '#B6975B',
  inset = 12,
  size = 18,
}) => (
  <div className="pointer-events-none absolute inset-0" aria-hidden="true">
    {/* Top-Left */}
    <span
      className="absolute border-t-2 border-l-2"
      style={{ top: inset, left: inset, width: size, height: size, borderColor: color }}
    />
    {/* Top-Right */}
    <span
      className="absolute border-t-2 border-r-2"
      style={{ top: inset, right: inset, width: size, height: size, borderColor: color }}
    />
    {/* Bottom-Left */}
    <span
      className="absolute border-b-2 border-l-2"
      style={{ bottom: inset, left: inset, width: size, height: size, borderColor: color }}
    />
    {/* Bottom-Right */}
    <span
      className="absolute border-b-2 border-r-2"
      style={{ bottom: inset, right: inset, width: size, height: size, borderColor: color }}
    />
  </div>
);

/**
 * Motif 2: Subtle Diagonal Architectural Wireframe Lines (15-20% Antique Gold).
 */
export const DiagonalWireframe: React.FC<{
  position?: 'top-right' | 'bottom-left';
  opacity?: number;
}> = ({ position = 'top-right', opacity = 0.18 }) => {
  const posClass =
    position === 'top-right' ? 'top-0 right-0' : 'bottom-0 left-0 rotate-180';
  return (
    <svg
      className={`pointer-events-none absolute ${posClass} w-[380px] h-[260px]`}
      viewBox="0 0 380 260"
      fill="none"
      aria-hidden="true"
      style={{ opacity }}
    >
      <path
        d="M120 0 L380 260 M175 0 L380 205 M230 0 L380 150 M285 0 L380 95 M65 0 L325 260"
        stroke="#B6975B"
        strokeWidth="1.5"
      />
      <path
        d="M210 0 L380 0 L380 170"
        stroke="#B6975B"
        strokeWidth="1"
        strokeDasharray="6 6"
      />
      <circle cx="230" cy="55" r="5" stroke="#B6975B" strokeWidth="1.5" />
      <circle cx="315" cy="140" r="4" stroke="#B6975B" strokeWidth="1.5" />
    </svg>
  );
};

/**
 * Motif 3: 3D Beveled Hexagonal / Chamfered Plaque for layered architecture stacks.
 */
export const BeveledHexPlaque: React.FC<{
  dark?: boolean;
  children: React.ReactNode;
}> = ({ dark = false, children }) => {
  const clipPath = 'polygon(36px 0%, calc(100% - 36px) 0%, 100% 50%, calc(100% - 36px) 100%, 36px 100%, 0% 50%)';
  return (
    <div className="relative w-full">
      {/* 3D lower depth rim */}
      <div
        className="absolute inset-0 translate-y-[10px]"
        style={{
          clipPath,
          backgroundColor: dark ? '#0B0E2A' : '#D5C7A8',
        }}
        aria-hidden="true"
      />
      {/* Outer gold border layer */}
      <div
        className="relative p-[3px]"
        style={{
          clipPath,
          backgroundColor: '#B6975B',
        }}
      >
        {/* Inner plaque surface */}
        <div
          className="relative px-16 py-9"
          style={{
            clipPath,
            backgroundColor: dark ? '#161B45' : '#FFFFFF',
            color: dark ? '#F4F1EA' : '#161B45',
          }}
        >
          {/* Inner hairline gold accent */}
          <div
            className="pointer-events-none absolute inset-[8px] border border-[#B6975B]/45"
            style={{ clipPath }}
            aria-hidden="true"
          />
          {children}
        </div>
      </div>
    </div>
  );
};

/**
 * Motif 4: Circular Magnifying-Lens Icon Frame alternating Deep Royal Navy & Antique Gold.
 */
export const IconLensFrame: React.FC<{
  iconName?: SlideCardItem['iconName'];
  variant?: 'navy' | 'gold';
}> = ({ iconName = 'brain', variant = 'navy' }) => {
  const ringColor = variant === 'navy' ? '#161B45' : '#B6975B';
  const iconColor = variant === 'navy' ? '#161B45' : '#8A6D3B';

  const IconComp = {
    brain: Brain,
    shield: Shield,
    layers: Layers,
    cpu: Cpu,
    globe: Globe2,
    compass: Compass,
    sparkles: Sparkles,
    book: BookOpen,
    target: Target,
    users: Users,
    zap: Zap,
    check: CheckCircle2,
  }[iconName] ?? Brain;

  return (
    <div className="relative flex items-center justify-center w-[112px] h-[112px]">
      {/* Lens handle accent */}
      <div
        className="absolute -bottom-3 right-3 w-[10px] h-[28px] rounded-full rotate-[-38deg]"
        style={{ backgroundColor: ringColor }}
        aria-hidden="true"
      />
      {/* Outer thick lens ring */}
      <div
        className="relative z-10 flex items-center justify-center w-[98px] h-[98px] rounded-full bg-white shadow-md"
        style={{ border: `6px solid ${ringColor}` }}
      >
        {/* Subtle inner gold halo */}
        <div
          className="flex items-center justify-center w-[76px] h-[76px] rounded-full border border-[#B6975B]/50"
          style={{ backgroundColor: variant === 'navy' ? '#F9F7F2' : '#FAF6EC' }}
        >
          <IconComp size={38} strokeWidth={1.9} style={{ color: iconColor }} />
        </div>
      </div>
    </div>
  );
};

/**
 * Motif 5: Subtle Vertical-Striped Pedestal beneath ascending staircase cards.
 */
export const StripedPedestal: React.FC<{ height: number; dark?: boolean }> = ({
  height,
  dark = false,
}) => (
  <div
    className="w-full rounded-b-sm border-x border-b border-[#B6975B]/35 overflow-hidden"
    style={{
      height,
      backgroundImage: dark
        ? 'repeating-linear-gradient(90deg, rgba(182,151,91,0.22) 0px, rgba(182,151,91,0.22) 10px, rgba(22,27,69,0.08) 10px, rgba(22,27,69,0.08) 22px)'
        : 'repeating-linear-gradient(90deg, rgba(182,151,91,0.18) 0px, rgba(182,151,91,0.18) 10px, rgba(236,228,210,0.25) 10px, rgba(236,228,210,0.25) 22px)',
    }}
    aria-hidden="true"
  />
);

/**
 * Animated SVG Gold Rule that draws smoothly from left to right on slide entry.
 */
export const GoldAccentRule: React.FC<{
  width?: number;
  intensity: AnimationIntensity;
  withDot?: boolean;
}> = ({ width = 260, intensity, withDot = true }) => (
  <svg
    width={width + 24}
    height="18"
    viewBox={`0 0 ${width + 24} 18`}
    fill="none"
    className="overflow-visible"
    aria-hidden="true"
  >
    <motion.line
      x1="0"
      y1="9"
      x2={width}
      y2="9"
      stroke="#B6975B"
      strokeWidth="3"
      initial={intensity === 'off' ? { pathLength: 1 } : { pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: intensity === 'energetic' ? 0.55 : 0.7, ease: [0.16, 1, 0.3, 1] }}
    />
    {withDot && (
      <motion.circle
        cx={width + 10}
        cy="9"
        r="6"
        stroke="#B6975B"
        strokeWidth="2.5"
        fill="transparent"
        initial={intensity === 'off' ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: intensity === 'off' ? 0 : 0.45, duration: 0.3 }}
      />
    )}
  </svg>
);

/**
 * Animated Khmer KPI Counter (counts smoothly from 0 -> target in Khmer numerals).
 */
export const AnimatedKhmerCounter: React.FC<{
  value: string;
  numericValue?: number;
  suffix?: string;
  intensity: AnimationIntensity;
}> = ({ value, numericValue, suffix = '', intensity }) => {
  const [display, setDisplay] = useState<string>(() =>
    intensity === 'off' || numericValue === undefined
      ? value
      : toKhmerDigits(0) + suffix
  );

  useEffect(() => {
    if (intensity === 'off' || numericValue === undefined) {
      setDisplay(value);
      return;
    }
    let rafId = 0;
    const duration = intensity === 'energetic' ? 950 : 750;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * numericValue);
      setDisplay(toKhmerDigits(current) + suffix);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, numericValue, suffix, intensity]);

  return <span className="kh-tabular">{display}</span>;
};

/**
 * Inline WYSIWYG Editable Text element.
 * In edit mode, clicking lets teachers edit directly in place with zero code.
 */
export interface EditableTextProps {
  value: string;
  onChange?: (next: string) => void;
  editable?: boolean;
  multiline?: boolean;
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
}

export const EditableText: React.FC<EditableTextProps> = ({
  value,
  onChange,
  editable = false,
  multiline = false,
  className = '',
  style,
  placeholder = 'ចុចដើម្បីកែសម្រួល...',
  as: Tag = 'div',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const commit = () => {
    setIsEditing(false);
    const trimmed = draft.trim();
    if (onChange && trimmed !== value) {
      onChange(trimmed || value);
    }
  };

  if (!editable || !onChange) {
    return (
      <Tag className={className} style={style}>
        {value}
      </Tag>
    );
  }

  if (isEditing) {
    const commonProps = {
      value: draft,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setDraft(e.target.value),
      onBlur: commit,
      onKeyDown: (e: React.KeyboardEvent) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          setDraft(value);
          setIsEditing(false);
        } else if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          commit();
        }
      },
      autoComplete: 'off',
      spellCheck: false,
      className: `${className} w-full bg-[#B6975B]/15 outline-2 outline-[#B6975B] rounded px-2 py-0.5 resize-none`,
      style: { ...style, color: 'inherit' },
    };

    return multiline ? (
      <textarea
        ref={inputRef as React.RefObject<HTMLTextAreaElement>}
        rows={Math.max(2, Math.min(5, Math.ceil(draft.length / 42)))}
        {...commonProps}
      />
    ) : (
      <input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type="text"
        {...commonProps}
      />
    );
  }

  return (
    <Tag
      role="button"
      tabIndex={0}
      title="ចុចដើម្បីកែសម្រួលអក្សរ"
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setIsEditing(true);
        }
      }}
      className={`${className} cursor-text rounded transition-colors hover:bg-[#B6975B]/12 hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#B6975B]/70`}
      style={style}
    >
      {value || placeholder}
    </Tag>
  );
};
