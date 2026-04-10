import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  HiUserAdd, HiRefresh, HiSearch, HiUserGroup, HiCheckCircle,
  HiXCircle, HiMail, HiLockClosed, HiShieldCheck, HiDotsVertical
} from 'react-icons/hi';
import { getUsers, registerUser, updateUserStatus } from '../../api/auth';
import { getInsurers } from '../../api/insurers';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/ui/Card';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import SearchInput from '../../components/ui/SearchInput';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton, { SkeletonTable } from '../../components/ui/Skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/Tabs';
import { formatDateTime, formatTimeAgo } from '../../lib/formatters';
import { getRoleLabel, getRoleColor, cn } from '../../lib/utils';

const ROLE_BADGE_VARIANTS = {
  insurer_admin: 'amber',
  tpa_intake: 'blue',
  tpa_processor: 'teal',
  tpa_manager: 'violet',
};

const ROLE_OPTIONS = [
  { value: 'tpa_intake', label: 'Intake Operator' },
  { value: 'tpa_processor', label: 'Claims Processor' },
  { value: 'tpa_manager', label: 'TPA Manager' },
  { value: 'insurer_admin', label: 'Insurer Admin' },
];

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [insurers, setInsurers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [toggling, setToggling] = useState({});
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: '',
    insurerId: '',
  });
  const [formErrors, setFormErrors] = useState({});

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const [usersRes, insurersRes] = await Promise.allSettled([
        getUsers(),
        getInsurers(),
      ]);
      if (usersRes.status === 'fulfilled') {
        const data = usersRes.value.data || usersRes.value.users || usersRes.value || [];
        setUsers(Array.isArray(data) ? data : []);
      }
      if (insurersRes.status === 'fulfilled') {
        const data = insurersRes.value.data || insurersRes.value.insurers || insurersRes.value || [];
        setInsurers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    let list = users;
    if (roleFilter !== 'all') {
      list = list.filter(u => u.role === roleFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(u =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [users, roleFilter, search]);

  const handleToggleStatus = async (user) => {
    const userId = user._id || user.id;
    setToggling(prev => ({ ...prev, [userId]: true }));
    try {
      const newStatus = !(user.isActive !== false);
      await updateUserStatus(userId, newStatus);
      setUsers(prev => prev.map(u =>
        (u._id || u.id) === userId ? { ...u, isActive: newStatus } : u
      ));
      toast.success(`User ${newStatus ? 'activated' : 'deactivated'}`);
    } catch (err) {
      toast.error('Failed to update user status');
    } finally {
      setToggling(prev => ({ ...prev, [userId]: false }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!createForm.name.trim()) errors.name = 'Name is required';
    if (!createForm.email.trim()) errors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(createForm.email)) errors.email = 'Invalid email format';
    if (!createForm.password) errors.password = 'Password is required';
    else if (createForm.password.length < 6) errors.password = 'Min 6 characters';
    if (!createForm.role) errors.role = 'Role is required';
    if (createForm.role === 'insurer_admin' && !createForm.insurerId) errors.insurerId = 'Insurer is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateUser = async () => {
    if (!validateForm()) return;
    setCreating(true);
    try {
      const payload = {
        name: createForm.name.trim(),
        email: createForm.email.trim().toLowerCase(),
        password: createForm.password,
        role: createForm.role,
      };
      if (createForm.role === 'insurer_admin' && createForm.insurerId) {
        payload.insurerId = createForm.insurerId;
      }
      await registerUser(payload);
      toast.success('User created successfully');
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', password: '', role: '', insurerId: '' });
      setFormErrors({});
      fetchUsers();
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || 'Failed to create user';
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const columns = useMemo(() => [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => {
        const user = row.original;
        const initials = (user.name || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
        return (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-teal/30 to-accent-violet/30 flex items-center justify-center text-xs font-bold text-dark-100 flex-shrink-0">
              {initials}
            </div>
            <span className="text-sm font-medium text-dark-100">{user.name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'email',
      header: 'Email',
      cell: ({ getValue }) => (
        <span className="text-sm text-dark-300 font-mono">{getValue()}</span>
      ),
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ getValue }) => {
        const role = getValue();
        const glowMap = {
          insurer_admin: 'shadow-[0_0_8px_rgba(245,158,11,0.3)]',
          tpa_intake: 'shadow-[0_0_8px_rgba(59,130,246,0.3)]',
          tpa_processor: 'shadow-[0_0_8px_rgba(20,184,166,0.3)]',
          tpa_manager: 'shadow-[0_0_8px_rgba(139,92,246,0.3)]',
        };
        return (
          <Badge variant={ROLE_BADGE_VARIANTS[role] || 'default'} className={glowMap[role] || ''}>
            {getRoleLabel(role)}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      cell: ({ row }) => {
        const user = row.original;
        const isActive = user.isActive !== false;
        const userId = user._id || user.id;
        const isToggling = toggling[userId];
        return (
          <button
            onClick={(e) => { e.stopPropagation(); handleToggleStatus(user); }}
            disabled={isToggling}
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-200',
              isActive
                ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                : 'bg-rose-500/20 text-rose-400 hover:bg-rose-500/30',
              isToggling && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isActive ? (
              <><HiCheckCircle className="w-3.5 h-3.5" /> Active</>
            ) : (
              <><HiXCircle className="w-3.5 h-3.5" /> Inactive</>
            )}
          </button>
        );
      },
    },
    {
      accessorKey: 'lastLogin',
      header: 'Last Login',
      cell: ({ getValue }) => (
        <span className="text-xs text-dark-400">{getValue() ? formatTimeAgo(getValue()) : 'Never'}</span>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      cell: ({ getValue }) => (
        <span className="text-xs text-dark-400">{formatDateTime(getValue())}</span>
      ),
    },
  ], [toggling]);

  const roleCounts = useMemo(() => {
    const counts = { all: users.length };
    users.forEach(u => {
      counts[u.role] = (counts[u.role] || 0) + 1;
    });
    return counts;
  }, [users]);

  const insurerOptions = insurers.map(i => ({
    value: i._id || i.id,
    label: i.name,
  }));

  return (
    <div className="space-y-6 animate-fade-in" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="User Management"
        description="Manage system users, roles, and access permissions"
        actions={
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={fetchUsers} disabled={loading}>
              <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setShowCreateModal(true)} className="btn-shine">
              <HiUserAdd className="w-4 h-4" />
              Add User
            </Button>
          </div>
        }
      />

      {/* Role Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All Users' },
          { key: 'tpa_manager', label: 'Managers' },
          { key: 'tpa_processor', label: 'Processors' },
          { key: 'tpa_intake', label: 'Intake' },
          { key: 'insurer_admin', label: 'Insurer Admins' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setRoleFilter(tab.key)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
              roleFilter === tab.key
                ? 'bg-accent-teal/20 text-accent-teal border border-accent-teal/30 shadow-[0_0_12px_rgba(20,184,166,0.15)]'
                : 'bg-dark-800 text-dark-400 border border-dark-700 hover:text-dark-200'
            )}
          >
            {tab.label}
            <span className={cn(
              'ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold',
              roleFilter === tab.key ? 'bg-accent-teal/20 text-accent-teal' : 'bg-dark-700 text-dark-500'
            )}>
              {roleCounts[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Search */}
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search users by name or email..."
        className="max-w-md"
      />

      {/* Users Table */}
      {loading ? (
        <SkeletonTable rows={8} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={HiUserGroup}
          title="No users found"
          description={search ? 'Try adjusting your search criteria' : 'No users match the selected filter'}
          action={
            <Button size="sm" onClick={() => setShowCreateModal(true)}>
              <HiUserAdd className="w-4 h-4" />
              Add User
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredUsers}
          pageSize={12}
        />
      )}

      {/* Create User Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => { setShowCreateModal(false); setFormErrors({}); }}
        title="Create New User"
        description="Add a new user to the ClaimFlow AI platform"
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="Full Name"
            placeholder="e.g. Priya Sharma"
            value={createForm.name}
            onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
            error={formErrors.name}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="e.g. priya@claimflow.ai"
            value={createForm.email}
            onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
            error={formErrors.email}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Min 6 characters"
            value={createForm.password}
            onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
            error={formErrors.password}
          />
          <Select
            label="Role"
            placeholder="Select role"
            options={ROLE_OPTIONS}
            value={createForm.role}
            onChange={(e) => setCreateForm(prev => ({ ...prev, role: e.target.value, insurerId: '' }))}
            error={formErrors.role}
          />
          {createForm.role === 'insurer_admin' && (
            <Select
              label="Insurer"
              placeholder="Select insurer"
              options={insurerOptions}
              value={createForm.insurerId}
              onChange={(e) => setCreateForm(prev => ({ ...prev, insurerId: e.target.value }))}
              error={formErrors.insurerId}
            />
          )}
          <div className="flex justify-end gap-3 pt-3 border-t border-dark-700">
            <Button variant="secondary" onClick={() => { setShowCreateModal(false); setFormErrors({}); }}>
              Cancel
            </Button>
            <Button onClick={handleCreateUser} disabled={creating}>
              <HiUserAdd className="w-4 h-4" />
              {creating ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
