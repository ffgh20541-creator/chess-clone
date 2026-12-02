import { BOARD_THEMES } from '../lib/boardThemes';
import { squareBackground } from '../lib/boardStyle';
import { LESSONS } from '../data/lessons';
import { useSettingsStore } from '../store/settingsStore';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-edge bg-panel p-4">
      <h2 className="text-sm font-bold uppercase tracking-wide text-ink-dim">{title}</h2>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className="flex w-full items-center justify-between rounded bg-panel-deep px-4 py-3 text-left transition hover:bg-raised/50"
    >
      <span className="text-sm font-semibold">{label}</span>
      <span
        className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-accent' : 'bg-edge'}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-shell transition-all ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  );
}

/** Настройки приложения: звук, доска, локальная игра. */
export function SettingsPage() {
  const sound = useSettingsStore((s) => s.sound);
  const volume = useSettingsStore((s) => s.volume);
  const boardTheme = useSettingsStore((s) => s.boardTheme);
  const animations = useSettingsStore((s) => s.animations);
  const autoQueen = useSettingsStore((s) => s.autoQueen);
  const localNames = useSettingsStore((s) => s.localNames);
  const completedLessons = useSettingsStore((s) => s.completedLessons);

  const toggleSound = useSettingsStore((s) => s.toggleSound);
  const setVolume = useSettingsStore((s) => s.setVolume);
  const setBoardTheme = useSettingsStore((s) => s.setBoardTheme);
  const toggleAnimations = useSettingsStore((s) => s.toggleAnimations);
  const toggleAutoQueen = useSettingsStore((s) => s.toggleAutoQueen);
  const setLocalName = useSettingsStore((s) => s.setLocalName);
  const resetSettings = useSettingsStore((s) => s.resetSettings);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-bold">Настройки</h1>

      <div className="mt-6 flex flex-col gap-4">
        <Section title="Звук">
          <Toggle checked={sound} onChange={toggleSound} label="Звуковые эффекты" />
          <label className="mt-3 flex items-center gap-3 rounded bg-panel-deep px-4 py-3">
            <span className="text-sm font-semibold">Громкость</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(volume * 100)}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              className="flex-1 accent-[#81b64c]"
            />
            <span className="w-10 text-right font-clock text-sm">{Math.round(volume * 100)}%</span>
          </label>
        </Section>

        <Section title="Доска">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {BOARD_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setBoardTheme(t.id)}
                className={`flex items-center gap-3 rounded border px-3 py-2.5 text-left transition ${
                  boardTheme === t.id
                    ? 'border-accent bg-accent/10'
                    : 'border-edge bg-panel-deep hover:border-accent/50'
                }`}
              >
                <span
                  className="grid h-9 w-9 shrink-0 grid-cols-2 overflow-hidden rounded shadow-[inset_0_0_0_1px_rgba(0,0,0,0.4)]"
                  title="Так будет выглядеть доска"
                >
                  <span style={squareBackground(t, 'light')} />
                  <span style={squareBackground(t, 'dark')} />
                </span>
                <span className="text-sm font-semibold">{t.name}</span>
              </button>
            ))}
          </div>
          <div className="mt-3">
            <Toggle checked={animations} onChange={toggleAnimations} label="Анимация ходов" />
          </div>
          <div className="mt-2">
            <Toggle checked={autoQueen} onChange={toggleAutoQueen} label="Авто-превращение в ферзя" />
          </div>
        </Section>

        <Section title="Локальная партия (Pass & Play)">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
              Имя белых
              <input
                value={localNames.white}
                maxLength={20}
                onChange={(e) => setLocalName('white', e.target.value)}
                placeholder="Белые"
                className="rounded bg-panel-deep px-3 py-2 outline-none focus:ring-1 focus:ring-accent"
              />
            </label>
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
              Имя чёрных
              <input
                value={localNames.black}
                maxLength={20}
                onChange={(e) => setLocalName('black', e.target.value)}
                placeholder="Черные"
                className="rounded bg-panel-deep px-3 py-2 outline-none focus:ring-1 focus:ring-accent"
              />
            </label>
          </div>
          <p className="mt-2 text-xs text-ink-dim">
            Имена отображаются в карточках игроков при игре на одном устройстве.
          </p>
        </Section>

        <Section title="Прогресс">
          <p className="text-sm text-ink-dim">
            Уроков пройдено: <b className="text-ink">{completedLessons.length}</b> из {LESSONS.length}.
            Прогресс хранится в этом браузере.
          </p>
        </Section>

        <button
          type="button"
          onClick={() => {
            if (confirm('Сбросить все настройки? Прогресс уроков будет удалён.')) resetSettings();
          }}
          className="rounded border border-danger px-4 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10"
        >
          Сбросить настройки и прогресс
        </button>
      </div>
    </div>
  );
}
