import React from 'react';
import SaveEventButton from './SaveEventButton';

const MobileEventBar = ({ event, onPlan }) => (
  <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-gray-700 dark:bg-primary-900 md:hidden">
    <div className="mx-auto flex max-w-6xl items-center gap-2">
      <button type="button" className="btn-primary min-h-[44px] flex-1" onClick={onPlan}>Plan a trip around this event</button>
      <SaveEventButton slug={event.slug} iconOnly />
    </div>
  </div>
);

export default MobileEventBar;
