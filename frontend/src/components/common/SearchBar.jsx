import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiSearch } from 'react-icons/hi';
import { useAuth } from '../../context/AuthContext';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    // Navigate to claims with search param
    const basePath = user?.role === 'tpa_manager' ? '/manager/claims' : user?.role === 'tpa_processor' ? '/processor/history' : '/intake/submissions';
    navigate(`${basePath}?q=${encodeURIComponent(query)}`);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="relative">
      {open ? (
        <form onSubmit={handleSearch} className="flex items-center">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => !query && setOpen(false)}
            placeholder="Search claims..."
            className="w-64 px-3 py-1.5 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal"
          />
        </form>
      ) : (
        <button onClick={() => setOpen(true)} className="p-2 rounded-lg hover:bg-dark-700 text-dark-400 transition-colors">
          <HiSearch className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
