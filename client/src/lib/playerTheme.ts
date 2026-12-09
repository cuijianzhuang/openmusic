/** 全屏播放页主题：modern 为默认深色现代风，retro 为复古黑胶风；仅本地偏好，不进服务端 */
export type PlayerTheme = 'modern' | 'retro';

const PLAYER_THEME_KEY = 'openmusic:player-theme';

export function readPlayerTheme(): PlayerTheme {
  try {
    return localStorage.getItem(PLAYER_THEME_KEY) === 'retro' ? 'retro' : 'modern';
  } catch {
    return 'modern';
  }
}

export function writePlayerTheme(theme: PlayerTheme): void {
  try {
    if (theme === 'retro') {
      localStorage.setItem(PLAYER_THEME_KEY, 'retro');
    } else {
      localStorage.removeItem(PLAYER_THEME_KEY);
    }
  } catch {
    // localStorage may be unavailable.
  }
}
