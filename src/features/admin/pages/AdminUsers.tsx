import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Lock, Unlock } from 'lucide-react';
import { PageHeader, Badge, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Drawer, ConfirmDialog } from '@/components/ui/dialog';
import { NativeSelect } from '@/components/ui/form';
import { BookingStatusBadge } from '@/components/booking/StatusBadges';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { setUserRole, setUserStatus } from '@/services/adminService';
import { ROLE_LABEL, ROLES } from '@/constants/labels';
import type { RoleCode, User } from '@/types/models';
import { formatDate, formatDateTime } from '@/utils/date';
import { exportCSV, formatVND, initials } from '@/utils/format';
import { useRun } from '../shared';

type Filter = 'all' | 'customer' | 'staff' | 'partner';

export default function AdminUsers() {
  const users = useLive(() => db.users.toArray(), []);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<User | null>(null);
  const [lockTarget, setLockTarget] = useState<User | null>(null);
  const actor = useActor();
  const { busy, run } = useRun();

  const rows = useMemo(() => {
    if (!users) return undefined;
    const list = users.filter((u) => filter === 'all' || (filter === 'staff' ? ['admin', 'staff'].includes(u.role) : u.role === filter));
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [users, filter]);

  const columns: ColumnDef<User, unknown>[] = [
    {
      header: 'Người dùng',
      accessorKey: 'fullName',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-turquoise to-ocean text-xs font-bold text-white">{initials(row.original.fullName)}</span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{row.original.fullName}</p>
            <p className="truncate text-xs text-muted">{row.original.email}</p>
          </div>
        </div>
      ),
    },
    { header: 'Điện thoại', accessorKey: 'phone' },
    { header: 'Vai trò', accessorKey: 'role', cell: ({ row }) => <Badge tone={row.original.role === 'admin' ? 'danger' : row.original.role === 'partner' ? 'teal' : row.original.role === 'staff' ? 'info' : 'neutral'}>{ROLE_LABEL[row.original.role]}</Badge> },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <Badge tone={row.original.status === 'active' ? 'success' : 'danger'} dot>{row.original.status === 'active' ? 'Hoạt động' : 'Đã khoá'}</Badge> },
    { header: 'Ngày tạo', accessorKey: 'createdAt', cell: ({ row }) => formatDate(row.original.createdAt) },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="icon-sm" variant="ghost" aria-label="Xem chi tiết" onClick={() => setSelected(row.original)}>
            <Eye />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label={row.original.status === 'active' ? 'Khoá' : 'Mở khoá'} onClick={() => setLockTarget(row.original)} disabled={row.original.id === actor.id}>
            {row.original.status === 'active' ? <Lock /> : <Unlock />}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="UC32"
        title="Quản lý người dùng"
        description="Khách hàng, nhân viên và tài khoản đối tác. Phân quyền chỉ mang tính demo."
        actions={
          <Button variant="outline" size="sm" onClick={() => exportCSV('nguoi-dung.csv', (rows ?? []).map((u) => ({ id: u.id, ho_ten: u.fullName, email: u.email, dien_thoai: u.phone, vai_tro: ROLE_LABEL[u.role], trang_thai: u.status, ngay_tao: formatDate(u.createdAt) })))}>
            Xuất CSV
          </Button>
        }
      />
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList className="mb-4">
          <TabsTrigger value="all">Tất cả ({users?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="customer">Khách hàng</TabsTrigger>
          <TabsTrigger value="staff">Nhân viên & Admin</TabsTrigger>
          <TabsTrigger value="partner">Đối tác</TabsTrigger>
        </TabsList>
      </Tabs>
      <DataTable data={rows} columns={columns} searchText={(u) => `${u.fullName} ${u.email} ${u.phone}`} searchPlaceholder="Tìm theo tên, email, SĐT…" onRowClick={setSelected} />

      <UserDrawer key={selected?.id ?? 'none'} user={selected} onClose={() => setSelected(null)} onRole={(role) => selected && run(() => setUserRole(selected.id, role, actor), 'Đã cập nhật vai trò').then((ok) => ok && setSelected({ ...selected, role }))} busy={busy} selfId={actor.id} />

      <ConfirmDialog
        open={!!lockTarget}
        onOpenChange={(o) => !o && setLockTarget(null)}
        title={lockTarget?.status === 'active' ? 'Khoá tài khoản' : 'Mở khoá tài khoản'}
        danger={lockTarget?.status === 'active'}
        loading={busy}
        confirmLabel={lockTarget?.status === 'active' ? 'Khoá' : 'Mở khoá'}
        onConfirm={() => lockTarget && run(() => setUserStatus(lockTarget.id, lockTarget.status === 'active' ? 'locked' : 'active', actor), 'Đã cập nhật trạng thái').then(() => setLockTarget(null))}
      >
        <p className="text-sm text-muted">
          {lockTarget?.status === 'active' ? 'Tài khoản bị khoá sẽ không thể đăng nhập.' : 'Tài khoản sẽ có thể đăng nhập trở lại.'} <strong>{lockTarget?.email}</strong>
        </p>
      </ConfirmDialog>
    </div>
  );
}

function UserDrawer({ user, onClose, onRole, busy, selfId }: { user: User | null; onClose: () => void; onRole: (r: RoleCode) => void; busy: boolean; selfId: string | null }) {
  const detail = useLive(async () => {
    if (!user) return null;
    const [bookings, logs] = await Promise.all([
      db.bookings.where('userId').equals(user.id).toArray(),
      db.auditLogs.where('actorId').equals(user.id).toArray(),
    ]);
    return { bookings: bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), logs: logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
  }, [user?.id]);
  const [role, setRole] = useState<RoleCode | ''>('');
  return (
    <Drawer open={!!user} onOpenChange={(o) => !o && onClose()} title={user?.fullName ?? 'Người dùng'}>
      {user && (
        <div className="space-y-6">
          <div className="space-y-1 rounded-2xl bg-slate-50 p-4 text-sm">
            <p><span className="text-muted">Email:</span> {user.email}</p>
            <p><span className="text-muted">Điện thoại:</span> {user.phone}</p>
            <p><span className="text-muted">Vai trò:</span> {ROLE_LABEL[user.role]}</p>
            <p><span className="text-muted">Đăng nhập gần nhất:</span> {formatDateTime(user.lastLoginAt)}</p>
            {user.partnerId && <p><span className="text-muted">Mã đối tác:</span> {user.partnerId}</p>}
          </div>
          <div>
            <h4 className="mb-2 text-sm font-bold text-ocean-deep">Phân quyền (demo)</h4>
            <div className="flex gap-2">
              <NativeSelect value={role || user.role} onChange={(e) => setRole(e.target.value as RoleCode)} disabled={user.id === selfId} aria-label="Vai trò">
                {ROLES.filter((r) => r.id !== 'guest').map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </NativeSelect>
              <Button onClick={() => role && role !== user.role && onRole(role)} loading={busy} disabled={user.id === selfId || !role || role === user.role}>
                Lưu
              </Button>
            </div>
            <p className="mt-1 text-xs text-muted">Quyền: {ROLES.find((r) => r.id === (role || user.role))?.permissions.join(', ') || '—'}</p>
          </div>
          <Tabs defaultValue="bookings">
            <TabsList>
              <TabsTrigger value="bookings">Lịch sử booking ({detail?.bookings.length ?? 0})</TabsTrigger>
              <TabsTrigger value="logs">Nhật ký ({detail?.logs.length ?? 0})</TabsTrigger>
            </TabsList>
            <TabsContent value="bookings" className="mt-3 space-y-2">
              {detail?.bookings.map((b) => (
                <div key={b.id} className="rounded-xl border border-line p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold">{b.code}</span>
                    <BookingStatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 truncate">{b.serviceSnapshot.name}</p>
                  <p className="text-xs text-muted">
                    {formatDate(b.startDate)} · {formatVND(b.price.total)}
                  </p>
                </div>
              ))}
              {detail?.bookings.length === 0 && <p className="text-sm text-muted">Chưa có booking.</p>}
            </TabsContent>
            <TabsContent value="logs" className="mt-3 space-y-2">
              {detail?.logs.slice(0, 50).map((l) => (
                <div key={l.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                  <p className="font-semibold">{l.action}</p>
                  <p className="text-muted">
                    {formatDateTime(l.createdAt)} · {l.entity} {l.entityId ?? ''}
                  </p>
                </div>
              ))}
              {detail?.logs.length === 0 && <p className="text-sm text-muted">Chưa có hoạt động.</p>}
            </TabsContent>
          </Tabs>
        </div>
      )}
    </Drawer>
  );
}
