import { useMemo } from 'react';
import DataTable from '../ui/DataTable';
import Badge from '../ui/Badge';
import { cn } from '../../lib/utils';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function MemberTable({ members = [], loading, onRowClick }) {
  const columns = useMemo(() => [
    {
      accessorKey: 'employeeId',
      header: 'Employee ID',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-accent-teal">{getValue() || '-'}</span>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium text-dark-200">{row.original.name}</p>
          {row.original.relation && (
            <p className="text-xs text-dark-500 capitalize">{row.original.relation}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'age',
      header: 'Age',
      cell: ({ getValue }) => <span className="text-dark-300">{getValue() || '-'}</span>,
    },
    {
      accessorKey: 'gender',
      header: 'Gender',
      cell: ({ getValue }) => (
        <span className="text-dark-300 capitalize">{getValue() || '-'}</span>
      ),
    },
    {
      accessorKey: 'sumInsured',
      header: 'Sum Insured',
      cell: ({ getValue }) => {
        const val = getValue();
        return val
          ? <span className="font-medium text-dark-200">INR {Number(val).toLocaleString('en-IN')}</span>
          : <span className="text-dark-500">-</span>;
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => {
        const val = (getValue() || 'active').toLowerCase();
        const variant = val === 'active' ? 'emerald' : val === 'inactive' ? 'rose' : 'amber';
        return <Badge variant={variant}>{val}</Badge>;
      },
    },
    {
      accessorKey: 'enrollmentDate',
      header: 'Enrolled',
      cell: ({ getValue }) => (
        <span className="text-xs text-dark-400">{formatDate(getValue())}</span>
      ),
    },
  ], []);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-12 rounded-lg bg-dark-700 animate-pulse" />
        ))}
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-dark-400">No members found</p>
        <p className="text-xs text-dark-500 mt-1">Members will appear after onboarding or import</p>
      </div>
    );
  }

  return (
    <DataTable
      columns={columns}
      data={members}
      searchable
      searchPlaceholder="Search members by name, ID..."
      pageSize={15}
      onRowClick={onRowClick}
    />
  );
}
