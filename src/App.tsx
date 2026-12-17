import { useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  History,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { BatchLabView } from './components/BatchLabView';
import { ClassifierRulesView } from './components/ClassifierRulesView';
import { EmailInspectorView } from './components/EmailInspectorView';
import { ScanHistoryView } from './components/ScanHistoryView';
import { SAMPLE_EMAILS } from './lib/sampleEmails';
import {
  analyzeEmailLocal,
  DEFAULT_CLASSIFIER_CONFIG,
  tokenizeText,
} from './lib/spamEngine';
import type { ClassifierConfig, EmailInput, SpamAnalysisResult } from './lib/types';

type ActiveTab = 'inspector' | 'batch' | 'history' | 'rules';

const STORAGE_HISTORY_KEY = 'mailguard_scan_history_v1';
const STORAGE_CONFIG_KEY = 'mailguard_classifier_config_v1';

const TAB_TITLES: Record<ActiveTab, string> = {
  inspector: 'Email Inspector',
  batch: 'Batch & Dataset Lab',
  history: 'Scan History',
  rules: 'Classifier & Rules',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('inspector');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [config, setConfig] = useState<ClassifierConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) {
        return { ...DEFAULT_CLASSIFIER_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // ignore malformed storage
    }
    return DEFAULT_CLASSIFIER_CONFIG;
  });

  const [history, setHistory] = useState<SpamAnalysisResult[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore malformed storage
    }
    return [];
  });

  const [currentEmail, setCurrentEmail] = useState<EmailInput>(SAMPLE_EMAILS[0]);
  const [currentResult, setCurrentResult] = useState<SpamAnalysisResult>(() =>
    analyzeEmailLocal(SAMPLE_EMAILS[0], DEFAULT_CLASSIFIER_CONFIG)
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [includeAi, setIncludeAi] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history.slice(0, 100)));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const handleAnalyzeEmail = async (overrideEmail?: EmailInput) => {
    const target = overrideEmail || currentEmail;
    if (!target.body.trim() && !target.subject.trim()) return;

    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: target,
          config,
          includeAi,
        }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || `Server responded with ${response.status}`);
      }

      const data = (await response.json()) as SpamAnalysisResult;
      setCurrentResult(data);
      setHistory((prev) => [data, ...prev.filter((item) => item.id !== data.id)].slice(0, 100));
    } catch (err: unknown) {
      const localFallback = analyzeEmailLocal(target, config);
      const errMsg =
        err instanceof Error ? err.message : 'Unable to reach server analysis endpoint.';
      const resultWithErr: SpamAnalysisResult = {
        ...localFallback,
        aiError: errMsg,
      };
      setCurrentResult(resultWithErr);
      setHistory((prev) => [resultWithErr, ...prev].slice(0, 100));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleTrainFeedback = (email: EmailInput, label: 'spam' | 'ham') => {
    const tokens = Array.from(
      new Set([...tokenizeText(email.subject), ...tokenizeText(email.body)])
    );

    const nextConfig: ClassifierConfig = {
      ...config,
      learnedSpamCounts: { ...config.learnedSpamCounts },
      learnedHamCounts: { ...config.learnedHamCounts },
      totalLearnedSpamDocs:
        config.totalLearnedSpamDocs + (label === 'spam' ? 1 : 0),
      totalLearnedHamDocs:
        config.totalLearnedHamDocs + (label === 'ham' ? 1 : 0),
    };

    for (const t of tokens) {
      if (label === 'spam') {
        nextConfig.learnedSpamCounts[t] = (nextConfig.learnedSpamCounts[t] || 0) + 1;
      } else {
        nextConfig.learnedHamCounts[t] = (nextConfig.learnedHamCounts[t] || 0) + 1;
      }
    }

    setConfig(nextConfig);
    const rescored = analyzeEmailLocal(email, nextConfig);
    const updated: SpamAnalysisResult = {
      ...rescored,
      aiAnalysis: currentResult?.aiAnalysis,
      aiError: currentResult?.aiError,
      userFeedback: label,
    };
    setCurrentResult(updated);
  };

  const handleExportCurrentJson = () => {
    if (!currentResult) return;
    const blob = new Blob([JSON.stringify(currentResult, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mailguard-report-${currentResult.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof ShieldCheck }> = [
    { id: 'inspector', label: 'Email Inspector', icon: Sparkles },
    { id: 'batch', label: 'Batch & Dataset Lab', icon: BarChart3 },
    { id: 'history', label: 'Scan History', icon: History },
    { id: 'rules', label: 'Classifier & Rules', icon: SlidersHorizontal },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-14 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            MailGuard
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.id === 'history' && history.length > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {history.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700">Detection Pipeline</div>
          <div>Naive Bayes TF-IDF · Header Auth · URL Forensics · Gemini Semantic Scan</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white border-r border-slate-200 flex flex-col z-50">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-700" />
                <span className="font-display text-base font-bold text-slate-900">MailGuard</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-slate-500 hover:text-slate-800 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1-2 primary actions on right */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 whitespace-nowrap">MailGuard</span>
              <span className="text-slate-300">/</span>
              <h1 className="font-semibold text-slate-900 truncate">
                {TAB_TITLES[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab === 'inspector' && currentResult && (
              <button
                type="button"
                onClick={handleExportCurrentJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                Export JSON
              </button>
            )}
            {activeTab !== 'inspector' && (
              <button
                type="button"
                onClick={() => setActiveTab('inspector')}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                New Scan
              </button>
            )}
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'inspector' && (
            <EmailInspectorView
              email={currentEmail}
              onChangeEmail={setCurrentEmail}
              result={currentResult}
              isAnalyzing={isAnalyzing}
              includeAi={includeAi}
              onToggleAi={setIncludeAi}
              onAnalyze={handleAnalyzeEmail}
              onTrainFeedback={handleTrainFeedback}
              config={config}
            />
          )}

          {activeTab === 'batch' && (
            <BatchLabView
              config={config}
              onThresholdChange={(threshold) => setConfig({ ...config, threshold })}
              onInspectEmail={(email) => {
                setCurrentEmail(email);
                setActiveTab('inspector');
                handleAnalyzeEmail(email);
              }}
            />
          )}

          {activeTab === 'history' && (
            <ScanHistoryView
              history={history}
              onSelectResult={(res) => {
                setCurrentEmail(res.input);
                setCurrentResult(res);
                setActiveTab('inspector');
              }}
              onDeleteResult={(id) =>
                setHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onClearHistory={() => setHistory([])}
              onGoToInspector={() => setActiveTab('inspector')}
            />
          )}

          {activeTab === 'rules' && (
            <ClassifierRulesView
              config={config}
              onUpdateConfig={setConfig}
              onResetConfig={() => setConfig(DEFAULT_CLASSIFIER_CONFIG)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
