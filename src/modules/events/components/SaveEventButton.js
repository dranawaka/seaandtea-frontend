import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { removeEventInterest, saveEventInterest } from '../../../shared/config/api';

const SaveEventButton = ({ slug, saved, count, onChange, iconOnly = false }) => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [pressed, setPressed] = useState(Boolean(saved));
  const [shownCount, setShownCount] = useState(count);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (!token) {
      sessionStorage.setItem('postLoginPath', window.location.pathname + window.location.search);
      navigate('/login');
      return;
    }
    const next = !pressed;
    setPressed(next);
    setBusy(true);
    try {
      const result = next ? await saveEventInterest(slug, token) : await removeEventInterest(slug, token);
      setPressed(result.saved);
      setShownCount(result.count);
      if (onChange) onChange(result);
    } catch (error) {
      setPressed(!next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className="btn-outline inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2" aria-pressed={pressed} disabled={busy} onClick={toggle}>
      <Heart aria-hidden="true" className={`h-4 w-4 ${pressed ? 'fill-current text-red-700' : ''}`} />
      <span className={iconOnly ? 'sr-only' : ''}>{pressed ? 'Saved' : 'Save'}</span>
      {!iconOnly && shownCount != null && <span className="text-sm">{shownCount} people saved this</span>}
    </button>
  );
};

export default SaveEventButton;
