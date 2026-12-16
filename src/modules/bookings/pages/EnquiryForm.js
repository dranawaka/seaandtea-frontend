import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createBooking } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { DISCLAIMER, HOW_STEPS } from '../utils/policy';

export default function EnquiryForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [form, setForm] = useState({
    date: '', adults: 2, children: 0, message: '', pickupLocation: '', languagePref: '', ack: false, website: ''
  });
  const [error, setError] = useState('');

  const set = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      setError('');
      const booking = await createBooking({
        tourId: Number(id),
        date: form.date,
        numberOfPeople: Number(form.adults) + Number(form.children || 0),
        adults: Number(form.adults),
        children: Number(form.children || 0),
        message: form.message,
        pickupLocation: form.pickupLocation,
        languagePref: form.languagePref,
        source: 'FORM',
        kind: 'ENQUIRY',
        ack: form.ack,
        website: form.website
      }, token);
      if (booking.threadId) navigate(`/messages/t/${booking.threadId}`);
      else navigate(`/trips/${booking.reference || booking.id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-3xl font-semibold text-gray-900">Send an enquiry</h1>
      <ol className="my-4 list-decimal space-y-1 pl-5 text-sm text-gray-800">
        {HOW_STEPS.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <p className="mb-4 text-sm text-gray-700">{DISCLAIMER}</p>
      <form className="space-y-3" onSubmit={submit}>
        <label className="block text-sm text-gray-800">Date
          <input required className="input-field" type="date" value={form.date} onChange={set('date')} />
        </label>
        <label className="block text-sm text-gray-800">Adults
          <input required min="1" className="input-field" type="number" value={form.adults} onChange={set('adults')} />
        </label>
        <label className="block text-sm text-gray-800">Children
          <input min="0" className="input-field" type="number" value={form.children} onChange={set('children')} />
        </label>
        <label className="block text-sm text-gray-800">Message
          <textarea required minLength={10} className="input-field min-h-[8rem]" value={form.message} onChange={set('message')} />
        </label>
        <label className="block text-sm text-gray-800">Pickup
          <input className="input-field" value={form.pickupLocation} onChange={set('pickupLocation')} />
        </label>
        <label className="block text-sm text-gray-800">Language
          <input className="input-field" value={form.languagePref} onChange={set('languagePref')} />
        </label>
        <label className="flex items-start gap-2 text-sm text-gray-800">
          <input type="checkbox" checked={form.ack} onChange={set('ack')} />
          I understand that payment is arranged directly with the guide or agency.
        </label>
        <input className="hidden" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} aria-hidden="true" />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" className="btn-primary min-h-[44px]">Send enquiry</button>
        <Link className="ml-3 text-sm text-primary-700" to="/how-enquiries-work">How enquiries work</Link>
      </form>
    </div>
  );
}
