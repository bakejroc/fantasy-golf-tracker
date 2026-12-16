// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as XLSX from 'xlsx';
import { LineupImportPanel } from './LineupImportPanel';

const submit = vi.fn(async () => true);
const existing = {
  id: 'one',
  name: 'Lineup 1',
  manager: 'Test',
  golferIds: ['A', 'B', 'C', 'D', 'E', 'F'],
  createdAt: '',
  updatedAt: '',
};
const choose = async () => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([Array(6).fill('G'), ['A', 'B', 'C', 'D', 'E', 'F'], ['A', 'A', 'B', 'C', 'D', 'E']]),
    'Teams',
  );
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([
      ['Player', 'Exposure%', 'Proj Own%', 'EXC Price', 'Stake', 'To Win'],
      ['A', 0.55, 0.2, 3, 2, 6],
    ]),
    'Exposure',
  );
  const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' });
  const result = render(
    <LineupImportPanel
      currentTeams={[existing]}
      requireReplaceConfirmation
      targetSlateLabel="Opener"
      onAppendTeams={submit}
      onReplaceTeams={vi.fn(async () => true)}
    />,
  );
  fireEvent.change(result.container.querySelector('input[type=file]')!, {
    target: { files: [{ name: 'test.xlsx', arrayBuffer: async () => bytes }] },
  });
  await screen.findByText(/1 invalid row/);
  expect(screen.getByText(/1 lineup repeats/)).toBeTruthy();
};

beforeEach(() => {
  vi.clearAllMocks();
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
});
afterEach(cleanup);

it.each([false, true])('requires explicit confirmation and honours Sheet 2 opt-in (%s)', async (include) => {
  await choose();
  if (include) fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByText('Append lineups'));
  expect(screen.getByRole('dialog').textContent).toContain('Opener · 1 → 2');
  expect(submit).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Confirm append'));
  await waitFor(() => expect(submit).toHaveBeenCalledOnce());
  expect(submit).toHaveBeenCalledWith(
    [expect.objectContaining({ name: 'Lineup 2', golferIds: existing.golferIds })],
    include
      ? {
          exposures: [expect.objectContaining({ ourExposure: 55 })],
          outrightPositions: [expect.objectContaining({ netResult: 4 })],
        }
      : { exposures: [], outrightPositions: [] },
  );
  expect(await screen.findByText(/Saved 1 lineup/)).toBeTruthy();
});
