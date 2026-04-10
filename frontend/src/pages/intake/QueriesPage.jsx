import { useState, useEffect } from 'react';
import { HiQuestionMarkCircle, HiRefresh, HiFilter, HiInbox } from 'react-icons/hi';
import toast from 'react-hot-toast';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/ui/Button';
import SearchInput from '../../components/ui/SearchInput';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import Badge from '../../components/ui/Badge';
import QueryThread from '../../components/intake/QueryThread';
import { getMyQueries, respondToQuery } from '../../api/claims';

export default function QueriesPage() {
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('open'); // 'open' | 'resolved' | 'all'
  const [replyingTo, setReplyingTo] = useState(null);

  const fetchQueries = () => {
    setLoading(true);
    getMyQueries()
      .then((res) => {
        const list = res.data || res || [];
        setQueries(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        setQueries([]);
        toast.error('Failed to load queries');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchQueries();
  }, []);

  const handleReply = async (query, replyData) => {
    setReplyingTo(query._id);
    try {
      const formData = new FormData();
      formData.append('message', replyData.message);
      if (replyData.attachments?.length > 0) {
        replyData.attachments.forEach((file) => {
          formData.append('attachments', file);
        });
      }

      await respondToQuery(query.claimId || query.claim?._id, query._id, formData);
      toast.success('Reply sent successfully');
      fetchQueries();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setReplyingTo(null);
    }
  };

  // Filtering
  const filtered = queries.filter((q) => {
    // Status filter
    if (filter === 'open' && q.status === 'resolved') return false;
    if (filter === 'resolved' && q.status !== 'resolved') return false;

    // Search filter
    if (search) {
      const s = search.toLowerCase();
      const claimNum = (q.claimNumber || q.claimId || '').toLowerCase();
      const msg = (q.message || '').toLowerCase();
      const queryType = (q.queryType || '').toLowerCase();
      return claimNum.includes(s) || msg.includes(s) || queryType.includes(s);
    }
    return true;
  });

  const openCount = queries.filter((q) => q.status !== 'resolved').length;
  const resolvedCount = queries.filter((q) => q.status === 'resolved').length;

  return (
    <div style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Queries from Processors"
        description="Respond to queries raised by claims processors"
        actions={
          <Button variant="secondary" size="sm" onClick={fetchQueries} disabled={loading}>
            <HiRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        }
      />

      {/* Stats Bar */}
      <div className="glass p-4 mb-6 flex items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-amber-400" />
          <span className="text-sm text-dark-300">{openCount} Open</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-sm text-dark-300">{resolvedCount} Resolved</span>
        </div>
        <div className="flex-1" />
        <span className="text-xs text-dark-500">{queries.length} total queries</span>
      </div>

      {/* Filters and Search */}
      <div className="flex items-center gap-3 mb-6">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by claim number, message..."
          className="flex-1 max-w-sm"
        />
        <div className="flex items-center gap-1 p-1 bg-dark-800 rounded-lg border border-dark-700">
          {[
            { value: 'open', label: 'Open', count: openCount },
            { value: 'resolved', label: 'Resolved', count: resolvedCount },
            { value: 'all', label: 'All', count: queries.length },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-3 py-1.5 text-sm rounded-md transition-all duration-200 ${
                filter === f.value
                  ? 'bg-dark-700 text-accent-teal shadow-sm'
                  : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              {f.label}
              <span className="ml-1.5 text-xs opacity-60">({f.count})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Query List */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass p-5 space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-20" />
              </div>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={filter === 'open' ? HiInbox : HiQuestionMarkCircle}
          title={
            filter === 'open'
              ? 'No open queries'
              : filter === 'resolved'
              ? 'No resolved queries'
              : 'No queries found'
          }
          description={
            filter === 'open'
              ? 'All queries have been resolved. Great job!'
              : search
              ? 'Try adjusting your search terms'
              : 'No queries have been raised on your claims yet'
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((query) => (
            <QueryThread
              key={query._id}
              query={query}
              onReply={(replyData) => handleReply(query, replyData)}
              loading={replyingTo === query._id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
