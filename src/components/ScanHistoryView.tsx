import { useMemo, useState } from 'react';
import { ArrowUpRight, Download, Inbox, Search, Trash2 } from 'lucide-react';
import type { SpamAnalysisResult } from '../lib/types';

interface ScanHistoryViewProps {
  history: SpamAnalysisResult[];
  onSelectResult: (res: SpamAnalysisResult) => void;
  onDeleteResult: (id: string) => void;
  onClearHistory: () => void;
  onGoToInspector: () => void;
}

export function ScanHistoryView({
  history,
  onSelectResult,
  onDeleteResult,
  onClearHistory,
  onGoToInspector,
}: ScanHistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'flagged' | 'suspicious' | 'legitimate'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (filter === 'flagged' && item.verdict !== 'spam' && item.verdict !== 'phishing') {
        return false;
      }
      if (filter === 'suspicious' && item.verdict !== 'suspicious') return false;
      if (filter === 'legitimate' && item.verdict !== 'legitimate') return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          item.input.subject.toLowerCase().includes(q) ||
          item.input.sender.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [history, filter, query]);

  const handleExportCsv = () => {
    if (history.length === 0) return;
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const headers = ['Timestamp', 'Subject', 'Sender', 'Verdict', 'CompositeScore', 'MLProbability', 'HeuristicScore'];
    const lines = [
      headers.join(','),
      ...history.map((item) =>
        [
          escape(item.timestamp),
          escape(item.input.subject),
          escape(item.input.sender),
          escape(item.verdict),
          (item.combinedScore * 100).toFixed(1),
          (item.mlProbability * 100).toFixed(1),
          String(item.heuristicScore),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mailguard-scan-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (history.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
        <Inbox className="w-9 h-9 text-slate-400 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-900">No Scan History Yet</h3>
        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
          Analyzed messages are logged here automatically for audit review and CSV export.
        </p>
        <button
          type="button"
          onClick={onGoToInspector}
          className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Inspect First Email
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                ['all', `All (${history.length})`],
                [
                  'flagged',
                  `Spam & Phish (${
                    history.filter((h) => h.verdict === 'spam' || h.verdict === 'phishing').length
                  })`,
                ],
                [
                  'suspicious',
                  `Suspicious (${history.filter((h) => h.verdict === 'suspicious').length})`,
                ],
                [
                  'legitimate',
                  `Legitimate (${history.filter((h) => h.verdict === 'legitimate').length})`,
                ],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search subject or sender..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-slate-200 rounded-md hover:bg-red-50 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Log
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Subject & Sender</th>
                <th className="py-2.5 px-4">Verdict</th>
                <th className="py-2.5 px-4 text-right">Risk Score</th>
                <th className="py-2.5 px-4 text-right">ML Prob</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No matching scan entries found.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const dateLabel = new Date(item.timestamp).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {dateLabel}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <div className="font-medium text-slate-900 truncate">
                          {item.input.subject || '(No subject)'}
                        </div>
                        <div className="text-slate-500 font-mono truncate mt-0.5">
                          {item.input.sender || '(Unknown sender)'}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-semibold">
                        <span
                          className={
                            item.verdict === 'phishing' || item.verdict === 'spam'
                              ? 'text-red-700'
                              : item.verdict === 'suspicious'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }
                        >
                          {item.verdict === 'phishing'
                            ? 'Phishing'
                            : item.verdict === 'spam'
                            ? 'Spam'
                            : item.verdict === 'suspicious'
                            ? 'Suspicious'
                            : 'Legitimate'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {(item.combinedScore * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {(item.mlProbability * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onSelectResult(item)}
                            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-medium cursor-pointer"
                          >
                            Open
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteResult(item.id)}
                            aria-label="Delete log entry"
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
