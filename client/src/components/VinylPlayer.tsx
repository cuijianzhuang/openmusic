import { memo, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useSignedApiUrl } from '../lib/signedApiUrl';
import { useQueuePulseStore } from '../stores/queuePulseStore';
import { usePureModeStore } from '../stores/pureModeStore';
import {
  buildCroppedCoverDataUrl,
  canUseAnonymousCorsForCover,
  getCachedCoverBorderTrim,
  inspectCoverBorderTrim,
  supportsObjectViewBox,
  type CoverBorderTrim,
} from '../lib/coverBorderTrim';

interface Props {
  coverUrl: string;
  isPlaying: boolean;
  className?: string;
  size?: 'default' | 'large';
  /** modern 为默认深色 Hi-Fi 风，retro 为暖调复古黑胶风（仅视觉，机制不变） */
  variant?: 'modern' | 'retro';
  onDoubleClick?: () => void;
  heartBurstSeq?: number;
}

const SIZE_CLASS = {
  default: 'w-52 h-52 sm:w-60 sm:h-60 lg:w-72 lg:h-72 xl:w-80 xl:h-80 2xl:w-96 2xl:h-96',
  large: 'w-44 h-44 sm:w-52 sm:h-52 md:w-60 md:h-60 lg:w-[19rem] lg:h-[19rem] xl:w-[21.5rem] xl:h-[21.5rem] 2xl:w-[25rem] 2xl:h-[25rem]',
};

/** SVG viewBox 150×60，转轴圆心置于唱盘上方外部区域 — 改圆心坐标时同步改这里 */
const HINGE_CX = 30;
const HINGE_CY = 16;
const ARM_PIVOT = `${(HINGE_CX / 150) * 100}% ${(HINGE_CY / 60) * 100}%`;

function VinylPlayer({ coverUrl, isPlaying, className = '', size = 'default', variant = 'modern', onDoubleClick, heartBurstSeq = 0 }: Props) {
  const retro = variant === 'retro';
  const gradId = useId().replace(/:/g, '');
  const heartGradId = `om-vinyl-heart-${gradId}`;
  const pivotGradId = `om-vinyl-pivot-${gradId}`;
  const headGradId = `om-vinyl-head-${gradId}`;
  const signedCover = useSignedApiUrl(coverUrl);
  const [corsFailedFor, setCorsFailedFor] = useState<string | null>(null);
  const [trimFor, setTrimFor] = useState<{ src: string; trim: CoverBorderTrim | null; croppedUrl: string | null } | null>(null);
  const pureMode = usePureModeStore((s) => s.enabled);
  const currentPulse = useQueuePulseStore((s) => s.latestCurrentPulse);
  const ringToneClass = retro ? 'border-[#e0b56a]/40' : 'border-netease-red/35';
  const prevCoverRef = useRef(signedCover);
  const [coverChangeSeq, setCoverChangeSeq] = useState(0);
  const [activeHeartSeq, setActiveHeartSeq] = useState(0);
  const allowCors = Boolean(signedCover && corsFailedFor !== signedCover && canUseAnonymousCorsForCover(signedCover));
  const cachedTrim = allowCors && signedCover ? getCachedCoverBorderTrim(signedCover) : null;
  const activeTrim = trimFor?.src === signedCover ? trimFor.trim : (cachedTrim ?? null);
  const activeCroppedUrl = trimFor?.src === signedCover ? trimFor.croppedUrl : null;
  const renderCoverSrc = activeCroppedUrl || signedCover || '';
  const vinylCoverStyle = !activeCroppedUrl && activeTrim && supportsObjectViewBox()
    ? ({ objectViewBox: activeTrim.objectViewBox } as CSSProperties)
    : undefined;

  useEffect(() => {
    if (prevCoverRef.current && signedCover && prevCoverRef.current !== signedCover) {
      setCoverChangeSeq((s) => s + 1);
    }
    prevCoverRef.current = signedCover;
  }, [signedCover]);

  useEffect(() => {
    if (!heartBurstSeq || pureMode) return;
    setActiveHeartSeq(heartBurstSeq);
    const timer = window.setTimeout(() => {
      setActiveHeartSeq((cur) => (cur === heartBurstSeq ? 0 : cur));
    }, 780);
    return () => window.clearTimeout(timer);
  }, [heartBurstSeq, pureMode]);

  return (
    <div className={`relative pt-[21%] ${className}`}>
      {/* 精雕阳极氧化唱针臂 — 转轴底座位于唱盘外部上方，播放时顺滑落于黑胶纹路区，暂停时收回盘外 */}
      <div
        className="pointer-events-none absolute left-[35%] top-0 z-30 w-[75%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transformOrigin: ARM_PIVOT,
          transform: isPlaying ? 'rotate(49deg)' : 'rotate(18deg)',
        }}
      >
        <svg viewBox="0 0 150 60" className="h-auto w-full overflow-visible drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]" fill="none">
          <defs>
            <linearGradient id={gradId} x1="36" y1="16" x2="132" y2="16" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={retro ? '#faf6ec' : '#f4f4f6'} />
              <stop offset="48%" stopColor={retro ? '#ddd3bd' : '#c8cbd2'} />
              <stop offset="100%" stopColor={retro ? '#a79b7f' : '#8e929c'} />
            </linearGradient>
            <radialGradient id={pivotGradId} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor={retro ? '#f8f2e2' : '#f7f7f9'} />
              <stop offset="65%" stopColor={retro ? '#b8ab8d' : '#9fa3ad'} />
              <stop offset="100%" stopColor={retro ? '#6d604a' : '#4f525c'} />
            </radialGradient>
            <linearGradient id={headGradId} x1="128" y1="10" x2="148" y2="23" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={retro ? '#8a6a38' : '#3c3f49'} />
              <stop offset="100%" stopColor={retro ? '#42301a' : '#1b1d23'} />
            </linearGradient>
          </defs>
          {/* 尾端配重块与连杆 */}
          <path d="M18 16 H23" stroke={retro ? '#b8ab8d' : '#9fa3ad'} strokeWidth="3.2" strokeLinecap="round" />
          <rect x="8.5" y="10.8" width="10.5" height="10.4" rx="2.5" fill={retro ? '#4a3823' : '#2e313a'} stroke="rgba(255,255,255,0.22)" strokeWidth="0.9" />
          {/* 精密金属转轴底座（位于黑胶唱盘外部上方） */}
          <circle cx={HINGE_CX} cy={HINGE_CY} r="10.2" fill={retro ? '#2a2015' : '#1e2026'} stroke={retro ? 'rgba(232,217,184,0.35)' : 'rgba(255,255,255,0.18)'} strokeWidth="1" />
          <circle cx={HINGE_CX} cy={HINGE_CY} r="7" fill={`url(#${pivotGradId})`} />
          <circle cx={HINGE_CX} cy={HINGE_CY} r="2.5" fill={retro ? '#2e2415' : '#20222a'} />
          {/* 拉丝铝细杆唱臂 */}
          <path
            d={`M${HINGE_CX + 7.5} ${HINGE_CY} L130 ${HINGE_CY}`}
            stroke={`url(#${gradId})`}
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <path
            d={`M${HINGE_CX + 8.5} ${HINGE_CY - 1.1} L129 ${HINGE_CY - 1.1}`}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          {/* 顺黑胶纹路切线贴合的唱头外壳与唱针 */}
          <g transform="rotate(9 138 16.5)">
            <rect
              x="128"
              y="10.8"
              width="19"
              height="11.4"
              rx="3"
              fill={`url(#${headGradId})`}
              stroke="rgba(255,255,255,0.24)"
              strokeWidth="0.9"
            />
            <path d="M132 14.3 H143" stroke={retro ? 'rgba(250,243,224,0.4)' : 'rgba(255,255,255,0.28)'} strokeWidth="1.1" strokeLinecap="round" />
            <path d="M144.5 13.4 L149.5 10.6" stroke={retro ? '#ddd3bd' : '#c8cbd2'} strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="147.2" cy="17.2" r="1.5" fill={retro ? '#e8a33d' : '#f04455'} />
          </g>
        </svg>
      </div>

      {/* Hi-Fi 黑胶唱盘 */}
      <div
        className={`relative ${SIZE_CLASS[size]} ${onDoubleClick ? 'cursor-pointer select-none' : ''}`}
        onDoubleClick={onDoubleClick}
      >
        {/* 唱盘柔和外托影，增强悬浮舞台立体感 */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-2 sm:-inset-2.5 lg:-inset-3 rounded-full border ${
            retro
              ? 'border-[#e8d9b8]/[0.12] bg-[#e8d9b8]/[0.04] shadow-[0_24px_64px_rgba(24,12,0,0.62)]'
              : 'border-white/[0.06] bg-white/[0.025] shadow-[0_24px_64px_rgba(0,0,0,0.58)]'
          }`}
        />

        {!pureMode && (currentPulse || activeHeartSeq > 0) && (
          <div
            key={activeHeartSeq > 0 ? `heart-ring-${activeHeartSeq}` : currentPulse?.seq}
            className={`om-vinyl-pulse-ring pointer-events-none absolute -inset-1 rounded-full border ${ringToneClass}`}
            aria-hidden="true"
          />
        )}
        {!pureMode && activeHeartSeq > 0 && (
          <div
            key={`heart-${activeHeartSeq}`}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            aria-hidden="true"
          >
            <svg viewBox="0 0 32 32" className="om-vinyl-heart-pop h-16 w-16 drop-shadow-[0_6px_22px_rgba(255,77,85,0.55)]" fill="none">
              <defs>
                <linearGradient id={heartGradId} x1="18%" y1="8%" x2="84%" y2="95%">
                  <stop offset="0%" stopColor="#ffe5e9" />
                  <stop offset="36%" stopColor="#ff5f6b" />
                  <stop offset="100%" stopColor="#d42034" />
                </linearGradient>
              </defs>
              <path
                d="M16 27.55C15.52 27.55 15.05 27.37 14.67 27.03C8.1 21.42 4 17.45 4 12.12C4 8.05 7.12 5.05 10.95 5.05C13.16 5.05 15 6.12 16 7.6C17 6.12 18.84 5.05 21.05 5.05C24.88 5.05 28 8.05 28 12.12C28 17.45 23.9 21.42 17.33 27.03C16.95 27.37 16.48 27.55 16 27.55Z"
                fill={`url(#${heartGradId})`}
                stroke="rgba(255,245,247,0.55)"
                strokeWidth="0.7"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}

        {/* 旋转的黑胶纹与专辑封面内芯 */}
        <div
          className={`vinyl-disc relative h-full w-full rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),inset_0_0_0_6px_rgba(0,0,0,0.45)]${isPlaying ? ' vinyl-disc--playing' : ''}`}
          style={{
            background: retro
              ? `
              repeating-radial-gradient(circle at 50% 50%, rgba(255,206,150,0.05) 0px, rgba(255,206,150,0.05) 0.9px, transparent 0.9px, transparent 3.4px),
              radial-gradient(circle at 50% 50%, #2b2013 0%, #1a120a 58%, #0f0a05 100%)
            `
              : `
              repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.042) 0px, rgba(255,255,255,0.042) 0.9px, transparent 0.9px, transparent 3.4px),
              radial-gradient(circle at 50% 50%, #1c1b21 0%, #111015 58%, #09080c 100%)
            `,
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className={`relative h-[63%] w-[63%] overflow-hidden rounded-full ring-[3px] ${
                retro
                  ? 'ring-[#d9c08a]/80 shadow-[0_0_0_1px_rgba(217,192,138,0.5),0_0_0_9px_rgba(43,30,15,0.92),0_0_0_10px_rgba(217,192,138,0.38)]'
                  : 'ring-black/65 shadow-[0_0_0_1px_rgba(255,255,255,0.12)]'
              }`}
            >
              <img
                key={`${coverChangeSeq}:${allowCors ? 'cors' : 'plain'}`}
                src={renderCoverSrc}
                alt=""
                className={`h-full w-full object-cover${coverChangeSeq > 0 ? ' om-vinyl-cover-in' : ''}`}
                style={vinylCoverStyle}
                crossOrigin={allowCors && !activeCroppedUrl ? 'anonymous' : undefined}
                referrerPolicy="no-referrer"
                draggable={false}
                loading="eager"
                decoding="async"
                onLoad={(event) => {
                  if (!allowCors || !signedCover || activeCroppedUrl) return;
                  const img = event.currentTarget;
                  const existing = getCachedCoverBorderTrim(signedCover);
                  const detected = existing !== undefined ? existing : inspectCoverBorderTrim(img, signedCover);
                  if (!detected) return;
                  if (supportsObjectViewBox()) {
                    img.style.setProperty('object-view-box', detected.objectViewBox);
                    setTrimFor({ src: signedCover, trim: detected, croppedUrl: null });
                  } else {
                    const cropped = buildCroppedCoverDataUrl(img, signedCover, detected, 320);
                    if (cropped) setTrimFor({ src: signedCover, trim: detected, croppedUrl: cropped });
                  }
                }}
                onError={() => {
                  if (allowCors && signedCover) setCorsFailedFor(signedCover);
                }}
              />
            </div>
          </div>
        </div>

        {/* 固定环境光源斜向缎面反光（唱片在下方旋转而光照角度保持真实静止） */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background: retro
              ? 'conic-gradient(from 28deg, transparent 0deg, rgba(255,198,120,0.13) 24deg, transparent 58deg, transparent 186deg, rgba(255,198,120,0.1) 216deg, transparent 252deg, transparent 360deg)'
              : 'conic-gradient(from 28deg, transparent 0deg, rgba(255,255,255,0.11) 24deg, transparent 58deg, transparent 186deg, rgba(255,255,255,0.085) 216deg, transparent 252deg, transparent 360deg)',
          }}
        />
      </div>
    </div>
  );
}

export default memo(VinylPlayer);
