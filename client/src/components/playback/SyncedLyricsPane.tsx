import { memo } from 'react';
import type { LyricLine } from '../../types';
import { useSmoothPlaybackTime } from '../../hooks/useSmoothPlaybackTime';
import Lyrics from '../Lyrics';

interface Props {
  lines: LyricLine[];
  onSeek?: (time: number) => void;
  variant?: 'center' | 'side';
  size?: 'default' | 'large';
  scrollable?: boolean;
  /** TV 大屏降低滚动动画成本 */
  instantScroll?: boolean;
  mobileCentered?: boolean;
  /** retro 时歌词改奶油色系，默认 modern 不变 */
  tone?: 'modern' | 'retro';
}

function SyncedLyricsPane({
  lines,
  onSeek,
  variant = 'center',
  size = 'default',
  scrollable = false,
  instantScroll = false,
  mobileCentered = false,
  tone = 'modern',
}: Props) {
  const currentTime = useSmoothPlaybackTime();

  return (
    <Lyrics
      lines={lines}
      currentTime={currentTime}
      onSeek={onSeek}
      variant={variant}
      size={size}
      scrollable={scrollable}
      instantScroll={instantScroll}
      mobileCentered={mobileCentered}
      tone={tone}
    />
  );
}

export default memo(SyncedLyricsPane);
