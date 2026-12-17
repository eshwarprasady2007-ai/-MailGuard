import { useMemo, useState } from 'react';
import { Plus, RotateCcw, Search, X } from 'lucide-react';
import { BASE_TOKEN_LOG_ODDS, getEffectiveLogOdds } from '../lib/spamEngine';
import type { ClassifierConfig } from '../lib/types';

interface ClassifierRulesViewProps {
  config: ClassifierConfig;
  onUpdateConfig: (next: ClassifierConfig) => void;
  onResetConfig: () => void;
}

export function ClassifierRulesView({
  config,
  onUpdateConfig,
  onResetConfig,
}: ClassifierRulesViewProps) {
  const [blockDomainInput, setBlockDomainInput] = useState('');
  const [allowDomainInput, setAllowDomainInput] = useState('');
  const [spamKwInput, setSpamKwInput] = useState('');
  const [hamKwInput, setHamKwInput] = useState('');
  const [vocabSearch, setVocabSearch] = useState('');

  const addItem = (
    field:
      | 'customBlockDomains'
      | 'customAllowDomains'
      | 'customSpamKeywords'
      | 'customHamKeywords',
    value: string,
    clearFn: (v: string) => void
  ) => {
    const clean = value.trim().toLowerCase();
    if (!clean) return;
    if (config[field].includes(clean)) {
      clearFn('');
      return;
    }
    onUpdateConfig({
      ...config,
      [field]: [...config[field], clean],
    });
    clearFn('');
  };

  const removeItem = (
    field:
      | 'customBlockDomains'
      | 'customAllowDomains'
      | 'customSpamKeywords'
      | 'customHamKeywords',
    value: string
  ) => {
    onUpdateConfig({
      ...config,
      [field]: config[field].filter((item) => item !== value),
    });
  };

  const vocabRows = useMemo(() => {
    const allTokens = new Set<string>([
      ...Object.keys(BASE_TOKEN_LOG_ODDS),
      ...config.customSpamKeywords,
      ...config.customHamKeywords,
      ...Object.keys(config.learnedSpamCounts),
      ...Object.keys(config.learnedHamCounts),
    ]);

    return Array.from(allTokens)
      .map((token) => {
        const base = BASE_TOKEN_LOG_ODDS[token] ?? 0;
        const effective = getEffectiveLogOdds(token, config);
        const learnedSpam = config.learnedSpamCounts[token] ?? 0;
        const learnedHam = config.learnedHamCounts[token] ?? 0;
        return {
          token,
          base,
          effective,
          learnedSpam,
          learnedHam,
        };
      })
      .filter((r) => !vocabSearch.trim() || r.token.includes(vocabSearch.toLowerCase()))
      .sort((a, b) => Math.abs(b.effective) - Math.abs(a.effective))
      .slice(0, 60);
  }, [config, vocabSearch]);

  return (
    <div className="space-y-6">
      {/* Calibration & Learned Stats Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1 max-w-xl">
          <h3 className="text-sm font-semibold text-slate-900">
            Decision Threshold & Online Model State
          </h3>
          <p className="text-xs text-slate-500">
            Adjust the composite risk boundary for classifying messages as spam/phishing. Incremental feedback from the Inspector updates Naive Bayes counts locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-xs text-slate-500">Feedback Trained Docs</div>
            <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
              {config.totalLearnedSpamDocs} spam · {config.totalLearnedHamDocs} ham
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="config-threshold"
              className="text-xs font-medium text-slate-700 whitespace-nowrap"
            >
              Threshold:{' '}
              <span className="font-mono font-semibold tabular-nums">
                {(config.threshold * 100).toFixed(0)}%
              </span>
            </label>
            <input
              id="config-threshold"
              type="range"
              min={0.2}
              max={0.9}
              step={0.05}
              value={config.threshold}
              onChange={(e) =>
                onUpdateConfig({ ...config, threshold: Number(e.target.value) })
              }
              className="w-32 accent-blue-700 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={onResetConfig}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            Reset Model
          </button>
        </div>
      </div>

      {/* Domain & Keyword Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Blocklist & Allowlist Domains */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">Sender Domain Policies</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Override heuristic scores for known malicious or trusted sender domains.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Blocklisted Domains (+45 heuristic risk)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={blockDomainInput}
                onChange={(e) => setBlockDomainInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem('customBlockDomains', blockDomainInput, setBlockDomainInput);
                  }
                }}
                placeholder="e.g. promo-relay.xyz"
                className="flex-1 px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() =>
                  addItem('customBlockDomains', blockDomainInput, setBlockDomainInput)
                }
                className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {config.customBlockDomains.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md mt-2">
                {config.customBlockDomains.map((dom) => (
                  <div
                    key={dom}
                    className="flex items-center justify-between px-3 py-1.5 text-xs font-mono text-red-800"
                  >
                    <span>{dom}</span>
                    <button
                      type="button"
                      onClick={() => removeItem('customBlockDomains', dom)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100">
            <label className="block text-xs font-medium text-slate-700">
              Trusted Allowlist Domains (-35 heuristic risk)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={allowDomainInput}
                onChange={(e) => setAllowDomainInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem('customAllowDomains', allowDomainInput, setAllowDomainInput);
                  }
                }}
                placeholder="e.g. acme-engineering.io"
                className="flex-1 px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() =>
                  addItem('customAllowDomains', allowDomainInput, setAllowDomainInput)
                }
                className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {config.customAllowDomains.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md mt-2">
                {config.customAllowDomains.map((dom) => (
                  <div
                    key={dom}
                    className="flex items-center justify-between px-3 py-1.5 text-xs font-mono text-emerald-800"
                  >
                    <span>{dom}</span>
                    <button
                      type="button"
                      onClick={() => removeItem('customAllowDomains', dom)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Custom Vocabulary Boosts */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">Custom Token Priors</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Bias Naive Bayes log-odds (+2.40 or -2.40) for organization-specific terms.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Spam-Weighted Keywords (+2.40 log-odds)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={spamKwInput}
                onChange={(e) => setSpamKwInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem('customSpamKeywords', spamKwInput, setSpamKwInput);
                  }
                }}
                placeholder="e.g. giveaway"
                className="flex-1 px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() =>
                  addItem('customSpamKeywords', spamKwInput, setSpamKwInput)
                }
                className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {config.customSpamKeywords.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md mt-2">
                {config.customSpamKeywords.map((kw) => (
                  <div
                    key={kw}
                    className="flex items-center justify-between px-3 py-1.5 text-xs font-mono text-red-800"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => removeItem('customSpamKeywords', kw)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100">
            <label className="block text-xs font-medium text-slate-700">
              Legitimate-Weighted Keywords (-2.40 log-odds)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={hamKwInput}
                onChange={(e) => setHamKwInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem('customHamKeywords', hamKwInput, setHamKwInput);
                  }
                }}
                placeholder="e.g. standup"
                className="flex-1 px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => addItem('customHamKeywords', hamKwInput, setHamKwInput)}
                className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {config.customHamKeywords.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md mt-2">
                {config.customHamKeywords.map((kw) => (
                  <div
                    key={kw}
                    className="flex items-center justify-between px-3 py-1.5 text-xs font-mono text-emerald-800"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => removeItem('customHamKeywords', kw)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Vocabulary Log-Odds Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              Naive Bayes Vocabulary Log-Odds Table
            </h4>
            <p className="text-xs text-slate-500">
              Showing top 60 weighted tokens sorted by absolute discriminatory power.
            </p>
          </div>
          <div className="relative w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={vocabSearch}
              onChange={(e) => setVocabSearch(e.target.value)}
              placeholder="Filter vocabulary token..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Token</th>
                <th className="py-2.5 px-4">Polarity</th>
                <th className="py-2.5 px-4 text-right">Base Weight</th>
                <th className="py-2.5 px-4 text-right">Feedback Counts (S / H)</th>
                <th className="py-2.5 px-4 text-right">Effective Log-Odds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {vocabRows.map((row) => (
                <tr key={row.token} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                    {row.token}
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={
                        row.effective > 0
                          ? 'text-red-700 font-medium'
                          : 'text-emerald-700 font-medium'
                      }
                    >
                      {row.effective > 0 ? 'Spam Indicator' : 'Legitimate Indicator'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500">
                    {row.base > 0 ? `+${row.base.toFixed(2)}` : row.base.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    {row.learnedSpam} / {row.learnedHam}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                      row.effective > 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {row.effective > 0
                      ? `+${row.effective.toFixed(2)}`
                      : row.effective.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
