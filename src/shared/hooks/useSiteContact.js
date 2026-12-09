import { useEffect, useState } from 'react';
import { getSiteContact } from '../config/api';
import { publishedContact } from '../utils/siteContact';

const EMPTY = { emails: [], phones: [], address: '', ready: false };

export function useSiteContact() {
  const [details, setDetails] = useState(EMPTY);

  useEffect(() => {
    let cancelled = false;
    getSiteContact()
      .then((data) => {
        if (!cancelled) setDetails({ ...publishedContact(data), ready: true });
      })
      .catch(() => {
        if (!cancelled) setDetails({ emails: [], phones: [], address: '', ready: true });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return details;
}
