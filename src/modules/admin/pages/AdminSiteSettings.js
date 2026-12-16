import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { adminListFeatures, adminUpdateFeature } from '../../../shared/config/api';
import { useAsync } from '../../../shared/hooks/useAsync';
import AdminShell from '../components/AdminShell';
import { useDialog } from '../../../shared/context/DialogContext';

// `off` finishes the confirmation "Turn off X?" with what visitors lose.
const GROUPS = [
  {
    title: 'Experiences',
    settings: [
      { key: 'tours', text: 'Tour listings, destination pages, search and the wishlist.', off: 'Visitors will not see any tours. Enquiries, new bookings and online payments stop too.' },
      { key: 'thingsToDo', text: 'Activities and restaurants.', off: 'Visitors will not see activities or restaurants. You can still edit them here in admin.' },
      { key: 'events', text: 'The events list, the calendar and event pages.', off: 'Visitors will not see any events. You can still edit them here in admin.' },
      { key: 'agencies', text: 'Agency pages, agency sign-up, invitations and the agency desk.', off: 'Agencies lose access to their pages and desk until you turn this on again.' }
    ]
  },
  {
    title: 'Bookings and payments',
    settings: [
      { key: 'payments', text: 'Travelers pay for tours with a listed price by card on the site.', off: 'Travelers pay guides directly. A card payment already under way can still finish.' },
      { key: 'travellerContact', text: 'After confirming a booking, the guide sees the traveler’s email address.', off: 'Guides will not see the email address on confirmed bookings.' }
    ]
  },
  {
    title: 'Shop',
    settings: [
      { key: 'shop', text: 'The product pages.', off: 'Visitors will not see any products, and the cart closes too. You can still edit products here in admin.' },
      { key: 'cart', text: 'Add to cart for products and event tickets, and the cart itself. There is no shop checkout yet.', off: 'Visitors can browse products but cannot add them to a cart. Saved carts are kept.' }
    ]
  },
  {
    title: 'Content and conversation',
    settings: [
      { key: 'articles', text: 'The Articles pages and the stories on the home page.', off: 'Visitors will not see any articles. You can still write them here in admin.' },
      { key: 'messages', text: 'The inbox, and the buttons to message a guide or agency.', off: 'Travelers cannot message guides or agencies, and enquiries stop too. Existing messages are kept but hidden.' },
      { key: 'reviews', text: 'Ratings and reviews on tours and guides.', off: 'Ratings and reviews are hidden, and travelers cannot write new ones.' }
    ]
  },
  {
    title: 'Guide tools',
    settings: [
      { key: 'guideDashboardV2', text: 'The new guide home page. When off, guides get the older dashboard.', off: 'Guides go back to the older dashboard.' }
    ]
  }
];

// Enquiries and direct bookings are two switches in the API, but only one can be used at a time.
const ARRANGE_MODES = [
  { key: 'enquiries', label: 'Enquiries', text: 'Travelers contact a guide or ask about a tour, and agree the trip in chat. Needs Tours and Messages.', confirm: 'Travelers will send enquiries and agree trips in chat. They can no longer request a date directly.' },
  { key: 'bookings', label: 'Direct bookings', text: 'Travelers request a date on the tour page and the guide confirms it. Guides can record cash or bank payments. Needs Tours.', confirm: 'Travelers will request a date on the tour page instead of sending an enquiry.' },
  { key: 'off', label: 'Off', text: 'Travelers cannot arrange a tour on the site.', confirm: 'Travelers cannot send new enquiries or request dates.' }
];

const arrangeMode = (byKey) => (byKey.enquiries.enabled ? 'enquiries' : byKey.bookings.enabled ? 'bookings' : 'off');

const changedText = (setting) => {
  if (!setting.updatedAt) return 'Not changed yet';
  const when = new Date(setting.updatedAt);
  const date = Number.isNaN(when.getTime()) ? '' : when.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `Changed ${date}${setting.updatedBy ? ` by ${setting.updatedBy}` : ''}`;
};

function SettingRow({ setting, text, saving, onToggle }) {
  const { key, label, enabled, active, blockedReason } = setting;
  const locked = !enabled && Boolean(blockedReason);
  return (
    <li className="flex items-start justify-between gap-6 px-6 py-5">
      <div className="min-w-0">
        <p id={`setting-${key}`} className="font-medium text-gray-900">{label}</p>
        <p id={`setting-${key}-text`} className="mt-1 text-sm text-gray-600">{text}</p>
        {blockedReason && (
          <p className="mt-1 text-sm font-semibold text-gray-900">
            {enabled ? `Not active. ${blockedReason}.` : `${blockedReason}.`}
          </p>
        )}
        <p className="mt-1 text-xs text-gray-500">{changedText(setting)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="text-sm text-gray-700" aria-hidden="true">{enabled ? (active ? 'On' : 'Waiting') : 'Off'}</span>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby={`setting-${key}`}
          aria-describedby={`setting-${key}-text`}
          disabled={saving || locked}
          onClick={() => onToggle(setting)}
          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
            enabled ? 'bg-green-600' : 'bg-gray-400'
          }`}
        >
          <span style={{ backgroundColor: '#fff' }} className={`inline-block h-5 w-5 rounded-full shadow transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </div>
    </li>
  );
}

function ArrangeModes({ byKey, saving, onChoose }) {
  const current = arrangeMode(byKey);
  return (
    <fieldset className="mb-6 rounded-lg bg-white shadow" disabled={saving}>
      <legend className="sr-only">How travelers arrange a tour</legend>
      <h2 aria-hidden="true" className="border-b border-gray-200 px-6 py-4 text-lg font-medium text-gray-900">How travelers arrange a tour</h2>
      <div className="divide-y divide-gray-200">
        {ARRANGE_MODES.map(({ key, label, text }) => {
          const reason = byKey[key]?.blockedReason;
          const selected = current === key;
          return (
            <div key={key} className="flex items-start gap-4 px-6 py-5">
              <input
                id={`arrange-${key}`}
                type="radio"
                name="arrange-mode"
                className="mt-1 h-5 w-5"
                checked={selected}
                disabled={!selected && Boolean(reason)}
                aria-describedby={`arrange-${key}-text`}
                onChange={() => onChoose(key)}
              />
              <div>
                <label htmlFor={`arrange-${key}`} className="font-medium text-gray-900">{label}</label>
                <p id={`arrange-${key}-text`} className="mt-1 text-sm text-gray-600">{text}</p>
                {reason && <p className="mt-1 text-sm font-semibold text-gray-900">{selected ? `Not active. ${reason}.` : `${reason}.`}</p>}
                {byKey[key] && <p className="mt-1 text-xs text-gray-500">{changedText(byKey[key])}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

function SettingsList() {
  const { token } = useAuth();
  const { refresh } = useFeatures();
  const { confirm } = useDialog();
  const loaded = useAsync((signal) => adminListFeatures(token, signal), [token]);
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState('');
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (loaded.data) setSettings(loaded.data);
  }, [loaded.data]);

  const save = async (key, enabled, text) => {
    setSaving(key);
    setNotice(null);
    try {
      setSettings(await adminUpdateFeature(key, enabled, token));
      await refresh();
      setNotice({ ok: true, text: `${text}. Visitors see the change within a minute or so.` });
    } catch (error) {
      setNotice({ ok: false, text: error.message || 'Could not save. Please try again.' });
      loaded.reload();
    } finally {
      setSaving('');
    }
  };

  const toggle = async (setting) => {
    const next = !setting.enabled;
    const info = GROUPS.flatMap((group) => group.settings).find((item) => item.key === setting.key);
    if (!next && !(await confirm({ title: `Turn off ${setting.label}?`, message: info.off, confirmLabel: 'Turn off', danger: true }))) return;
    await save(setting.key, next, `${setting.label}: ${next ? 'on' : 'off'}`);
  };

  const chooseMode = async (mode) => {
    const byKey = Object.fromEntries(settings.map((setting) => [setting.key, setting]));
    const { label, confirm: message } = ARRANGE_MODES.find((item) => item.key === mode);
    const stopsPayments = mode !== 'bookings' && byKey.payments?.enabled;
    if (!(await confirm({
      title: mode === 'off' ? 'Stop new enquiries and bookings?' : `Switch to ${label}?`,
      message: `${message} Trips already under way keep going as they are.${stopsPayments ? ' Online payments will be turned off too.' : ''}`,
      confirmLabel: mode === 'off' ? 'Turn off' : 'Switch',
      danger: mode === 'off'
    }))) return;
    // The API switches the other one off, so there is no moment with both or neither.
    if (mode === 'off') await save(arrangeMode(byKey), false, 'New enquiries and bookings: off');
    else await save(mode, true, `Travelers now use ${label}`);
  };

  if (!settings) {
    if (loaded.loading) return <p className="text-gray-600">Loading settings…</p>;
    return (
      <div role="alert" className="rounded-lg bg-white p-6 shadow">
        <p className="text-gray-800">{loaded.error?.message || 'Could not load the settings.'}</p>
        <button type="button" className="btn-outline mt-4" onClick={loaded.reload}>Try again</button>
      </div>
    );
  }

  const byKey = Object.fromEntries(settings.map((setting) => [setting.key, setting]));
  return (
    <>
      <div aria-live="polite">
        {notice && (
          <p className={`mb-6 rounded-md border p-4 text-sm ${notice.ok ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
            {notice.text}
          </p>
        )}
      </div>
      {GROUPS.map((group) => (
        <React.Fragment key={group.title}>
        {group.title === 'Bookings and payments' && byKey.enquiries && byKey.bookings && (
          <ArrangeModes byKey={byKey} saving={Boolean(saving)} onChoose={chooseMode} />
        )}
        <section className="mb-6 rounded-lg bg-white shadow">
          <h2 className="border-b border-gray-200 px-6 py-4 text-lg font-medium text-gray-900">{group.title}</h2>
          <ul className="divide-y divide-gray-200">
            {group.settings.filter(({ key }) => byKey[key]).map(({ key, text }) => (
              <SettingRow key={key} setting={byKey[key]} text={text} saving={Boolean(saving)} onToggle={toggle} />
            ))}
          </ul>
        </section>
        </React.Fragment>
      ))}
    </>
  );
}

export default function AdminSiteSettings() {
  return (
    <AdminShell title="Site Settings" description="Turn parts of the site on or off for everyone. Nothing is deleted when you turn a feature off.">
      <SettingsList />
    </AdminShell>
  );
}
