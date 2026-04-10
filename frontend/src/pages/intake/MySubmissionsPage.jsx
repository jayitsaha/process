import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiEye, HiClock, HiDocumentText, HiRefresh } from 'react-icons/hi';
import PageHeader from '../../components/layout/PageHeader';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { PipelineStatusCompact } from '../../components/intake/PipelineStatusIndicator';
import PipelineStatusIndicator from '../../components/intake/PipelineStatusIndicator';
import { getMySubmissions } from '../../api/claims';
import { PHASE_LABELS } from '../../lib/constants';

function formatDate(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatDateShort(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function MySubmissionsPage() {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClaim, setSelectedClaim] = useState(null);

  const fetchSubmissions = () => {
    setLoading(true);
    getMySubmissions()
      .then((res) => {
        const list = res.data || res || [];
        setSubmissions(Array.isArray(list) ? list : []);
      })
      .catch(() => setSubmissions([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const columns = useMemo(
    () => [
      {
        accessorKey: 'claimNumber',
        header: 'Claim #',
        cell: ({ row }) => (
          <span className="font-mono text-accent-teal font-medium">
            {row.original.claimNumber || row.original._id?.slice(-8)}
          </span>
        ),
      },
      {
        accessorKey: 'insurerName',
        header: 'Insurer',
        cell: ({ row }) => (
          <span className="text-dark-200">
            {row.original.insurerName || row.original.insurer?.companyName || '--'}
          </span>
        ),
      },
      {
        accessorKey: 'hospitalName',
        header: 'Hospital',
        cell: ({ row }) => (
          <span className="text-dark-300">
            {row.original.hospitalName || row.original.hospital?.name || '--'}
          </span>
        ),
      },
      {
        accessorKey: 'claimType',
        header: 'Type',
        cell: ({ row }) => {
          const type = row.original.claimType || row.original.phase;
          const label = PHASE_LABELS[type] || type;
          return (
            <Badge variant={type === 'pre_auth' ? 'teal' : 'violet'}>
              {label}
            </Badge>
          );
        },
      },
      {
        accessorKey: 'createdAt',
        header: 'Submitted',
        cell: ({ row }) => (
          <span className="text-dark-400 text-xs flex items-center gap-1">
            <HiClock className="w-3.5 h-3.5" />
            {formatDateShort(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'aiStatus',
        header: 'AI Status',
        cell: ({ row }) => <PipelineStatusCompact status={row.original.status} />,
        enableSorting: false,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedClaim(row.original);
            }}
            className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-500 hover:text-accent-teal transition-colors"
            title="View details"
          >
            <HiEye className="w-4 h-4" />
          </button>
        ),
        enableSorting: false,
      },
    ],
    []
  );

  return (
    <div style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="My Submissions"
        description={`Tracking ${submissions.length} submitted claims`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={fetchSubmissions} disabled={loading}>
              <HiRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button onClick={() => navigate('/intake/new')}>
              Submit New Claim
            </Button>
          </div>
        }
      />

      {loading ? (
        <SkeletonTable rows={8} />
      ) : submissions.length === 0 ? (
        <EmptyState
          icon={HiDocumentText}
          title="No submissions found"
          description="You haven't submitted any claims yet. Start by submitting a new claim."
          action={
            <Button onClick={() => navigate('/intake/new')}>
              Submit New Claim
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={submissions}
          searchable
          searchPlaceholder="Search by claim number, insurer, hospital..."
          pageSize={10}
          onRowClick={(row) => setSelectedClaim(row)}
        />
      )}

      {/* Claim Detail Modal */}
      <Modal
        open={!!selectedClaim}
        onClose={() => setSelectedClaim(null)}
        title={`Claim ${selectedClaim?.claimNumber || selectedClaim?._id?.slice(-8) || ''}`}
        description="Submission details (read-only)"
        size="lg"
      >
        {selectedClaim && (
          <div className="space-y-5">
            {/* Status & Pipeline */}
            <div className="flex items-center gap-3 flex-wrap">
              <StatusBadge status={selectedClaim.status} />
              <PipelineStatusCompact status={selectedClaim.status} />
              {selectedClaim.claimType && (
                <Badge variant={selectedClaim.claimType === 'pre_auth' ? 'teal' : 'violet'}>
                  {PHASE_LABELS[selectedClaim.claimType] || selectedClaim.claimType}
                </Badge>
              )}
            </div>

            {/* Pipeline Progress */}
            {selectedClaim.pipelineStatus && (
              <div className="p-4 bg-dark-800/60 rounded-xl border border-dark-700">
                <h4 className="text-xs font-medium text-dark-400 mb-3 uppercase tracking-wider">Pipeline Progress</h4>
                <PipelineStatusIndicator pipelineStatus={selectedClaim.pipelineStatus} />
              </div>
            )}

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-dark-800/60 rounded-lg">
                <p className="text-xs text-dark-500 mb-1">Insurer</p>
                <p className="text-sm text-dark-200 font-medium">
                  {selectedClaim.insurerName || selectedClaim.insurer?.companyName || '--'}
                </p>
              </div>
              <div className="p-3 bg-dark-800/60 rounded-lg">
                <p className="text-xs text-dark-500 mb-1">Hospital</p>
                <p className="text-sm text-dark-200 font-medium">
                  {selectedClaim.hospitalName || selectedClaim.hospital?.name || '--'}
                </p>
              </div>
              <div className="p-3 bg-dark-800/60 rounded-lg">
                <p className="text-xs text-dark-500 mb-1">Submitted</p>
                <p className="text-sm text-dark-200">{formatDate(selectedClaim.createdAt)}</p>
              </div>
              <div className="p-3 bg-dark-800/60 rounded-lg">
                <p className="text-xs text-dark-500 mb-1">Last Updated</p>
                <p className="text-sm text-dark-200">{formatDate(selectedClaim.updatedAt)}</p>
              </div>
              {selectedClaim.claimedAmount && (
                <div className="p-3 bg-dark-800/60 rounded-lg">
                  <p className="text-xs text-dark-500 mb-1">Claimed Amount</p>
                  <p className="text-sm text-dark-200 font-medium">
                    Rs. {Number(selectedClaim.claimedAmount).toLocaleString('en-IN')}
                  </p>
                </div>
              )}
              {selectedClaim.approvedAmount && (
                <div className="p-3 bg-dark-800/60 rounded-lg">
                  <p className="text-xs text-dark-500 mb-1">Approved Amount</p>
                  <p className="text-sm text-emerald-400 font-medium">
                    Rs. {Number(selectedClaim.approvedAmount).toLocaleString('en-IN')}
                  </p>
                </div>
              )}
            </div>

            {/* Documents */}
            {selectedClaim.documents?.length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-dark-400 mb-2 uppercase tracking-wider">Documents</h4>
                <div className="space-y-1.5">
                  {selectedClaim.documents.map((doc, i) => (
                    <div key={i} className="flex items-center gap-3 px-3 py-2 bg-dark-800/60 rounded-lg">
                      <HiDocumentText className="w-4 h-4 text-accent-teal flex-shrink-0" />
                      <span className="text-sm text-dark-300 truncate flex-1">
                        {doc.originalName || doc.filename || `Document ${i + 1}`}
                      </span>
                      {doc.documentType && (
                        <Badge variant="blue">{doc.documentType}</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Decision */}
            {selectedClaim.decision && (
              <div className="p-4 bg-dark-800/60 rounded-xl border border-dark-700">
                <h4 className="text-xs font-medium text-dark-400 mb-2 uppercase tracking-wider">Decision</h4>
                <p className="text-sm text-dark-200">{selectedClaim.decision.remarks || selectedClaim.decision.reason || 'No remarks'}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
