import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import GuideCardPhotoEditor from './GuideCardPhotoEditor';

function Harness({ dailyRate = '60', hourlyRate = '' }) {
  const [crop, setCrop] = useState({ x: 50, y: 50, zoom: 100 });
  return (
    <GuideCardPhotoEditor
      url="https://cdn.example/guide.jpg"
      alt="Lakshan jayasinghe"
      name="Lakshan jayasinghe"
      badgeLabel="Certified Guide"
      dailyRate={dailyRate}
      hourlyRate={hourlyRate}
      focusX={crop.x}
      focusY={crop.y}
      zoom={crop.zoom}
      onChange={(x, y, zoom) => setCrop({ x, y, zoom })}
    />
  );
}

function stageImage() {
  return screen.getByRole('img', { name: 'Lakshan jayasinghe' });
}

test('anchors, arrow keys, zoom, and reset stay in sync', () => {
  render(<Harness />);

  expect(screen.getByText('Lakshan jayasinghe')).toBeInTheDocument();
  expect(screen.getByText('Certified Guide')).toBeInTheDocument();
  expect(screen.getByText('$60 / day')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reset to center' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Center' })).toHaveAttribute('aria-pressed', 'true');
  expect(stageImage().style.objectPosition).toBe('50% 50%');
  expect(stageImage().style.transform).toBe('');

  fireEvent.click(screen.getByRole('button', { name: 'Top left' }));
  expect(screen.getByLabelText('X (%)')).toHaveValue(0);
  expect(screen.getByLabelText('Y (%)')).toHaveValue(0);
  expect(screen.getByRole('button', { name: 'Top left' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Reset to center' })).toBeEnabled();
  expect(stageImage().style.objectPosition).toBe('0% 0%');

  const stage = screen.getByRole('group', { name: /drag to pan the photo/i });
  fireEvent.keyDown(stage, { key: 'ArrowRight' });
  expect(screen.getByLabelText('X (%)')).toHaveValue(1);
  fireEvent.keyDown(stage, { key: 'ArrowDown', shiftKey: true });
  expect(screen.getByLabelText('Y (%)')).toHaveValue(5);

  fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), { target: { value: '150' } });
  expect(screen.getByText('150%')).toBeInTheDocument();
  expect(stageImage().style.transform).toBe('scale(1.5)');

  fireEvent.change(screen.getByLabelText('X (%)'), { target: { value: '40' } });
  expect(screen.getByLabelText('X (%)')).toHaveValue(40);
  expect(stageImage().style.objectPosition).toBe('40% 5%');

  fireEvent.click(screen.getByRole('button', { name: 'Reset to center' }));
  expect(screen.getByLabelText('X (%)')).toHaveValue(50);
  expect(screen.getByLabelText('Y (%)')).toHaveValue(50);
  expect(screen.getByText('100%')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reset to center' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Center' })).toHaveAttribute('aria-pressed', 'true');
  expect(stageImage().style.transform).toBe('');
});

test('uses the hourly rate when a daily rate is empty', () => {
  render(<Harness dailyRate="" hourlyRate="25" />);
  expect(screen.getByText('$25 / hr')).toBeInTheDocument();
});
