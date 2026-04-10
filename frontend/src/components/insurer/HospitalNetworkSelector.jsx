import { useState, useEffect } from 'react';
import { searchHospitals } from '../../api/hospitals';
import SearchInput from '../ui/SearchInput';
import Badge from '../ui/Badge';
import { cn } from '../../lib/utils';
import {
  HiLocationMarker, HiPhone, HiOfficeBuilding, HiCheckCircle, HiStar
} from 'react-icons/hi';

function HospitalCard({ hospital, isEmpanelled }) {
  return (
    <div className={cn(
      'glass p-4 hover:bg-glass-medium transition-all duration-200',
      isEmpanelled && 'border-emerald-500/30'
    )}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className={cn(
            'p-2.5 rounded-lg flex-shrink-0',
            isEmpanelled ? 'bg-emerald-500/10' : 'bg-dark-800'
          )}>
            <HiOfficeBuilding className={cn(
              'w-5 h-5',
              isEmpanelled ? 'text-emerald-400' : 'text-dark-400'
            )} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-medium text-dark-200 truncate">{hospital.name}</h4>
              {isEmpanelled && (
                <HiCheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              )}
            </div>
            {hospital.address && (
              <div className="flex items-center gap-1.5 mt-1">
                <HiLocationMarker className="w-3.5 h-3.5 text-dark-500 flex-shrink-0" />
                <p className="text-xs text-dark-400 truncate">{hospital.address}</p>
              </div>
            )}
            <div className="flex items-center gap-3 mt-2">
              {hospital.city && (
                <Badge variant="default">{hospital.city}</Badge>
              )}
              {hospital.tier && (
                <Badge variant={hospital.tier === 'tier_1' ? 'teal' : hospital.tier === 'tier_2' ? 'blue' : 'gray'}>
                  {hospital.tier.replace(/_/g, ' ')}
                </Badge>
              )}
              {hospital.nabh_accredited && (
                <Badge variant="emerald">
                  <HiStar className="w-3 h-3 mr-1" />
                  NABH
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          {hospital.phone && (
            <div className="flex items-center gap-1 text-xs text-dark-400">
              <HiPhone className="w-3 h-3" />
              {hospital.phone}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HospitalNetworkSelector({ hospitals = [], loading }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (q.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    try {
      setSearching(true);
      const results = await searchHospitals(q);
      setSearchResults(Array.isArray(results) ? results : results.data || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const empanelledIds = new Set(hospitals.map(h => h._id || h.id));
  const displayHospitals = searchResults !== null ? searchResults : hospitals;

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-dark-700 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <SearchInput
          value={searchQuery}
          onChange={handleSearch}
          placeholder="Search hospitals by name or city..."
          className="flex-1 max-w-md"
        />
        <p className="text-sm text-dark-400">
          <span className="text-dark-200 font-medium">{hospitals.length}</span> empanelled hospitals
        </p>
      </div>

      {searching && (
        <div className="text-center py-6">
          <div className="inline-flex items-center gap-2 text-sm text-dark-400">
            <div className="w-4 h-4 border-2 border-dark-500 border-t-accent-teal rounded-full animate-spin" />
            Searching hospitals...
          </div>
        </div>
      )}

      {!searching && displayHospitals.length === 0 && (
        <div className="text-center py-12">
          <HiOfficeBuilding className="w-10 h-10 text-dark-600 mx-auto mb-3" />
          <p className="text-dark-400">
            {searchQuery ? 'No hospitals found matching your search' : 'No hospitals in this network'}
          </p>
        </div>
      )}

      {!searching && (
        <div className="space-y-3">
          {displayHospitals.map((hospital) => (
            <HospitalCard
              key={hospital._id || hospital.id}
              hospital={hospital}
              isEmpanelled={empanelledIds.has(hospital._id || hospital.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
