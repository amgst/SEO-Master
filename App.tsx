import React, { useState, useEffect, useRef } from 'react';
import { LayoutDashboard, FileText, Link as LinkIcon, Zap, Search, Globe, ChevronRight, BarChart2, ShieldCheck, Download, RefreshCw, ExternalLink, History, Clock, Trash2, FileJson, Share2 } from 'lucide-react';
import { AuditReport, AuditSectionData, AuditItem, AuditStatus } from './types';
import { generateSeoAudit } from './services/geminiService';
import ScoreGauge from './components/ScoreGauge';
import AuditCard from './components/AuditCard';
import GoogleSnippetPreview from './components/GoogleSnippetPreview';
import SocialSharePreview from './components/SocialSharePreview';

const HISTORY_STORAGE_KEY = 'seo_audit_history';
const MAX_HISTORY_ITEMS = 10;

const App: React.FC = () => {
  const [urlInput, setUrlInput] = useState('https://example.com');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [activeTab, setActiveTab] = useState<'meta' | 'content' | 'performance' | 'links'>('meta');
  const [error, setError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'google' | 'social'>('google');
  
  // History State
  const [auditHistory, setAuditHistory] = useState<AuditReport[]>([]);
  const [showHistoryMenu, setShowHistoryMenu] = useState(false);
  const historyMenuRef = useRef<HTMLDivElement>(null);

  // Load history from local storage on mount
  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (storedHistory) {
        setAuditHistory(JSON.parse(storedHistory));
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  // Close history menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (historyMenuRef.current && !historyMenuRef.current.contains(event.target as Node)) {
        setShowHistoryMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto-scroll to top on report load
  useEffect(() => {
    if (report) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [report]);

  const saveToHistory = (newReport: AuditReport) => {
    setAuditHistory(prev => {
      // Remove existing entry for this URL if exists (to bump it to top)
      const filtered = prev.filter(r => r.url !== newReport.url);
      const updated = [newReport, ...filtered].slice(0, MAX_HISTORY_ITEMS);
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const clearHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAuditHistory([]);
    localStorage.removeItem(HISTORY_STORAGE_KEY);
    setShowHistoryMenu(false);
  };

  const loadFromHistory = (savedReport: AuditReport) => {
    setReport(savedReport);
    setUrlInput(savedReport.url);
    setShowHistoryMenu(false);
  };

  const handleDownloadJson = () => {
    if (!report) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `seo-audit-${new URL(report.url).hostname}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    const trimmedInput = urlInput.trim();

    if (!trimmedInput) {
      setError("Please enter a URL to analyze.");
      return;
    }

    // Smart URL formatting and validation
    let formattedUrl = trimmedInput;
    if (!/^https?:\/\//i.test(formattedUrl)) {
        formattedUrl = `https://${formattedUrl}`;
    }

    try {
      const urlObj = new URL(formattedUrl);
      // Basic check to ensure it looks like a domain (has a dot and at least 2 chars TLD usually)
      if (!urlObj.hostname.includes('.') || urlObj.hostname.split('.').pop()?.length! < 2) {
         setError("Please enter a valid domain name (e.g., example.com).");
         return;
      }
    } catch (err) {
      setError("The URL format is invalid. Please check for typos.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setReport(null);
    setPreviewMode('google'); // Reset preview mode

    try {
      const data = await generateSeoAudit(formattedUrl);
      setReport(data);
      setUrlInput(formattedUrl);
      saveToHistory(data);
    } catch (err) {
      setError("Failed to analyze the website. Please check the URL accessibility or try again later.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateItem = (sectionKey: keyof AuditReport['sections'], itemId: string, newValue: string) => {
    if (!report) return;

    setReport(prev => {
      if (!prev) return null;
      
      const newSections = { ...prev.sections };
      const section = newSections[sectionKey];
      
      const itemIndex = section.items.findIndex(i => i.id === itemId);
      if (itemIndex > -1) {
        const updatedItem = { ...section.items[itemIndex], value: newValue };
        // Simple logic: if updated, assume it's manually fixed for now, change status to PASS for feedback
        // In a real app, we'd re-validate content.
        if (updatedItem.status !== AuditStatus.PASS) {
            updatedItem.status = AuditStatus.PASS; 
            updatedItem.description = "Manually updated by user.";
        }
        
        const newItems = [...section.items];
        newItems[itemIndex] = updatedItem;
        
        newSections[sectionKey] = {
            ...section,
            items: newItems
        };
      }

      const updatedReport = { ...prev, sections: newSections };
      return updatedReport;
    });
  };

  // Helper to find specific meta values for the preview
  const getMetaValue = (key: string) => {
    if (!report) return "";
    const item = report.sections.meta.items.find(i => i.id.includes(key) || i.label.toLowerCase().includes(key));
    return item ? item.value : "";
  };

  const renderContent = () => {
    if (isAnalyzing) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[70vh]">
          <div className="relative mb-8">
            <div className="w-20 h-20 border-4 border-slate-100 border-t-blue-600 rounded-full animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
               <Zap size={24} className="text-blue-600 animate-pulse" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Analyzing Website</h2>
          <p className="text-slate-500 max-w-md text-center mb-8">
            Our AI agents are crawling <span className="font-semibold text-slate-700">{urlInput}</span> to identify SEO opportunities...
          </p>
          
          <div className="max-w-sm w-full space-y-3 pl-8">
             <div className="flex items-center gap-3 text-sm text-slate-600 animate-[fadeIn_0.5s_ease-out_0s_both]">
                <div className="w-5 h-5 flex items-center justify-center rounded-full bg-green-100 text-green-600"><CheckCircleIcon /></div> 
                <span>Checking Meta Tags...</span>
             </div>
             <div className="flex items-center gap-3 text-sm text-slate-600 animate-[fadeIn_0.5s_ease-out_0.2s_both]">
                <div className="w-5 h-5 flex items-center justify-center rounded-full bg-green-100 text-green-600"><CheckCircleIcon /></div>
                <span>Analyzing Content Structure...</span>
             </div>
             <div className="flex items-center gap-3 text-sm text-slate-600 animate-[fadeIn_0.5s_ease-out_0.4s_both]">
                <div className="w-5 h-5 flex items-center justify-center rounded-full bg-green-100 text-green-600"><CheckCircleIcon /></div>
                <span>Evaluating Performance...</span>
             </div>
          </div>
        </div>
      );
    }

    if (!report) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 py-12">
          <div className="bg-white p-10 md:p-14 rounded-3xl shadow-2xl border border-slate-100 max-w-3xl w-full text-center relative overflow-hidden">
            
            {/* Background decoration */}
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-50 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
            <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-50 rounded-full blur-3xl opacity-50 pointer-events-none"></div>

            <div className="mb-10 relative z-10">
                <div className="inline-flex items-center justify-center p-3 bg-blue-50 rounded-2xl mb-6 text-blue-600 shadow-sm ring-1 ring-blue-100">
                    <Zap size={32} strokeWidth={2.5} />
                </div>
                <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6 tracking-tight">
                  SeoMaster <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">AI</span>
                </h1>
                <p className="text-lg text-slate-500 max-w-lg mx-auto leading-relaxed">
                  Instant, AI-powered SEO analysis. Enter your URL to identify issues, get optimization tips, and fix meta tags in real-time.
                </p>
            </div>
            
            <form onSubmit={handleAnalyze} className="relative max-w-xl mx-auto group z-10">
              {/* Glow effect behind input */}
              <div className={`absolute -inset-1 rounded-xl bg-gradient-to-r from-blue-400 via-purple-400 to-indigo-400 opacity-20 blur-md transition duration-500 group-hover:opacity-50 ${error ? 'from-red-400 to-orange-400 opacity-50' : ''}`}></div>
              
              <div className="relative flex items-center bg-white rounded-xl shadow-lg p-2 transition-all ring-1 ring-slate-100 focus-within:ring-2 focus-within:ring-blue-500">
                <div className="pl-3 pr-2 text-slate-400">
                  {error ? <ShieldCheck size={22} className="text-red-500" /> : <Globe size={22} className="text-blue-500" />}
                </div>
                <input 
                  type="text" 
                  placeholder="https://example.com" 
                  className="w-full py-3 bg-transparent outline-none text-slate-800 text-lg placeholder-slate-300 font-medium font-sans"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (error) setError(null);
                  }}
                  autoFocus
                />
                <button 
                  type="submit"
                  className="bg-slate-900 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-bold transition-all duration-300 shadow-md hover:shadow-lg flex items-center gap-2 whitespace-nowrap group-focus-within:bg-blue-600"
                >
                  <span className="hidden sm:inline">Audit Now</span>
                  <ChevronRight size={18} />
                </button>
              </div>
            </form>

            {/* Recent History Chips */}
            {auditHistory.length > 0 && (
              <div className="mt-6 flex flex-wrap justify-center gap-2 relative z-10">
                <span className="text-xs text-slate-400 font-medium py-1">Recent:</span>
                {auditHistory.slice(0, 3).map((h, i) => (
                  <button 
                    key={i}
                    onClick={() => loadFromHistory(h)}
                    className="text-xs bg-slate-50 hover:bg-white border border-slate-200 hover:border-blue-300 text-slate-600 hover:text-blue-600 px-3 py-1 rounded-full transition-all truncate max-w-[150px]"
                  >
                    {new URL(h.url).hostname}
                  </button>
                ))}
              </div>
            )}
            
            {/* Error Message with animation */}
            {error && (
               <div className="mt-5 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center justify-center gap-2 animate-[fadeIn_0.3s_ease-out] max-w-xl mx-auto shadow-sm">
                 <ShieldCheck size={16} /> {error}
               </div>
            )}
            
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center relative z-10">
               <div className="flex flex-col items-center gap-3 p-4 rounded-xl hover:bg-slate-50 transition-colors">
                 <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-green-600 shadow-sm border border-green-100">
                    <CheckCircleIcon />
                 </div>
                 <div>
                    <h3 className="font-bold text-slate-800 text-sm">Full SEO Audit</h3>
                    <p className="text-xs text-slate-500 mt-1">Detailed report cards</p>
                 </div>
               </div>
               <div className="flex flex-col items-center gap-3 p-4 rounded-xl hover:bg-slate-50 transition-colors">
                 <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shadow-sm border border-blue-100">
                    <Zap size={22} />
                 </div>
                 <div>
                    <h3 className="font-bold text-slate-800 text-sm">AI Suggestions</h3>
                    <p className="text-xs text-slate-500 mt-1">Smart optimization</p>
                 </div>
               </div>
               <div className="flex flex-col items-center gap-3 p-4 rounded-xl hover:bg-slate-50 transition-colors">
                 <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shadow-sm border border-purple-100">
                    <FileText size={22} />
                 </div>
                 <div>
                    <h3 className="font-bold text-slate-800 text-sm">Live Editor</h3>
                    <p className="text-xs text-slate-500 mt-1">Preview changes</p>
                 </div>
               </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-[fadeIn_0.5s_ease-out]">
        
        {/* Header Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              Audit Results for <span className="text-blue-600">{new URL(report.url).hostname}</span>
            </h1>
            <p className="text-slate-500 text-sm mt-1">Generated on {new Date(report.timestamp).toLocaleDateString()} at {new Date(report.timestamp).toLocaleTimeString()} • AI Analysis</p>
          </div>
          <div className="flex flex-wrap gap-3 relative" ref={historyMenuRef}>
             
             {/* History Dropdown */}
             <div className="relative">
                <button 
                  onClick={() => setShowHistoryMenu(!showHistoryMenu)}
                  className={`flex items-center gap-2 px-4 py-2 bg-white border rounded-lg hover:bg-slate-50 font-medium text-sm transition-colors ${showHistoryMenu ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-300 text-slate-700'}`}
                >
                  <History size={16} /> History
                </button>

                {showHistoryMenu && (
                  <div className="absolute top-full right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                    <div className="p-3 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                       <span className="text-xs font-bold text-slate-500 uppercase">Recent Audits</span>
                       {auditHistory.length > 0 && (
                         <button onClick={clearHistory} className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1">
                           <Trash2 size={12} /> Clear
                         </button>
                       )}
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {auditHistory.length === 0 ? (
                        <div className="p-4 text-center text-slate-400 text-sm">No history yet.</div>
                      ) : (
                        auditHistory.map((h, i) => (
                          <button 
                            key={i}
                            onClick={() => loadFromHistory(h)}
                            className="w-full text-left p-3 hover:bg-slate-50 border-b border-slate-50 last:border-0 flex items-start gap-3 transition-colors group"
                          >
                            <div className="mt-1 text-slate-400 group-hover:text-blue-500">
                               <Clock size={14} />
                            </div>
                            <div className="flex-1 min-w-0">
                               <p className="text-sm font-medium text-slate-700 truncate group-hover:text-blue-700">{new URL(h.url).hostname}</p>
                               <p className="text-xs text-slate-400">{new Date(h.timestamp).toLocaleDateString()}</p>
                            </div>
                            <div className={`text-xs font-bold px-1.5 py-0.5 rounded ${getScoreBadgeColor(h.overallScore)}`}>
                              {h.overallScore}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
             </div>

             <button onClick={handleDownloadJson} className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-sm transition-colors" title="Download JSON">
                <FileJson size={16} />
             </button>
             <button onClick={() => window.print()} className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-sm transition-colors">
                <Download size={16} /> Export PDF
             </button>
             <button onClick={() => handleAnalyze()} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm transition-colors shadow-sm shadow-blue-200">
                <RefreshCw size={16} /> Re-Analyze
             </button>
          </div>
        </div>

        {/* Top Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
           <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center col-span-1">
              <ScoreGauge score={report.overallScore} />
           </div>
           
           <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <SummaryCard title="Passed Checks" count={countStatus(report, AuditStatus.PASS)} type="success" />
              <SummaryCard title="Warnings" count={countStatus(report, AuditStatus.WARNING)} type="warning" />
              <SummaryCard title="Errors" count={countStatus(report, AuditStatus.ERROR)} type="error" />
           </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Sidebar Navigation */}
          <div className="lg:col-span-3">
             <div className="bg-white rounded-xl border border-slate-200 shadow-sm sticky top-6 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="font-bold text-slate-800">Checklist</h3>
                </div>
                <nav className="flex flex-col">
                  <NavItem 
                    active={activeTab === 'meta'} 
                    onClick={() => setActiveTab('meta')}
                    icon={<FileText size={18} />} 
                    label="Meta Tags" 
                    score={report.sections.meta.score} 
                  />
                  <NavItem 
                    active={activeTab === 'content'} 
                    onClick={() => setActiveTab('content')}
                    icon={<LayoutDashboard size={18} />} 
                    label="Content & Headings" 
                    score={report.sections.content.score} 
                  />
                  <NavItem 
                    active={activeTab === 'performance'} 
                    onClick={() => setActiveTab('performance')}
                    icon={<Zap size={18} />} 
                    label="Performance" 
                    score={report.sections.performance.score} 
                  />
                  <NavItem 
                    active={activeTab === 'links'} 
                    onClick={() => setActiveTab('links')}
                    icon={<LinkIcon size={18} />} 
                    label="Links & Authority" 
                    score={report.sections.links.score} 
                  />
                </nav>
             </div>
          </div>

          {/* Detailed Cards */}
          <div className="lg:col-span-9 space-y-6">
            
            {activeTab === 'meta' && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm mb-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                     <Search className="text-blue-500" size={20} />
                     Live Preview
                  </h3>
                  
                  {/* Preview Mode Toggle */}
                  <div className="flex p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                    <button 
                      onClick={() => setPreviewMode('google')}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${previewMode === 'google' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      <Globe size={14} /> Search Result
                    </button>
                    <button 
                      onClick={() => setPreviewMode('social')}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${previewMode === 'social' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      <Share2 size={14} /> Social Card
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-lg border border-slate-200 flex justify-center">
                   {previewMode === 'google' ? (
                     <GoogleSnippetPreview 
                        title={getMetaValue('title')} 
                        description={getMetaValue('description')} 
                        url={report.url} 
                     />
                   ) : (
                     <SocialSharePreview 
                        title={getMetaValue('title')} 
                        description={getMetaValue('description')} 
                        url={report.url}
                     />
                   )}
                </div>
              </div>
            )}

            <div>
               <div className="flex items-center justify-between mb-4">
                 <h2 className="text-xl font-bold text-slate-800 capitalize">{activeTab} Analysis</h2>
                 <span className={`px-3 py-1 rounded-full text-sm font-bold ${getScoreBadgeColor(report.sections[activeTab].score)}`}>
                    Score: {report.sections[activeTab].score}/100
                 </span>
               </div>
               
               <div className="space-y-4">
                 {report.sections[activeTab].items.map((item) => (
                   <AuditCard 
                     key={item.id} 
                     item={item} 
                     url={report.url}
                     onUpdate={(id, val) => handleUpdateItem(activeTab, id, val)}
                   />
                 ))}
               </div>
            </div>

            {/* Sources Display */}
            {report.sources && report.sources.length > 0 && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm mt-8">
                <h3 className="text-sm font-bold text-slate-500 uppercase mb-4 flex items-center gap-2">
                  <Globe size={16} /> Information Sources
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {report.sources.map((source, idx) => (
                    <a 
                      key={idx}
                      href={source.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 transition-all group"
                    >
                      <div className="bg-white p-1.5 rounded-full border border-slate-200 text-slate-400 group-hover:text-blue-500 transition-colors">
                        <ExternalLink size={14} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate group-hover:text-blue-700">{source.title}</p>
                        <p className="text-xs text-slate-400 truncate">{source.uri}</p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setReport(null)}>
            <div className="bg-blue-600 text-white p-1.5 rounded-lg">
              <BarChart2 size={24} />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">SeoMaster AI</span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#" className="text-slate-600 hover:text-blue-600 font-medium">Features</a>
            <a href="#" className="text-slate-600 hover:text-blue-600 font-medium">Pricing</a>
            <a href="#" className="text-slate-600 hover:text-blue-600 font-medium">Docs</a>
          </nav>
          <div className="flex items-center gap-4">
             <button className="hidden sm:block text-slate-600 hover:text-slate-900 font-medium">Log in</button>
             <button className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium transition-colors">Get Started</button>
          </div>
        </div>
      </header>

      <main>
        {renderContent()}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-20 py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
           <p className="text-slate-400">© 2024 SeoMaster AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

// Sub-components for cleaner App.tsx

const SummaryCard = ({ title, count, type }: { title: string, count: number, type: 'success' | 'warning' | 'error' }) => {
  const colors = {
    success: 'bg-green-50 text-green-700 border-green-200',
    warning: 'bg-orange-50 text-orange-700 border-orange-200',
    error: 'bg-red-50 text-red-700 border-red-200'
  };
  
  return (
    <div className={`p-4 rounded-xl border ${colors[type]} flex flex-col justify-center items-center`}>
       <span className="text-3xl font-bold mb-1">{count}</span>
       <span className="text-sm font-medium uppercase tracking-wide opacity-80">{title}</span>
    </div>
  );
};

const NavItem = ({ icon, label, score, active, onClick }: { icon: React.ReactNode, label: string, score: number, active: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between p-4 border-l-4 transition-all ${
      active 
      ? 'border-blue-600 bg-blue-50 text-blue-700' 
      : 'border-transparent hover:bg-slate-50 text-slate-600'
    }`}
  >
    <div className="flex items-center gap-3">
      {icon}
      <span className="font-medium">{label}</span>
    </div>
    <div className={`text-xs font-bold px-2 py-0.5 rounded ${getScoreBadgeColor(score)}`}>
      {score}
    </div>
  </button>
);

// Helpers
const CheckCircleIcon = () => (
  <svg className="w-5 h-5 text-current" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
);

const countStatus = (report: AuditReport, status: AuditStatus) => {
  let count = 0;
  if (!report || !report.sections) return 0;
  Object.values(report.sections).forEach(section => {
    count += section.items.filter(i => i.status === status).length;
  });
  return count;
};

const getScoreBadgeColor = (score: number) => {
  if (score >= 90) return 'bg-green-100 text-green-700';
  if (score >= 50) return 'bg-orange-100 text-orange-700';
  return 'bg-red-100 text-red-700';
};

export default App;