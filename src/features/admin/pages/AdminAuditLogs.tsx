import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { PageHeader, Badge } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/dialog';
import { NativeSelect } from '@/components/ui/form';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { ROLE_LABEL } from '@/constants/labels';
import type { AuditLog } from '@/types/models';
import { formatDateTime } from '@/utils/date';
import { exportCSV } from '@/utils/format';

function flatten(v: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (v === null || v === undefined) return out;
  if (typeof v !== 'object') {
    out[prefix || '(giá trị)'] = String(v);
    return out;
  }
  if (Array.isArray(v)) {
    out[prefix || '(mảng)'] = JSON.stringify(v).slice(0, 200);
    return out;
  }
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (val && typeof val === 'object' && !Array.isArray(val) && Object.keys(val).length <= 12) flatten(val, key, out);
    else out[key] = val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val).slice(0, 200) : String(val);
  }
  return out;
}

export default function AdminAuditLogs() {
  const logs = useLive(() => db.auditLogs.orderBy('createdAt').reverse().toArray(), []);
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');
  const [actor, setActor] = useState('');
  const [open, setOpen] = useState<AuditLog | null>(null);

  const entities = useMemo(() => [...new Set(logs?.map((l) => l.entity) ?? [])].sort(), [logs]);
  const actions = useMemo(() => [...new Set(logs?.map((l) => l.action.split('.')[0]) ?? [])].sort(), [logs]);
  const actors = useMemo(() => [...new Map((logs ?? []).map((l) => [l.actorId ?? 'null', l.actorName])).entries()], [logs]);
  const rows = useMemo(() => logs?.filter((l) => (!entity || l.entity === entity) && (!action || l.action.startsWith(action)) && (!actor || (l.actorId ?? 'null') === actor)), [logs, entity, action, actor]);

  const cols: ColumnDef<AuditLog, unknown>[] = [
    { header: 'Thời gian', accessorKey: 'createdAt', cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.createdAt)}</span> },
    { header: 'Người thực hiện', accessorKey: 'actorName', cell: ({ row }) => <div><p className="font-medium">{row.original.actorName}</p><p className="text-xs text-muted">{ROLE_LABEL[row.original.actorRole]}</p></div> },
    { header: 'Hành động', accessorKey: 'action', cell: ({ row }) => <Badge tone="primary">{row.original.action}</Badge> },
    { header: 'Đối tượng', accessorKey: 'entity' },
    { header: 'ID', accessorKey: 'entityId', cell: ({ row }) => <span className="font-mono text-xs">{row.original.entityId ?? '—'}</span> },
    { header: 'Ghi chú', accessorKey: 'note', cell: ({ row }) => <span className="line-clamp-1 max-w-48 text-xs text-muted">{row.original.note ?? ''}</span> },
  ];

  const before = flatten(open?.before);
  const after = flatten(open?.after);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];

  return (
    <div>
      <PageHeader
        eyebrow="UC42"
        title="Nhật ký hệ thống"
        description="Ghi lại người thực hiện, thời gian, hành động, đối tượng, giá trị trước và sau."
        actions={
          <Button variant="outline" size="sm" onClick={() => exportCSV('nhat-ky.csv', (rows ?? []).map((l) => ({ thoi_gian: formatDateTime(l.createdAt), nguoi: l.actorName, vai_tro: l.actorRole, hanh_dong: l.action, doi_tuong: l.entity, id: l.entityId ?? '', ghi_chu: l.note ?? '' })))}>
            <Download /> Xuất CSV
          </Button>
        }
      />
      <DataTable
        data={rows}
        columns={cols}
        pageSize={15}
        searchText={(l) => `${l.action} ${l.entity} ${l.entityId ?? ''} ${l.actorName} ${l.note ?? ''}`}
        onRowClick={setOpen}
        toolbar={
          <div className="flex flex-wrap gap-2">
            <NativeSelect className="h-10 w-auto" value={action} onChange={(e) => setAction(e.target.value)} aria-label="Lọc hành động">
              <option value="">Mọi hành động</option>
              {actions.map((a) => <option key={a} value={a}>{a}</option>)}
            </NativeSelect>
            <NativeSelect className="h-10 w-auto" value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Lọc đối tượng">
              <option value="">Mọi đối tượng</option>
              {entities.map((a) => <option key={a} value={a}>{a}</option>)}
            </NativeSelect>
            <NativeSelect className="h-10 w-auto max-w-56" value={actor} onChange={(e) => setActor(e.target.value)} aria-label="Lọc người thực hiện">
              <option value="">Mọi người dùng</option>
              {actors.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </NativeSelect>
          </div>
        }
      />
      <Modal open={!!open} onOpenChange={(o) => !o && setOpen(null)} title={open?.action ?? 'Chi tiết'} description={open ? `${open.actorName} · ${formatDateTime(open.createdAt)} · ${open.entity} ${open.entityId ?? ''}` : undefined} size="lg">
        {open && (
          <div className="space-y-3">
            {open.note && <p className="text-sm">Ghi chú: {open.note}</p>}
            {keys.length === 0 ? (
              <p className="text-sm text-muted">Không có dữ liệu trước/sau cho hành động này.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[560px] text-xs">
                  <thead className="bg-slate-50 text-left text-muted">
                    <tr>
                      <th className="px-3 py-2">Trường</th>
                      <th className="px-3 py-2">Trước</th>
                      <th className="px-3 py-2">Sau</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line font-mono">
                    {keys.map((k) => {
                      const changed = before[k] !== after[k];
                      return (
                        <tr key={k} className={changed ? 'bg-amber-50/70' : ''}>
                          <td className="px-3 py-1.5 font-semibold">{k}</td>
                          <td className="px-3 py-1.5 break-all text-red-700">{before[k] ?? ''}</td>
                          <td className="px-3 py-1.5 break-all text-emerald-700">{after[k] ?? ''}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
