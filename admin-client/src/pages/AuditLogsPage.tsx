import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../api/adminApi';

export function AuditLogsPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({
    queryKey: ['adminAuditLogs', page],
    queryFn: () => adminApi.listAuditLogs(page, 20),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-gold-300">Audit Logs</h1>

      <div className="rounded-2xl border border-zinc-800 bg-obsidian-900 p-5">
        {isLoading ? (
          <p className="text-sm text-zinc-400">Loading audit logs...</p>
        ) : !data || data.content.length === 0 ? (
          <p className="text-sm text-zinc-400">No audit log entries recorded yet.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                    <th className="py-2.5 pr-3">Timestamp</th>
                    <th className="py-2.5 pr-3">Admin</th>
                    <th className="py-2.5 pr-3">Action</th>
                    <th className="py-2.5 pr-3">Entity</th>
                    <th className="py-2.5 pr-3">Old Value</th>
                    <th className="py-2.5 pr-3">New Value</th>
                    <th className="py-2.5">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {data.content.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-3 text-zinc-400 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-gold-300">{log.adminUsername}</td>
                      <td className="py-2.5 pr-3 font-bold text-zinc-200">{log.action}</td>
                      <td className="py-2.5 pr-3 text-zinc-300">
                        {log.entityType} ({log.entityId.slice(0, 8)})
                      </td>
                      <td className="py-2.5 pr-3 max-w-xs truncate text-zinc-400" title={log.oldValue}>
                        {log.oldValue}
                      </td>
                      <td className="py-2.5 pr-3 max-w-xs truncate text-zinc-200" title={log.newValue}>
                        {log.newValue}
                      </td>
                      <td className="py-2.5 text-zinc-400">{log.ipAddress}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
              <span>Page {data.page + 1} of {Math.max(1, data.totalPages)}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-zinc-700 px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={data.last}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-zinc-700 px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
