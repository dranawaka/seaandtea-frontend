import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { getAdminContactDetails, saveAdminContactDetails } from '../../../shared/config/api';

const MAX_ITEMS = 6;

const blank = () => ({ value: '', visible: true });

const asList = (items) => {
  const rows = Array.isArray(items)
    ? items
      .map((item) => ({
        value: typeof item?.value === 'string' ? item.value : '',
        visible: item?.visible !== false
      }))
      .slice(0, MAX_ITEMS)
    : [];
  return rows.length > 0 ? rows : [blank()];
};

const asAddress = (address) => ({
  value: typeof address?.value === 'string' ? address.value : '',
  visible: Boolean(address?.visible)
});

function DetailList({ legend, items, onChange, addLabel, showLabel }) {
  const update = (index, patch) => {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  };

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-gray-900">{legend}</legend>
      {items.map((item, index) => (
        <div key={`${legend}-${index}`} className="rounded-lg border border-gray-200 p-3">
          <label className="block text-sm text-gray-700">
            {legend} {index + 1}
            <input
              className="input-field mt-1"
              value={item.value}
              onChange={(event) => update(index, { value: event.target.value })}
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={item.visible}
                onChange={(event) => update(index, { visible: event.target.checked })}
              />
              {showLabel}
            </label>
            {items.length > 1 && (
              <button
                type="button"
                className="text-sm font-semibold text-red-700"
                onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
              >
                Remove
              </button>
            )}
          </div>
        </div>
      ))}
      {items.length < MAX_ITEMS && (
        <button type="button" className="text-sm font-semibold text-primary-700" onClick={() => onChange([...items, blank()])}>
          {addLabel}
        </button>
      )}
    </fieldset>
  );
}

export default function AdminContactDetails({ token }) {
  const [emails, setEmails] = useState([blank()]);
  const [phones, setPhones] = useState([blank()]);
  const [address, setAddress] = useState({ value: '', visible: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    setLoading(true);
    getAdminContactDetails(token)
      .then((data) => {
        if (cancelled) return;
        setEmails(asList(data?.emails));
        setPhones(asList(data?.phones));
        setAddress(asAddress(data?.address));
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load contact details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const data = await saveAdminContactDetails(token, { emails, phones, address });
      setEmails(asList(data?.emails));
      setPhones(asList(data?.phones));
      setAddress(asAddress(data?.address));
      setSaved(true);
    } catch (err) {
      setError(err.message || 'Could not save contact details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="mb-8 rounded-xl border border-gray-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-gray-900">Details on the site</h2>
      <p className="mt-1 text-sm text-gray-600">
        Uncheck a detail to keep it here without showing it. An unchecked address stays off the contact page and the footer.
      </p>
      {loading && <p className="mt-4 text-gray-600">Loading contact details…</p>}
      {!loading && (
        <div className="mt-4 space-y-6">
          <DetailList
            legend="Email"
            items={emails}
            onChange={setEmails}
            addLabel="Add an email"
            showLabel="Show this email on the site"
          />
          <DetailList
            legend="Phone number"
            items={phones}
            onChange={setPhones}
            addLabel="Add a phone number"
            showLabel="Show this phone number on the site"
          />
          <div>
            <label className="block text-sm font-semibold text-gray-900" htmlFor="site-address">
              Address
            </label>
            <textarea
              id="site-address"
              className="input-field mt-1"
              rows={3}
              maxLength={400}
              value={address.value}
              onChange={(event) => setAddress((current) => ({ ...current, value: event.target.value }))}
            />
            <label className="mt-2 inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={address.visible}
                onChange={(event) => setAddress((current) => ({ ...current, visible: event.target.checked }))}
              />
              Show address on the site
            </label>
          </div>
          {error && (
            <p className="flex items-center text-red-700" role="alert">
              <AlertCircle className="mr-2 h-5 w-5" />
              {error}
            </p>
          )}
          {saved && (
            <p className="flex items-center text-green-800" role="status">
              <CheckCircle className="mr-2 h-5 w-5" />
              Saved. Hidden details stay off the public site.
            </p>
          )}
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save contact details'}
          </button>
        </div>
      )}
    </form>
  );
}
