// 화면 모드. 기기마다 다르게 쓸 수 있도록 이 기기에만 저장하고, 동기화하지 않습니다.
const KEY = 'bible-theme'
export const THEMES = [['system', '기기 설정'], ['light', '밝게'], ['dark', '어둡게']]

export function getTheme() {
  try {
    const saved = localStorage.getItem(KEY)
    return THEMES.some(([id]) => id === saved) ? saved : 'system'
  } catch {
    return 'system'
  }
}

const show = (theme) => {
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
}
export function setTheme(theme) {
  show(theme)
  try {
    if (theme === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, theme)
  } catch { /* 저장하지 못하면 이번에만 바뀝니다 */ }
}
// 앱을 열 때 고른 모드를 적용합니다. 고른 적이 없으면 아무것도 바꾸지 않습니다.
export const applyTheme = () => getTheme() !== 'system' && show(getTheme())
