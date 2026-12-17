import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpRight, CheckCircle2, FileSpreadsheet, Play, Search, Upload } from 'lucide-react';
import { BENCHMARK_DATASET } from '../lib/sampleEmails';
import { evaluateBatch, parseCsvEmails, parseRawEml } from '../lib/spamEngine';
import type { BatchEmailResult, ClassifierConfig, EmailInput } from '../lib/types';

interface BatchLabViewProps {
  config: ClassifierConfig;
  onThresholdChange: (nextThreshold: number) => void;
  onInspectEmail: (email: EmailInput) => void;
}

export function BatchLabView({
  config,
  onThresholdChange,
  onInspectEmail,
}: BatchLabViewProps) {
  const [datasetName, setDatasetName] = useState('Curated Security Benchmark (16 messages)');
  const [emails, setEmails] = useState<EmailInput[]>(BENCHMARK_DATASET);
  const [filterMode, setFilterMode] = useState<'all' | 'spam' | 'ham' | 'errors'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { results, metrics } = useMemo(() => {
    return evaluateBatch(emails, config);
  }, [emails, config]);

  const filteredResults = useMemo(() => {
    return results.filter((row) => {
      if (filterMode === 'spam' && row.predictedLabel !== 'spam') return false;
      if (filterMode === 'ham' && row.predictedLabel !== 'ham') return false;
      if (
        filterMode === 'errors' &&
        (!row.trueLabel || row.trueLabel === row.predictedLabel)
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          row.subject.toLowerCase().includes(q) ||
          row.sender.toLowerCase().includes(q) ||
          row.topReason.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [results, filterMode, searchQuery]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);

    try {
      if (files.length === 1 && files[0].name.toLowerCase().endsWith('.csv')) {
        const text = await files[0].text();
        const parsed = parseCsvEmails(text);
        if (parsed.length === 0) {
          setUploadError(
            'Could not parse any email rows from CSV. Ensure columns like subject, sender, body, and optional label exist.'
          );
          return;
        }
        setEmails(parsed);
        setDatasetName(`${files[0].name} (${parsed.length} rows)`);
      } else if (files.length === 1 && files[0].name.toLowerCase().endsWith('.json')) {
        const text = await files[0].text();
        const raw = JSON.parse(text);
        const arr = Array.isArray(raw) ? raw : [];
        const parsed: EmailInput[] = arr
          .filter((item) => item && (item.body || item.subject || item.text))
          .map((item, idx) => ({
            id: item.id || `json_${idx}`,
            subject: item.subject || 'Imported JSON Email',
            sender: item.sender || item.from || 'unknown@imported.local',
            body: item.body || item.text || item.message || '',
            headers: item.headers,
            trueLabel:
              item.label === 'spam' || item.is_spam === true
                ? 'spam'
                : item.label === 'ham' || item.is_spam === false
                ? 'ham'
                : undefined,
          }));
        if (parsed.length === 0) {
          setUploadError('JSON file did not contain valid email objects.');
          return;
        }
        setEmails(parsed);
        setDatasetName(`${files[0].name} (${parsed.length} items)`);
      } else {
        const emlList: EmailInput[] = [];
        for (const f of Array.from(files)) {
          const text = await f.text();
          emlList.push({ ...parseRawEml(text), id: `eml_${f.name}` });
        }
        setEmails(emlList);
        setDatasetName(`${emlList.length} imported .EML file(s)`);
      }
    } catch {
      setUploadError('Failed to parse uploaded file. Check formatting and try again.');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetBenchmark = () => {
    setUploadError(null);
    setEmails(BENCHMARK_DATASET);
    setDatasetName('Curated Security Benchmark (16 messages)');
  };

  const misclassifiedCount = results.filter(
    (r) => r.trueLabel && r.trueLabel !== r.predictedLabel
  ).length;

  return (
    <div className="space-y-6">
      {/* Dataset Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">Active Evaluation Dataset</div>
          <div className="text-sm font-semibold text-slate-900 mt-0.5 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-slate-500" />
            {datasetName}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".csv,.json,.eml"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            Upload CSV / JSON / .EML
          </button>
          <button
            type="button"
            onClick={handleResetBenchmark}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Load Benchmark
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
          {uploadError}
        </div>
      )}

      {/* Metrics Strip & Threshold Calibration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Classification Performance
            </h3>
            <div className="flex items-center gap-3">
              <label
                htmlFor="batch-threshold"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Decision Threshold:{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {(config.threshold * 100).toFixed(0)}%
                </span>
              </label>
              <input
                id="batch-threshold"
                type="range"
                min={0.2}
                max={0.9}
                step={0.05}
                value={config.threshold}
                onChange={(e) => onThresholdChange(Number(e.target.value))}
                className="w-32 accent-blue-700 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-5">
              <div className="text-xs text-slate-500">Accuracy</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {metrics.labeledCount > 0
                  ? `${(metrics.accuracy * 100).toFixed(1)}%`
                  : '—'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {metrics.labeledCount} labeled msgs
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">Precision</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {metrics.labeledCount > 0
                  ? `${(metrics.precision * 100).toFixed(1)}%`
                  : '—'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {metrics.fp} false positive(s)
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">Recall</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {metrics.labeledCount > 0
                  ? `${(metrics.recall * 100).toFixed(1)}%`
                  : '—'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {metrics.fn} missed spam
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">F1 Score</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
                {metrics.labeledCount > 0 ? metrics.f1Score.toFixed(3) : '—'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {metrics.spamDetected} flagged / {metrics.total}
              </div>
            </div>
          </div>
        </div>

        {/* 2x2 Confusion Matrix */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Confusion Matrix</h3>
            <span className="text-xs text-slate-500">Actual vs Predicted</span>
          </div>

          {metrics.labeledCount === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Uploaded dataset has no ground-truth label column. Showing predicted classifications below.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              <div />
              <div className="text-center font-medium text-slate-500 pb-1">Pred: Spam</div>
              <div className="text-center font-medium text-slate-500 pb-1">Pred: Ham</div>

              <div className="flex items-center font-medium text-slate-600 pr-2">Actual: Spam</div>
              <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5 text-center">
                <div className="text-base font-bold font-mono tabular-nums text-emerald-800">
                  {metrics.tp}
                </div>
                <div className="text-[11px] text-emerald-700">True Pos</div>
              </div>
              <div className="bg-red-50 border border-red-200 rounded p-2.5 text-center">
                <div className="text-base font-bold font-mono tabular-nums text-red-800">
                  {metrics.fn}
                </div>
                <div className="text-[11px] text-red-700">False Neg</div>
              </div>

              <div className="flex items-center font-medium text-slate-600 pr-2">Actual: Ham</div>
              <div className="bg-amber-50 border border-amber-200 rounded p-2.5 text-center">
                <div className="text-base font-bold font-mono tabular-nums text-amber-800">
                  {metrics.fp}
                </div>
                <div className="text-[11px] text-amber-700">False Pos</div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5 text-center">
                <div className="text-base font-bold font-mono tabular-nums text-emerald-800">
                  {metrics.tn}
                </div>
                <div className="text-[11px] text-emerald-700">True Neg</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                ['all', `All (${results.length})`],
                ['spam', `Flagged (${metrics.spamDetected})`],
                ['ham', `Legitimate (${metrics.hamDetected})`],
                ['errors', `Misclassified (${misclassifiedCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterMode(key)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter subject, sender, signal..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Subject & Sender</th>
                <th className="py-2.5 px-4">Predicted</th>
                {metrics.labeledCount > 0 && <th className="py-2.5 px-4">Actual</th>}
                <th className="py-2.5 px-4 text-right">Risk Score</th>
                <th className="py-2.5 px-4">Primary Signal</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredResults.length === 0 ? (
                <tr>
                  <td
                    colSpan={metrics.labeledCount > 0 ? 6 : 5}
                    className="py-10 text-center text-slate-500"
                  >
                    No emails match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredResults.map((row: BatchEmailResult) => {
                  const isError = row.trueLabel && row.trueLabel !== row.predictedLabel;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 max-w-md">
                        <div className="font-medium text-slate-900 truncate">{row.subject}</div>
                        <div className="text-slate-500 font-mono truncate mt-0.5">{row.sender}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            row.predictedLabel === 'spam' ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {row.verdict === 'phishing'
                            ? 'Phishing'
                            : row.predictedLabel === 'spam'
                            ? 'Spam'
                            : 'Legitimate'}
                        </span>
                      </td>
                      {metrics.labeledCount > 0 && (
                        <td className="py-3 px-4 whitespace-nowrap">
                          {row.trueLabel ? (
                            <span
                              className={`inline-flex items-center gap-1 ${
                                isError ? 'text-amber-700 font-semibold' : 'text-slate-600'
                              }`}
                            >
                              {!isError && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                              {row.trueLabel === 'spam' ? 'Spam' : 'Legitimate'}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {(row.combinedScore * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                        {row.topReason}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onInspectEmail(row.input)}
                          className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-medium cursor-pointer"
                        >
                          Inspect
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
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
