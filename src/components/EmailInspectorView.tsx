import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Link2,
  MailCheck,
  Search,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Upload,
} from 'lucide-react';
import { SAMPLE_EMAILS } from '../lib/sampleEmails';
import { getEffectiveLogOdds, parseRawEml } from '../lib/spamEngine';
import type {
  ClassifierConfig,
  EmailInput,
  SpamAnalysisResult,
  SpamVerdict,
} from '../lib/types';

interface EmailInspectorViewProps {
  email: EmailInput;
  onChangeEmail: (next: EmailInput) => void;
  result: SpamAnalysisResult | null;
  isAnalyzing: boolean;
  includeAi: boolean;
  onToggleAi: (val: boolean) => void;
  onAnalyze: (targetEmail?: EmailInput) => void;
  onTrainFeedback: (email: EmailInput, label: 'spam' | 'ham') => void;
  config: ClassifierConfig;
}

const VERDICT_META: Record<
  SpamVerdict,
  { label: string; textClass: string; bgClass: string; borderClass: string; barClass: string }
> = {
  legitimate: {
    label: 'Legitimate',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50/70',
    borderClass: 'border-emerald-200',
    barClass: 'bg-emerald-600',
  },
  suspicious: {
    label: 'Suspicious',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50/70',
    borderClass: 'border-amber-200',
    barClass: 'bg-amber-500',
  },
  spam: {
    label: 'Spam',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50/70',
    borderClass: 'border-red-200',
    barClass: 'bg-red-600',
  },
  phishing: {
    label: 'Phishing Threat',
    textClass: 'text-red-800',
    bgClass: 'bg-red-50/90',
    borderClass: 'border-red-300',
    barClass: 'bg-red-700',
  },
};

function VerdictIcon({ verdict, className }: { verdict: SpamVerdict; className?: string }) {
  if (verdict === 'legitimate') return <ShieldCheck className={className} />;
  if (verdict === 'suspicious') return <AlertTriangle className={className} />;
  return <ShieldAlert className={className} />;
}

function formatCategoryName(cat: string): string {
  const map: Record<string, string> = {
    legitimate: 'Legitimate Communication',
    promotional_spam: 'Promotional Spam',
    phishing: 'Credential Phishing',
    bec_impersonation: 'Executive Impersonation (BEC)',
    advance_fee_fraud: 'Advance-Fee Fraud',
    malware_lure: 'Malware Lure',
  };
  return map[cat] || cat;
}

export function EmailInspectorView({
  email,
  onChangeEmail,
  result,
  isAnalyzing,
  includeAi,
  onToggleAi,
  onAnalyze,
  onTrainFeedback,
  config,
}: EmailInspectorViewProps) {
  const [inputMode, setInputMode] = useState<'structured' | 'raw'>('structured');
  const [rawEmlText, setRawEmlText] = useState('');
  const [showHeaders, setShowHeaders] = useState(false);
  const [detailTab, setDetailTab] = useState<'tokens' | 'forensics' | 'ai'>('tokens');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLoadSample = (sampleId: string) => {
    const found = SAMPLE_EMAILS.find((s) => s.id === sampleId);
    if (found) {
      setInputMode('structured');
      onChangeEmail({ ...found });
      onAnalyze({ ...found });
    }
  };

  const handleRawParseAndAnalyze = () => {
    if (!rawEmlText.trim()) return;
    const parsed = parseRawEml(rawEmlText);
    onChangeEmail(parsed);
    setInputMode('structured');
    onAnalyze(parsed);
  };

  const handleEmlFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseRawEml(text);
    onChangeEmail(parsed);
    setInputMode('structured');
    onAnalyze(parsed);
    e.target.value = '';
  };

  const highlightedBodySegments = useMemo(() => {
    if (!result) return null;
    const text = result.input.body;
    const parts = text.split(/(\b[a-zA-Z0-9'-]+\b)/g);
    return parts.map((part, idx) => {
      const clean = part.toLowerCase().replace(/^['-]+|['-]+$/g, '');
      if (clean.length < 2) {
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      }
      const weight = getEffectiveLogOdds(clean, config);
      if (weight >= 0.85) {
        return (
          <mark
            key={idx}
            title={`Spam indicator "${clean}" (log-odds: +${weight.toFixed(2)})`}
            className="bg-red-100/80 text-red-900 border-b border-red-400 px-0.5 rounded-xs cursor-help"
          >
            {part}
          </mark>
        );
      }
      if (weight <= -0.85) {
        return (
          <mark
            key={idx}
            title={`Legitimate indicator "${clean}" (log-odds: ${weight.toFixed(2)})`}
            className="bg-emerald-100/70 text-emerald-900 border-b border-emerald-400 px-0.5 rounded-xs cursor-help"
          >
            {part}
          </mark>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  }, [result, config]);

  const verdictStyle = result ? VERDICT_META[result.verdict] : null;
  const maxImpact = result
    ? Math.max(1, ...result.topTokens.map((t) => Math.abs(t.impact)))
    : 1;

  return (
    <div className="space-y-6">
      {/* Sample Quick-Load Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
            Test samples:
          </span>
          {SAMPLE_EMAILS.map((sample) => {
            const active = email.id === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSample(sample.id!)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                {sample.title}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".eml,.txt"
            onChange={handleEmlFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            Import .EML
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Email Input Composer */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/50">
            <h2 className="text-sm font-semibold text-slate-900">Message Input</h2>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md border border-slate-200">
              <button
                type="button"
                onClick={() => setInputMode('structured')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  inputMode === 'structured'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Structured
              </button>
              <button
                type="button"
                onClick={() => setInputMode('raw')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  inputMode === 'raw'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Raw .EML
              </button>
            </div>
          </div>

          {inputMode === 'raw' ? (
            <div className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="raw-eml-input"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Paste full raw email source (headers + body)
                </label>
                <textarea
                  id="raw-eml-input"
                  value={rawEmlText}
                  onChange={(e) => setRawEmlText(e.target.value)}
                  rows={15}
                  placeholder={`From: Security Team <alert@example.com>\nSubject: Verify your account\nAuthentication-Results: spf=fail; dkim=none\n\nMessage body...`}
                  className="w-full px-3 py-2.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRawEmlText('')}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleRawParseAndAnalyze}
                  disabled={!rawEmlText.trim() || isAnalyzing}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Parse & Analyze
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onAnalyze();
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="email-subject"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Subject
                </label>
                <input
                  id="email-subject"
                  type="text"
                  value={email.subject}
                  onChange={(e) =>
                    onChangeEmail({ ...email, id: undefined, title: undefined, subject: e.target.value })
                  }
                  placeholder="Enter email subject line"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="email-sender"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    From Address
                  </label>
                  <input
                    id="email-sender"
                    type="text"
                    value={email.sender}
                    onChange={(e) =>
                      onChangeEmail({ ...email, id: undefined, title: undefined, sender: e.target.value })
                    }
                    placeholder="Sender <name@domain.com>"
                    className="w-full px-3 py-2 text-xs font-mono text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="email-reply-to"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Reply-To (Optional)
                  </label>
                  <input
                    id="email-reply-to"
                    type="text"
                    value={email.replyTo || ''}
                    onChange={(e) =>
                      onChangeEmail({ ...email, id: undefined, title: undefined, replyTo: e.target.value })
                    }
                    placeholder="reply@domain.com"
                    className="w-full px-3 py-2 text-xs font-mono text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowHeaders((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {showHeaders ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  Authentication & Transport Headers
                </button>
                {showHeaders && (
                  <textarea
                    value={email.headers || ''}
                    onChange={(e) =>
                      onChangeEmail({ ...email, id: undefined, headers: e.target.value })
                    }
                    rows={4}
                    placeholder="Authentication-Results: spf=pass; dkim=pass; dmarc=pass"
                    className="mt-2 w-full px-3 py-2 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="email-body"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Email Body
                </label>
                <textarea
                  id="email-body"
                  value={email.body}
                  onChange={(e) =>
                    onChangeEmail({ ...email, id: undefined, title: undefined, body: e.target.value })
                  }
                  rows={10}
                  placeholder="Paste email body content, HTML links, or message text..."
                  className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-md leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeAi}
                    onChange={(e) => onToggleAi(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                  Include Gemini semantic threat scan
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeEmail({ subject: '', sender: '', replyTo: '', headers: '', body: '' })
                    }
                    className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="submit"
                    disabled={isAnalyzing || (!email.body.trim() && !email.subject.trim())}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Search className="w-3.5 h-3.5" />
                    {isAnalyzing ? 'Inspecting...' : 'Analyze Email'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>

        {/* Right Column: Detection Results & Forensics */}
        <section className="lg:col-span-7 space-y-5">
          {!result && !isAnalyzing && (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <MailCheck className="w-9 h-9 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">
                Ready to Inspect Message
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                Select a sample message above, import a raw .EML file, or paste email content on the left to evaluate Naive Bayes log-odds, header authentication, URLs, and semantic intent.
              </p>
            </div>
          )}

          {isAnalyzing && (
            <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-4 animate-pulse">
              <div className="h-6 bg-slate-100 rounded w-1/3" />
              <div className="h-3 bg-slate-100 rounded w-full" />
              <div className="grid grid-cols-3 gap-4 pt-2">
                <div className="h-14 bg-slate-100 rounded" />
                <div className="h-14 bg-slate-100 rounded" />
                <div className="h-14 bg-slate-100 rounded" />
              </div>
            </div>
          )}

          {result && !isAnalyzing && verdictStyle && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              {/* Verdict Header Strip */}
              <div className={`p-5 border-b ${verdictStyle.borderClass} ${verdictStyle.bgClass}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <VerdictIcon
                      verdict={result.verdict}
                      className={`w-6 h-6 mt-0.5 shrink-0 ${verdictStyle.textClass}`}
                    />
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className={`text-lg font-bold tracking-tight ${verdictStyle.textClass}`}>
                          {verdictStyle.label}
                        </h3>
                        <span className="text-xs text-slate-500 tabular-nums">
                          · Threshold {(result.thresholdUsed * 100).toFixed(0)}%
                        </span>
                        {result.aiAnalysis && (
                          <span className="text-xs text-slate-600">
                            · {formatCategoryName(result.aiAnalysis.category)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {result.aiAnalysis
                          ? result.aiAnalysis.summary
                          : `${result.heuristics.length} forensic signal(s) triggered · ${result.urlFindings.length} URL(s) inspected`}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className={`text-2xl font-bold font-mono tabular-nums ${verdictStyle.textClass}`}>
                      {(result.combinedScore * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-slate-500">Composite Risk</div>
                  </div>
                </div>

                {/* Risk Gauge Bar with Threshold Marker */}
                <div className="mt-4 relative">
                  <div className="h-2 w-full bg-white/90 border border-slate-200/80 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${verdictStyle.barClass}`}
                      style={{ width: `${Math.round(result.combinedScore * 100)}%` }}
                    />
                  </div>
                  <div
                    className="absolute -top-1 w-0.5 h-4 bg-slate-900"
                    style={{ left: `${Math.round(result.thresholdUsed * 100)}%` }}
                    title={`Decision threshold: ${(result.thresholdUsed * 100).toFixed(0)}%`}
                  />
                </div>
              </div>

              {/* Sub-Metrics Strip */}
              <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/40">
                <div className="px-4 py-3">
                  <div className="text-xs text-slate-500">Naive Bayes ML</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                    {(result.mlProbability * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="px-4 py-3">
                  <div className="text-xs text-slate-500">Forensic Heuristics</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                    {result.heuristicScore} / 100
                  </div>
                </div>
                <div className="px-4 py-3">
                  <div className="text-xs text-slate-500">Semantic AI</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                    {result.aiAnalysis
                      ? `${(result.aiAnalysis.confidence * 100).toFixed(0)}%`
                      : includeAi
                      ? 'Unavailable'
                      : 'Off'}
                  </div>
                </div>
              </div>

              {/* AI Error Banner if upstream failed */}
              {result.aiError && (
                <div className="px-5 py-3 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Semantic AI inspection notice:</span>{' '}
                    {result.aiError} Deterministic ML & forensic checks completed normally.
                  </div>
                </div>
              )}

              {/* User Feedback / Incremental Training Bar */}
              <div className="px-5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
                <span className="text-xs text-slate-600">
                  {result.userFeedback
                    ? `Trained local model: marked as ${
                        result.userFeedback === 'spam' ? 'Spam' : 'Legitimate'
                      }`
                    : 'Teach local Naive Bayes model from this message:'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onTrainFeedback(result.input, 'ham')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                      result.userFeedback === 'ham'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                    Legitimate
                  </button>
                  <button
                    type="button"
                    onClick={() => onTrainFeedback(result.input, 'spam')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                      result.userFeedback === 'spam'
                        ? 'bg-red-50 text-red-800 border-red-300'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <ThumbsDown className="w-3 h-3" />
                    Spam / Phish
                  </button>
                </div>
              </div>

              {/* Detail Sub-Tabs */}
              <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setDetailTab('tokens')}
                  className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    detailTab === 'tokens'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Token Weights & Highlighted Text
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('forensics')}
                  className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    detailTab === 'forensics'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Header & URL Forensics ({result.urlFindings.length + result.heuristics.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('ai')}
                  className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    detailTab === 'ai'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Semantic Analysis
                </button>
              </div>

              {/* Tab Content */}
              <div className="p-5">
                {detailTab === 'tokens' && (
                  <div className="space-y-6">
                    {/* Highlighted Message Preview */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-slate-500" />
                          Annotated Message Body
                        </h4>
                        <div className="flex items-center gap-3 text-xs text-slate-500">
                          <span className="border-b-2 border-red-400">Spam signal</span>
                          <span className="border-b-2 border-emerald-400">Ham signal</span>
                        </div>
                      </div>
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-md text-sm text-slate-800 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                        {highlightedBodySegments}
                      </div>
                    </div>

                    {/* Naive Bayes Token Impact Chart */}
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800 mb-3">
                        Top Naive Bayes Token Contributions (Log-Odds Impact)
                      </h4>
                      {result.topTokens.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No strongly weighted vocabulary tokens matched in this message.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {result.topTokens.map((tok) => {
                            const isSpam = tok.impact > 0;
                            const pct = Math.min(100, (Math.abs(tok.impact) / maxImpact) * 100);
                            return (
                              <div
                                key={tok.token}
                                className="grid grid-cols-12 items-center gap-3 text-xs"
                              >
                                <div className="col-span-3 font-mono text-slate-800 truncate">
                                  {tok.token}
                                  {tok.count > 1 && (
                                    <span className="text-slate-400 ml-1">×{tok.count}</span>
                                  )}
                                </div>
                                <div className="col-span-7 flex items-center">
                                  <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden">
                                    <div
                                      className={`h-full ${
                                        isSpam ? 'bg-red-500' : 'bg-emerald-600'
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                                <div
                                  className={`col-span-2 text-right font-mono tabular-nums font-medium ${
                                    isSpam ? 'text-red-700' : 'text-emerald-700'
                                  }`}
                                >
                                  {isSpam ? `+${tok.impact.toFixed(2)}` : tok.impact.toFixed(2)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {detailTab === 'forensics' && (
                  <div className="space-y-6">
                    {/* Header Authentication Grid */}
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800 mb-3">
                        Sender & Authentication Inspection
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-slate-200 rounded-md p-3.5 bg-slate-50/50">
                        <div>
                          <div className="text-xs text-slate-500">SPF</div>
                          <div
                            className={`text-xs font-mono font-semibold mt-0.5 ${
                              result.headerFindings.spf === 'fail'
                                ? 'text-red-700'
                                : result.headerFindings.spf === 'pass'
                                ? 'text-emerald-700'
                                : 'text-slate-700'
                            }`}
                          >
                            {result.headerFindings.spf.toUpperCase()}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">DKIM</div>
                          <div
                            className={`text-xs font-mono font-semibold mt-0.5 ${
                              result.headerFindings.dkim === 'fail'
                                ? 'text-red-700'
                                : result.headerFindings.dkim === 'pass'
                                ? 'text-emerald-700'
                                : 'text-slate-700'
                            }`}
                          >
                            {result.headerFindings.dkim.toUpperCase()}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">DMARC</div>
                          <div
                            className={`text-xs font-mono font-semibold mt-0.5 ${
                              result.headerFindings.dmarc === 'fail'
                                ? 'text-red-700'
                                : result.headerFindings.dmarc === 'pass'
                                ? 'text-emerald-700'
                                : 'text-slate-700'
                            }`}
                          >
                            {result.headerFindings.dmarc.toUpperCase()}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">Reply-To Match</div>
                          <div
                            className={`text-xs font-mono font-semibold mt-0.5 ${
                              result.headerFindings.replyToMismatch
                                ? 'text-red-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {result.headerFindings.replyToMismatch ? 'MISMATCH' : 'ALIGNED'}
                          </div>
                        </div>
                      </div>

                      {result.headerFindings.anomalies.length > 0 && (
                        <ul className="mt-3 space-y-1.5">
                          {result.headerFindings.anomalies.map((anom, i) => (
                            <li
                              key={i}
                              className="text-xs text-red-800 flex items-start gap-2 bg-red-50/70 border border-red-200 rounded px-3 py-2"
                            >
                              <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                              <span>{anom}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Extracted URLs */}
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800 mb-3 flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 text-slate-500" />
                        Extracted URLs ({result.urlFindings.length})
                      </h4>
                      {result.urlFindings.length === 0 ? (
                        <p className="text-xs text-slate-500">No URLs detected in message body.</p>
                      ) : (
                        <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
                          {result.urlFindings.map((u, idx) => (
                            <div key={idx} className="p-3 text-xs space-y-1">
                              <div className="flex items-center justify-between gap-3">
                                <span className="font-mono text-slate-900 truncate">{u.url}</span>
                                <span
                                  className={`font-semibold shrink-0 ${
                                    u.riskLevel === 'high'
                                      ? 'text-red-700'
                                      : u.riskLevel === 'caution'
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                  }`}
                                >
                                  {u.riskLevel === 'high'
                                    ? 'High Risk'
                                    : u.riskLevel === 'caution'
                                    ? 'Caution'
                                    : 'Clean'}
                                </span>
                              </div>
                              <div className="text-slate-500">
                                Host: <span className="font-mono">{u.domain}</span>
                                {u.reasons.length > 0 && ` · ${u.reasons.join(' · ')}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Triggered Heuristics */}
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800 mb-3">
                        Triggered Forensic Rules ({result.heuristics.length})
                      </h4>
                      {result.heuristics.length === 0 ? (
                        <div className="text-xs text-emerald-700 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          No suspicious structural or behavioral heuristics triggered.
                        </div>
                      ) : (
                        <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
                          {result.heuristics.map((h) => (
                            <div key={h.id} className="p-3 flex items-start justify-between gap-4">
                              <div>
                                <div className="text-xs font-semibold text-slate-900">
                                  {h.label}
                                </div>
                                <div className="text-xs text-slate-600 mt-0.5">{h.detail}</div>
                              </div>
                              <span
                                className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${
                                  h.scoreDelta > 0 ? 'text-red-700' : 'text-emerald-700'
                                }`}
                              >
                                {h.scoreDelta > 0 ? `+${h.scoreDelta}` : h.scoreDelta} pts
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {detailTab === 'ai' && (
                  <div className="space-y-5">
                    {!result.aiAnalysis ? (
                      <div className="text-xs text-slate-600 py-4">
                        {result.aiError
                          ? `Semantic AI scan error: ${result.aiError}`
                          : 'Semantic AI scan was disabled for this run. Enable "Include Gemini semantic threat scan" and re-analyze to inspect social-engineering intent.'}
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-200">
                          <div>
                            <div className="text-xs text-slate-500">Threat Category</div>
                            <div className="text-sm font-semibold text-slate-900 mt-0.5">
                              {formatCategoryName(result.aiAnalysis.category)}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-500">AI Confidence</div>
                            <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                              {(result.aiAnalysis.confidence * 100).toFixed(1)}%
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-500">Model</div>
                            <div className="text-sm font-medium text-slate-900 mt-0.5">
                              {result.aiAnalysis.model}
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="text-xs font-semibold text-slate-800 mb-1.5">
                            Security Assessment
                          </h4>
                          <p className="text-sm text-slate-700 leading-relaxed">
                            {result.aiAnalysis.summary}
                          </p>
                        </div>

                        {result.aiAnalysis.tactics.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-slate-800 mb-2">
                              Detected Tactics
                            </h4>
                            <ul className="space-y-1.5 list-disc list-inside text-xs text-slate-700">
                              {result.aiAnalysis.tactics.map((t, i) => (
                                <li key={i}>{t}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {result.aiAnalysis.suspiciousQuotes.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-slate-800 mb-2">
                              Flagged Excerpts
                            </h4>
                            <div className="space-y-2">
                              {result.aiAnalysis.suspiciousQuotes.map((q, i) => (
                                <blockquote
                                  key={i}
                                  className="text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-2"
                                >
                                  "{q}"
                                </blockquote>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="pt-3 border-t border-slate-200">
                          <h4 className="text-xs font-semibold text-slate-800 mb-1">
                            Recommended Action
                          </h4>
                          <p className="text-xs text-slate-700">
                            {result.aiAnalysis.recommendation}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
