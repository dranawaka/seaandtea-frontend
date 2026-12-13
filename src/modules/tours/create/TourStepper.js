const STEPS = [
  ['Basic Information', 'Title, description, category'],
  ['Details & Pricing', 'Duration, group size, pricing tiers'],
  ['Logistics & Route', 'Meeting point, hotel pickup, map'],
  ['Highlights & Inclusions', 'Included, excluded, languages, what to bring'],
  ['Images & Media', 'Photos, gallery, video link'],
  ['Review & Publish', 'Preview, live test']
];

export default function TourStepper({ current, counts, opened, onJump }) {
  return (
    <ol className="grid grid-cols-2 gap-2 md:grid-cols-6">
      {STEPS.map(([title, detail], index) => {
        const number = index + 1;
        const active = number === current;
        const done = number < current && !counts[number];
        const clickable = number === current || opened[number];
        return (
          <li key={title}>
            <button
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onJump(number)}
              className={`flex h-full w-full items-start gap-2 rounded-xl border px-2 py-2 text-left ${active ? 'border-primary-700 bg-primary-800 text-white' : done ? 'border-green-200 bg-white' : 'border-gray-200 bg-white'} ${clickable ? '' : 'cursor-default opacity-70'}`}
            >
              <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${active ? 'bg-white text-primary-800' : done ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                {done ? '✓' : number}
              </span>
              <span className="min-w-0">
                <span className={`block text-xs font-bold leading-tight ${active ? 'text-white' : 'text-ink'}`}>{number}. {title}</span>
                <span className={`block text-[11px] leading-tight ${active ? 'text-white/80' : 'text-gray-500'}`}>{detail}</span>
                {counts[number] > 0 && opened[number] && (
                  <span className={`mt-1 inline-block text-[11px] font-bold ${active ? 'text-amber-200' : 'text-amber-700'}`}>{counts[number]} to finish</span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
