import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiArrowRight, HiSearch, HiOfficeBuilding, HiShieldCheck, HiDocumentDuplicate } from 'react-icons/hi';
import toast from 'react-hot-toast';
import Select from '../ui/Select';
import Input from '../ui/Input';
import Button from '../ui/Button';
import DocumentUploadZone from './DocumentUploadZone';
import client from '../../api/client';
import { createClaim, suggestDocuments } from '../../api/claims';

export default function ClaimIntakeForm() {
  const navigate = useNavigate();

  // Form state
  const [insurerId, setInsurerId] = useState('');
  const [hospitalId, setHospitalId] = useState('');
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [claimType, setClaimType] = useState('pre_auth');
  const [linkedPreAuthId, setLinkedPreAuthId] = useState('');
  const [preAuthSearch, setPreAuthSearch] = useState('');
  const [files, setFiles] = useState([]);

  // Data state
  const [insurers, setInsurers] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [preAuthClaims, setPreAuthClaims] = useState([]);
  const [suggestedDocs, setSuggestedDocs] = useState([]);

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [loadingInsurers, setLoadingInsurers] = useState(true);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [loadingPreAuth, setLoadingPreAuth] = useState(false);
  const [showHospitalDropdown, setShowHospitalDropdown] = useState(false);
  const [showPreAuthDropdown, setShowPreAuthDropdown] = useState(false);
  const [selectedHospitalName, setSelectedHospitalName] = useState('');

  // Fetch insurers on mount
  useEffect(() => {
    client.get('/insurers')
      .then((res) => {
        const list = res.data?.data || res.data || [];
        setInsurers(list.map((ins) => ({
          value: ins._id,
          label: ins.companyName || ins.name,
        })));
      })
      .catch(() => toast.error('Failed to load insurers'))
      .finally(() => setLoadingInsurers(false));
  }, []);

  // Debounced hospital search
  useEffect(() => {
    if (hospitalSearch.length < 2) {
      setHospitals([]);
      return;
    }
    setLoadingHospitals(true);
    const timer = setTimeout(() => {
      client.get('/hospitals/search', { params: { q: hospitalSearch } })
        .then((res) => {
          const list = res.data?.data || res.data || [];
          setHospitals(list);
          setShowHospitalDropdown(true);
        })
        .catch(() => { })
        .finally(() => setLoadingHospitals(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [hospitalSearch]);

  // Search pre-auth claims
  useEffect(() => {
    if (claimType !== 'final_linked' || preAuthSearch.length < 2) {
      setPreAuthClaims([]);
      return;
    }
    setLoadingPreAuth(true);
    const timer = setTimeout(() => {
      client.get('/claims/my-submissions', { params: { status: 'pre_auth_approved', search: preAuthSearch } })
        .then((res) => {
          const list = res.data?.data || res.data || [];
          setPreAuthClaims(list);
          setShowPreAuthDropdown(true);
        })
        .catch(() => { })
        .finally(() => setLoadingPreAuth(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [preAuthSearch, claimType]);

  // Fetch suggested documents when insurer + claim type change
  useEffect(() => {
    if (!insurerId || !claimType) return;
    suggestDocuments({ insurerId, claimType })
      .then((res) => {
        setSuggestedDocs(res.data?.documents || res.data || []);
      })
      .catch(() => { });
  }, [insurerId, claimType]);

  const handleSelectHospital = (hospital) => {
    setHospitalId(hospital._id);
    setSelectedHospitalName(hospital.name);
    setHospitalSearch(hospital.name);
    setShowHospitalDropdown(false);
  };

  const handleSelectPreAuth = (claim) => {
    setLinkedPreAuthId(claim._id);
    setPreAuthSearch(claim.claimNumber || claim._id.slice(-8));
    setShowPreAuthDropdown(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!insurerId) {
      toast.error('Please select an insurer');
      return;
    }
    if (!hospitalId) {
      toast.error('Please select a hospital');
      return;
    }
    if (files.length === 0) {
      toast.error('Please upload at least one document');
      return;
    }
    if (claimType === 'final_linked' && !linkedPreAuthId) {
      toast.error('Please link a pre-auth claim');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('insurerId', insurerId);
      formData.append('hospitalId', hospitalId);
      formData.append('claimType', claimType === 'final_linked' ? 'final_claim' : claimType);
      // Find the active policy product for this insurer
      const selectedInsurer = insurers.find(i => (i._id || i.id) === insurerId);
      if (selectedInsurer?.policyProductId) {
        formData.append('policyProductId', selectedInsurer.policyProductId);
      }
      if (claimType === 'final_linked') {
        formData.append('linkedPreAuthId', linkedPreAuthId);
      }
      files.forEach((file) => {
        formData.append('documents', file);
      });

      await createClaim(formData);
      toast.success('Claim submitted to AI pipeline successfully!');
      navigate('/intake/submissions');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit claim');
    } finally {
      setSubmitting(false);
    }
  };

  const claimTypeOptions = [
    { value: 'pre_auth', label: 'Pre-Authorization', icon: HiShieldCheck, description: 'Request prior approval before treatment' },
    { value: 'final_linked', label: 'Final Claim (Linked)', icon: HiDocumentDuplicate, description: 'Final claim linked to an approved pre-auth' },
    { value: 'final_claim', label: 'Final Claim (Direct)', icon: HiDocumentDuplicate, description: 'Direct final claim without pre-auth' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Insurer Selection */}
      <div className="glass p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-amber-500/10">
            <HiShieldCheck className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-dark-100">Insurer</h3>
            <p className="text-xs text-dark-500">Select the insurance company</p>
          </div>
        </div>
        <Select
          value={insurerId}
          onChange={(e) => setInsurerId(e.target.value)}
          options={insurers}
          placeholder={loadingInsurers ? 'Loading insurers...' : 'Select insurer'}
          disabled={loadingInsurers}
        />
      </div>

      {/* Hospital Selection */}
      <div className="glass p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-teal-500/10">
            <HiOfficeBuilding className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-dark-100">Hospital</h3>
            <p className="text-xs text-dark-500">Search and select the treating hospital</p>
          </div>
        </div>
        <div className="relative">
          <div className="relative">
            <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
            <input
              type="text"
              value={hospitalSearch}
              onChange={(e) => {
                setHospitalSearch(e.target.value);
                if (e.target.value !== selectedHospitalName) {
                  setHospitalId('');
                  setSelectedHospitalName('');
                }
              }}
              onFocus={() => hospitals.length > 0 && setShowHospitalDropdown(true)}
              onBlur={() => setTimeout(() => setShowHospitalDropdown(false), 200)}
              placeholder="Search hospital by name or city..."
              className="w-full pl-10 pr-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal transition-colors"
            />
            {loadingHospitals && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-dark-500 border-t-accent-teal rounded-full animate-spin" />
              </div>
            )}
          </div>
          {showHospitalDropdown && hospitals.length > 0 && (
            <div className="absolute z-20 w-full mt-1 bg-dark-800 border border-dark-600 rounded-lg shadow-xl max-h-48 overflow-y-auto">
              {hospitals.map((h) => (
                <button
                  key={h._id}
                  type="button"
                  onMouseDown={() => handleSelectHospital(h)}
                  className="w-full px-4 py-2.5 text-left hover:bg-dark-700 transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm text-dark-200">{h.name}</p>
                    <p className="text-xs text-dark-500">{h.city}{h.state ? `, ${h.state}` : ''}</p>
                  </div>
                  {h.rohiniId && (
                    <span className="text-xs text-dark-500">ROHINI: {h.rohiniId}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
        {hospitalId && (
          <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
            <HiOfficeBuilding className="w-3 h-3" />
            Selected: {selectedHospitalName}
          </p>
        )}
      </div>

      {/* Claim Type */}
      <div className="glass p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-blue-500/10">
            <HiDocumentDuplicate className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-dark-100">Claim Type</h3>
            <p className="text-xs text-dark-500">Select the type of claim being submitted</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {claimTypeOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setClaimType(opt.value)}
              className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                claimType === opt.value
                  ? 'border-accent-teal bg-accent-teal/5 shadow-[0_0_20px_rgba(20,184,166,0.1)]'
                  : 'border-dark-600 hover:border-dark-500 bg-dark-800/40'
              }`}
            >
              <opt.icon className={`w-5 h-5 mb-2 ${claimType === opt.value ? 'text-accent-teal' : 'text-dark-500'}`} />
              <p className={`text-sm font-medium ${claimType === opt.value ? 'text-dark-100' : 'text-dark-300'}`}>
                {opt.label}
              </p>
              <p className="text-xs text-dark-500 mt-0.5">{opt.description}</p>
            </button>
          ))}
        </div>

        {/* Linked Pre-Auth Search */}
        {claimType === 'final_linked' && (
          <div className="mt-4 relative">
            <label className="block text-sm text-dark-400 mb-1">Link to Pre-Auth Claim</label>
            <div className="relative">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
              <input
                type="text"
                value={preAuthSearch}
                onChange={(e) => {
                  setPreAuthSearch(e.target.value);
                  setLinkedPreAuthId('');
                }}
                onFocus={() => preAuthClaims.length > 0 && setShowPreAuthDropdown(true)}
                onBlur={() => setTimeout(() => setShowPreAuthDropdown(false), 200)}
                placeholder="Search by pre-auth claim number..."
                className="w-full pl-10 pr-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal transition-colors"
              />
              {loadingPreAuth && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-dark-500 border-t-accent-teal rounded-full animate-spin" />
                </div>
              )}
            </div>
            {showPreAuthDropdown && preAuthClaims.length > 0 && (
              <div className="absolute z-20 w-full mt-1 bg-dark-800 border border-dark-600 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                {preAuthClaims.map((claim) => (
                  <button
                    key={claim._id}
                    type="button"
                    onMouseDown={() => handleSelectPreAuth(claim)}
                    className="w-full px-4 py-2.5 text-left hover:bg-dark-700 transition-colors"
                  >
                    <p className="text-sm text-dark-200">{claim.claimNumber || claim._id.slice(-8)}</p>
                    <p className="text-xs text-dark-500">{claim.hospitalName} -- {claim.insurerName}</p>
                  </button>
                ))}
              </div>
            )}
            {linkedPreAuthId && (
              <p className="text-xs text-emerald-400 mt-2">Pre-auth claim linked successfully</p>
            )}
          </div>
        )}
      </div>

      {/* Document Upload */}
      <div className="glass p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-violet-500/10">
            <HiDocumentDuplicate className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-dark-100">Documents</h3>
            <p className="text-xs text-dark-500">Upload all relevant claim documents</p>
          </div>
        </div>
        <DocumentUploadZone
          files={files}
          onFilesChange={setFiles}
          suggestedDocuments={suggestedDocs}
        />
      </div>

      {/* Submit */}
      <div className="flex items-center justify-between pt-2">
        <p className="text-xs text-dark-500">
          Documents will be processed through the AI pipeline after submission
        </p>
        <Button
          type="submit"
          size="lg"
          disabled={submitting || !insurerId || !hospitalId || files.length === 0}
          className="min-w-[200px]"
        >
          {submitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              Submit to Pipeline
              <HiArrowRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
