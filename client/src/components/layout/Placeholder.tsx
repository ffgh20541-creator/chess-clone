interface PlaceholderProps {
  title: string;
  step?: number;
}

/** Временная заглушка страницы — будет заменена на соответствующем шаге плана. */
export function Placeholder({ title, step }: PlaceholderProps) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="rounded-lg border border-edge bg-panel p-8">
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-ink-dim">
          {step === undefined
            ? 'Страница в разработке.'
            : `Раздел будет реализован на Шаге ${step} согласно плану разработки.`}
        </p>
      </div>
    </div>
  );
}
