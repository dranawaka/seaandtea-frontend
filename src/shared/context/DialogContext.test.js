import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter } from 'react-router-dom';
import { DialogProvider, useDialog } from './DialogContext';

function Page() {
  const { confirm, notify } = useDialog();
  const [answer, setAnswer] = useState('none');
  return (
    <>
      <button type="button" onClick={async () => setAnswer(String(await confirm({ title: 'Delete it?', confirmLabel: 'Delete', danger: true })))}>Open</button>
      <button type="button" onClick={async () => { await notify({ title: 'Not saved' }); setAnswer('seen'); }}>Tell me</button>
      <Link to="/other">Leave</Link>
      <p>Answer: {answer}</p>
    </>
  );
}

const renderPage = () => render(<MemoryRouter><DialogProvider><Page /></DialogProvider></MemoryRouter>);

test('resolves to true only when the person confirms', async () => {
  renderPage();
  fireEvent.click(screen.getByText('Open'));
  expect(screen.getByRole('alertdialog', { name: 'Delete it?' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  expect(await screen.findByText('Answer: true')).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('starts on Cancel, keeps focus inside, and Escape cancels and returns focus', async () => {
  renderPage();
  const opener = screen.getByText('Open');
  opener.focus();
  fireEvent.click(opener);
  const cancel = screen.getByRole('button', { name: 'Cancel' });
  expect(cancel).toHaveFocus();
  fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true });
  expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement, { key: 'Escape' });
  expect(await screen.findByText('Answer: false')).toBeInTheDocument();
  expect(opener).toHaveFocus();
});

test('leaving the page cancels', async () => {
  renderPage();
  fireEvent.click(screen.getByText('Open'));
  fireEvent.click(screen.getByText('Leave'));
  expect(await screen.findByText('Answer: false')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
});

test('a notice has one button', async () => {
  renderPage();
  fireEvent.click(screen.getByText('Tell me'));
  expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(await screen.findByText('Answer: seen')).toBeInTheDocument();
});

test('Escape and Tab still work after a click on the text', async () => {
  renderPage();
  fireEvent.click(screen.getByText('Open'));
  userEvent.click(screen.getByText('Delete it?'));
  expect(screen.getByRole('alertdialog')).toHaveFocus();
  fireEvent.keyDown(document.activeElement, { key: 'Tab', shiftKey: true });
  expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
  userEvent.click(screen.getByText('Delete it?'));
  fireEvent.keyDown(document.activeElement, { key: 'Escape' });
  expect(await screen.findByText('Answer: false')).toBeInTheDocument();
});
