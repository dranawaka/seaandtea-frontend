import React from 'react';
import { Link } from 'react-router-dom';
import { DISCLAIMER, HOW_STEPS } from '../utils/policy';

export default function HowEnquiriesWork() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-semibold text-gray-900">How enquiries work</h1>
      <ol className="my-4 list-decimal space-y-2 pl-5 text-gray-800">
        {HOW_STEPS.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <p className="text-gray-800">{DISCLAIMER}</p>
      <Link className="mt-4 inline-flex text-primary-700" to="/trips">Your trips</Link>
    </div>
  );
}
