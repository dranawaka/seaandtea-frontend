import React from 'react';

/** The traveller's side of agreeing a trip. Also shown outside the chat, for when Messages is switched off. */
export default function TravellerArrangement({ status, arrangedState, onAct, note }) {
  if (status === 'CONFIRMED' && arrangedState === 'PROPOSED_BY_PROVIDER') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-gray-900">
        <p>The guide marked this trip as arranged. Confirm if that is right.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="btn-primary min-h-[40px] px-4 py-2" onClick={() => onAct('confirm-arranged')}>Yes, that&apos;s right</button>
          <button type="button" className="btn-outline min-h-[40px] px-4 py-2" onClick={() => onAct('dispute', { note: note || '' })}>That is not right</button>
        </div>
      </div>
    );
  }
  if (status === 'REPLIED' && !['PROPOSED_BY_TRAVELLER', 'CONFIRMED_BY_BOTH'].includes(arrangedState)) {
    return <button type="button" className="btn-outline min-h-[40px] px-4 py-2" onClick={() => onAct('claim')}>We arranged this</button>;
  }
  return null;
}
