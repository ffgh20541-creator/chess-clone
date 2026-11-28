import { useSettingsStore } from '../store/settingsStore';

export type SoundName = 'move' | 'capture' | 'check' | 'game-end' | 'notify';

const cache = new Map<string, HTMLAudioElement>();

/** Проигрывает короткий звуковой эффект (ход, взятие, шах, конец партии). */
export function playSound(name: SoundName): void {
  if (!useSettingsStore.getState().sound) return;
  let audio = cache.get(name);
  if (!audio) {
    audio = new Audio(`/sounds/${name}.wav`);
    cache.set(name, audio);
  }
  audio.currentTime = 0;
  audio.volume = useSettingsStore.getState().volume;
  void audio.play().catch(() => {
    /* политика автоплейа: звук заработает после первого клика пользователя */
  });
}
