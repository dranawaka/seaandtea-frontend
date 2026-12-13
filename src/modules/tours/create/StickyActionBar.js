export default function StickyActionBar({
  step,
  total = 6,
  saving,
  onPrevious,
  onSave,
  onNext,
  nextLabel
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <button type="button" onClick={onSave} disabled={saving} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {saving ? 'Saving…' : 'Save Draft'}
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={onPrevious} disabled={step === 1} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-40">
            Previous
          </button>
          <button type="button" onClick={onNext} disabled={saving} className="rounded-lg bg-primary-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {nextLabel || (step === total ? 'Publish Tour' : `Next: step ${step + 1}`)}
          </button>
        </div>
      </div>
    </div>
  );
}
