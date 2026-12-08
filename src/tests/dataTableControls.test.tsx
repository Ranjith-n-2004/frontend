import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DataTable, DataTableColumn } from '../components/ui/DataTable';

interface IsolatedTestRow {
  id: string;
  code: string;
  metric: number;
}

const ISOLATED_ROWS: IsolatedTestRow[] = Array.from({ length: 7 }, (_, i) => ({
  id: `test-row-${i + 1}`,
  code: `ITEM-${String(7 - i).padStart(2, '0')}`,
  metric: (i + 1) * 10,
}));

const COLUMNS: DataTableColumn<IsolatedTestRow>[] = [
  {
    key: 'code',
    label: 'Code',
    sortable: true,
    sortValue: (r) => r.code,
    render: (r) => r.code,
  },
  {
    key: 'metric',
    label: 'Metric',
    align: 'right',
    sortable: true,
    sortValue: (r) => r.metric,
    render: (r) => r.metric,
  },
];

describe('Reusable DataTable Search, Sorting, and Pagination', () => {
  it('supports client-side search, column sorting, and pagination with isolated test fixtures', async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        rows={ISOLATED_ROWS}
        columns={COLUMNS}
        getRowKey={(r) => r.id}
        state="success"
        pageSizeDefault={5}
        searchPlaceholder="Search test items..."
        searchFilter={(r, q) => r.code.toLowerCase().includes(q)}
        emptyTitle="Empty"
        emptyDescription="Empty"
      />,
    );

    expect(screen.getByText(/Showing 1–5 of 7/i)).toBeInTheDocument();
    expect(screen.getByText('ITEM-07')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next page/i }));
    expect(screen.getByText(/Showing 6–7 of 7/i)).toBeInTheDocument();
    expect(screen.getByText('ITEM-01')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Code/i }));
    expect(screen.getByText('ITEM-01')).toBeInTheDocument();

    const search = screen.getByPlaceholderText(/Search test items/i);
    await user.type(search, 'ITEM-03');
    expect(screen.getByText(/Showing 1–1 of 1/i)).toBeInTheDocument();
    expect(screen.getByText('ITEM-03')).toBeInTheDocument();
  });
});
