import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Shield, Trash2, UserCheck } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  adminKeys,
  assignRoleToUser,
  createRole,
  createStaffUser,
  deleteRole,
  deleteStaffUser,
  fetchRoles,
  fetchStaffUsers,
  updateRole,
  updateStaffUser,
} from '@/features/admin/api';
import type { RoleItem, StaffUser } from '@/features/admin/types';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';

type Tab = 'users' | 'roles';

export function UsersRolesPage({ initialTab = 'users' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const tab = initialTab;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [bannerErr, setBannerErr] = useState<string | null>(null);

  // User Modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPhone, setUPhone] = useState('');
  const [uRole, setURole] = useState('');
  const [uPass, setUPass] = useState('');
  const [uPassConf, setUPassConf] = useState('');

  // Role Modal state
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [rName, setRName] = useState('');
  const [rPerms, setRPerms] = useState<number[]>([]);

  // Assign Role state
  const [assignUserId, setAssignUserId] = useState<number | ''>('');
  const [assignRoleId, setAssignRoleId] = useState<number | ''>('');

  const usersQuery = useQuery({
    queryKey: adminKeys.users({ page, search }),
    queryFn: () => fetchStaffUsers({ page, search }),
  });

  const rolesQuery = useQuery({
    queryKey: adminKeys.roles,
    queryFn: fetchRoles,
  });

  const saveUserMut = useMutation({
    mutationFn: async () => {
      if (editingUser) {
        return updateStaffUser(editingUser.id, {
          name: uName,
          email: uEmail,
          phone: uPhone || undefined,
          role: uRole,
          ...(uPass ? { password: uPass, password_confirmation: uPassConf } : {}),
        });
      }
      return createStaffUser({
        name: uName,
        email: uEmail,
        phone: uPhone || undefined,
        role: uRole,
        password: uPass,
        password_confirmation: uPassConf,
      });
    },
    onSuccess: (res) => {
      setBannerErr(null);
      setBannerMsg(res.message);
      setUserModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: adminKeys.roles });
    },
    onError: (e) => setBannerErr(extractApiError(e)),
  });

  const deleteUserMut = useMutation({
    mutationFn: deleteStaffUser,
    onSuccess: (res) => {
      setBannerErr(null);
      setBannerMsg(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (e) => setBannerErr(extractApiError(e)),
  });

  const saveRoleMut = useMutation({
    mutationFn: async () => {
      if (editingRole) {
        return updateRole(editingRole.id, { name: rName, permissions: rPerms });
      }
      return createRole({ name: rName, permissions: rPerms });
    },
    onSuccess: (res) => {
      setBannerErr(null);
      setBannerMsg(res.message);
      setRoleModalOpen(false);
      qc.invalidateQueries({ queryKey: adminKeys.roles });
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (e) => setBannerErr(extractApiError(e)),
  });

  const deleteRoleMut = useMutation({
    mutationFn: deleteRole,
    onSuccess: (res) => {
      setBannerErr(null);
      setBannerMsg(res.message);
      qc.invalidateQueries({ queryKey: adminKeys.roles });
    },
    onError: (e) => setBannerErr(extractApiError(e)),
  });

  const assignMut = useMutation({
    mutationFn: assignRoleToUser,
    onSuccess: (res) => {
      setBannerErr(null);
      setBannerMsg(res.message);
      setAssignUserId('');
      setAssignRoleId('');
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: adminKeys.roles });
    },
    onError: (e) => setBannerErr(extractApiError(e)),
  });

  const openNewUser = () => {
    setEditingUser(null);
    setUName('');
    setUEmail('');
    setUPhone('');
    setURole(usersQuery.data?.roles[0]?.name ?? 'admin');
    setUPass('');
    setUPassConf('');
    setUserModalOpen(true);
  };

  const openEditUser = (u: StaffUser) => {
    setEditingUser(u);
    setUName(u.name);
    setUEmail(u.email);
    setUPhone(u.phone ?? '');
    setURole(u.role);
    setUPass('');
    setUPassConf('');
    setUserModalOpen(true);
  };

  const openNewRole = () => {
    setEditingRole(null);
    setRName('');
    setRPerms([]);
    setRoleModalOpen(true);
  };

  const openEditRole = (role: RoleItem) => {
    setEditingRole(role);
    setRName(role.name);
    setRPerms(role.permissions.map((p) => p.id));
    setRoleModalOpen(true);
  };

  const togglePerm = (id: number) => {
    setRPerms((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const userColumns = useMemo<ColumnDef<StaffUser, unknown>[]>(
    () => [
      {
        header: 'Staff Member',
        accessorKey: 'name',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">{row.original.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{row.original.email}</p>
          </div>
        ),
      },
      {
        header: 'Phone',
        accessorKey: 'phone',
        cell: ({ row }) => row.original.phone || '—',
      },
      {
        header: 'Role',
        accessorKey: 'role',
        cell: ({ row }) => <Badge tone="teal">{row.original.role}</Badge>,
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => openEditUser(row.original)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (window.confirm(`Delete staff user "${row.original.name}"?`)) {
                  deleteUserMut.mutate(row.original.id);
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  const handleUserSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveUserMut.mutate();
  };

  const handleRoleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveRoleMut.mutate();
  };

  return (
    <AppShell title="Users, Roles & Permissions" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Users & Access Control"
          subtitle="Manage internal admin staff, Spatie roles, and granular permissions"
          actions={
            tab === 'users' ? (
              <Button onClick={openNewUser}>
                <Plus className="h-4 w-4" />
                Add Staff User
              </Button>
            ) : (
              <Button onClick={openNewRole}>
                <Plus className="h-4 w-4" />
                Create Role
              </Button>
            )
          }
        />

        {bannerMsg && <Alert variant="success">{bannerMsg}</Alert>}
        {bannerErr && <Alert variant="error">{bannerErr}</Alert>}

        {tab === 'users' ? (
          <DataTable
            columns={userColumns}
            data={usersQuery.data?.data ?? []}
            isLoading={usersQuery.isLoading}
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            searchPlaceholder="Search staff by name, email, or role..."
            meta={usersQuery.data?.meta}
            onPageChange={setPage}
          />
        ) : (
          <div className="space-y-6">
            {/* Quick Role Assignment Bar */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Quick Assign Role to Staff
                </h3>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (assignUserId && assignRoleId) {
                    assignMut.mutate({
                      user_id: Number(assignUserId),
                      role_id: Number(assignRoleId),
                    });
                  }
                }}
                className="grid grid-cols-1 gap-3 sm:grid-cols-3"
              >
                <select
                  required
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value ? Number(e.target.value) : '')}
                  className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">Select staff user...</option>
                  {rolesQuery.data?.assignable_users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={assignRoleId}
                  onChange={(e) => setAssignRoleId(e.target.value ? Number(e.target.value) : '')}
                  className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">Select role...</option>
                  {rolesQuery.data?.data.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <Button type="submit" loading={assignMut.isPending}>
                  Assign Role
                </Button>
              </form>
            </div>

            {/* Roles Grid */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {rolesQuery.data?.data.map((role) => (
                <div
                  key={role.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                          <Shield className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="font-bold capitalize text-slate-900 dark:text-white">
                            {role.name}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {role.users_count} assigned user(s)
                          </p>
                        </div>
                      </div>
                      <Badge tone="sky">{role.permissions.length} perms</Badge>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {role.permissions.slice(0, 6).map((p) => (
                        <span
                          key={p.id}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {p.name}
                        </span>
                      ))}
                      {role.permissions.length > 6 && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-800">
                          +{role.permissions.length - 6} more
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <Button size="sm" variant="secondary" onClick={() => openEditRole(role)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        if (window.confirm(`Delete role "${role.name}"?`)) {
                          deleteRoleMut.mutate(role.id);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Staff User Modal */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? 'Edit Staff User' : 'Add Staff User'}
      >
        <form onSubmit={handleUserSubmit} className="space-y-4">
          <Input label="Full Name" required value={uName} onChange={(e) => setUName(e.target.value)} />
          <Input
            label="Email Address"
            type="email"
            required
            value={uEmail}
            onChange={(e) => setUEmail(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Phone" value={uPhone} onChange={(e) => setUPhone(e.target.value)} />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Role
              </label>
              <select
                required
                value={uRole}
                onChange={(e) => setURole(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {usersQuery.data?.roles.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={editingUser ? 'New Password (Optional)' : 'Password'}
              type="password"
              required={!editingUser}
              minLength={6}
              value={uPass}
              onChange={(e) => setUPass(e.target.value)}
            />
            <Input
              label="Confirm Password"
              type="password"
              required={!editingUser || Boolean(uPass)}
              minLength={6}
              value={uPassConf}
              onChange={(e) => setUPassConf(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setUserModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveUserMut.isPending}>
              {editingUser ? 'Save Changes' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Role & Permissions Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? 'Edit Role & Permissions' : 'Create Role'}
        maxWidth="lg"
      >
        <form onSubmit={handleRoleSubmit} className="space-y-4">
          <Input
            label="Role Name"
            required
            placeholder="e.g. support-manager"
            value={rName}
            onChange={(e) => setRName(e.target.value)}
          />

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Permissions ({rPerms.length} selected)
            </p>
            <div className="grid max-h-80 grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
              {Object.entries(rolesQuery.data?.permission_groups ?? {}).map(([group, perms]) => (
                <div
                  key={group}
                  className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                >
                  <p className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">{group}</p>
                  <div className="flex flex-wrap gap-2">
                    {perms.map((perm) => (
                      <label
                        key={perm.id}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={rPerms.includes(perm.id)}
                          onChange={() => togglePerm(perm.id)}
                          className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        {perm.name.split('-').pop()}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRoleModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveRoleMut.isPending}>
              {editingRole ? 'Update Role' : 'Create Role'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
