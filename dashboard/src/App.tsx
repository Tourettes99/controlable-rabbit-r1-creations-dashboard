import { useState, useEffect, useRef } from 'react';
import { BentoCard } from './components/BentoCard';
import { Knob } from './components/Knob';
import { Slider } from './components/Slider';
import { QRCodeGenerator } from './components/QRCodeGenerator';
import { NetlifyManager } from './components/NetlifyManager';
import { Activity, Code, Eye, FileJson, Layers, Settings, Upload, Zap, Loader2, Link, Trash2, FileText, QrCode } from 'lucide-react';

function App() {
  // State for controls
  const [complexity, setComplexity] = useState(50);
  const [chaos, setChaos] = useState(20);
  const [creativity, setCreativity] = useState(75);
  const [uiDensity, setUiDensity] = useState(75);
  const [animationSpeed, setAnimationSpeed] = useState(50);
  const [colorPop, setColorPop] = useState(90);

  // State for prompts
  const [prompt, setPrompt] = useState('');
  const [logs, setLogs] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedAppId, setGeneratedAppId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'code' | 'design' | 'goal'>('design');
  const [appCode, setAppCode] = useState<{ html: string, css: string, js: string } | null>(null);

  // Advancement Level & Mode
  const [advancementLevel, setAdvancementLevel] = useState('Basic');
  const [generationMode, setGenerationMode] = useState<'create' | 'edit'>('create');

  // Load Project State
  const [availableApps, setAvailableApps] = useState<{ appId: string, mtime: number }[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // System Config (IP detection)
  const [serverConfig, setServerConfig] = useState<{ ip: string, port: number } | null>(null);

  // Knowledge Base State
  const [knowledgeDocs, setKnowledgeDocs] = useState<{ name: string, content: string, type: 'file' | 'url' }[]>([]);
  const [isConfiguringDocs, setIsConfiguringDocs] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Netlify State
  const [deployedUrl, setDeployedUrl] = useState<string | null>(null);

  // Dynamic API Base URL
  const API_BASE_URL = `http://${window.location.hostname}:3001`;

  // Fetch apps
  const fetchApps = () => {
    fetch(`${API_BASE_URL}/api/apps`)
      .then(res => res.json())
      .then(data => setAvailableApps(data.apps || []))
      .catch(err => console.error("Failed to list apps:", err));
  };

  useEffect(() => {
    fetchApps();
    fetchKnowledge();
    // Fetch Server Config (IP)
    fetch(`${API_BASE_URL}/api/config`)
      .then(res => res.json())
      .then(config => {
        console.log("Server Config:", config);
        setServerConfig(config);
      })
      .catch(err => console.error("Failed to fetch config:", err));
  }, []);

  const fetchKnowledge = () => {
    fetch(`${API_BASE_URL}/api/knowledge`)
      .then(res => res.json())
      .then(data => {
        if (data.docs) setKnowledgeDocs(data.docs);
      })
      .catch(err => console.error("Failed to load knowledge:", err));
  };

  const handleLoadApp = (appId: string) => {
    setGeneratedAppId(appId);
    setGenerationMode('edit');
    setIsDropdownOpen(false);
  };

  // Helper to format time
  const formatTimeAgo = (ms: number) => {
    const diff = Date.now() - ms;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  // Fetch code when appId changes
  useEffect(() => {
    if (generatedAppId) {
      fetchApps(); // Refresh list to update timestamps

      fetch(`${API_BASE_URL}/api/app/${generatedAppId}/code`)
        .then(async res => {
          if (!res.ok) throw new Error(`Server error: ${res.status}`);
          return res.json();
        })
        .then(data => setAppCode(data))
        .catch(err => {
          console.error("Failed to load code:", err);
          setAppCode(null);
        });

      // Default to Design view on new generation
      setActiveTab('design');
    }
  }, [generatedAppId]);

  const handleGenerate = async () => {
    if (!prompt) return;

    setIsGenerating(true);
    setLogs(prev => [...prev, `> Initializing generation sequence...`]);
    setLogs(prev => [...prev, `> Prompt: "${prompt.substring(0, 50)}${prompt.length > 50 ? '...' : ''}"`]);
    setLogs(prev => [...prev, `> Vibe: Cplx ${complexity}% | Chaos ${chaos}% | Crea ${creativity}%`]);
    setLogs(prev => [...prev, `> Style: Dens ${uiDensity}% | Anim ${animationSpeed}% | Pop ${colorPop}%`]);
    setLogs(prev => [...prev, `> Level: ${advancementLevel}`]);

    try {
      const response = await fetch('http://localhost:3001/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          complexity,
          chaos,
          creativity,
          // New parameters
          uiDensity,
          animationSpeed,
          colorPop,
          advancementLevel,
          // Pass appId only if editing
          appId: generationMode === 'edit' ? generatedAppId : undefined,
          knowledgeDocs // Include docs in payload
        })
      });

      const data = await response.json();

      if (data.success) {
        setGeneratedAppId(data.appId);
        setLogs(prev => [...prev, `> App generated successfully: ${data.appId}`]);
        console.log('[VibeCoder] App generated:', data.appId);
        // Auto-show QR code on new generation
        setShowQRCode(true);
      } else {
        const errorMsg = data.error || 'Unknown error occurred';
        setLogs(prev => [...prev, `> Error: ${errorMsg}`]);
        console.error('[VibeCoder] Generation Error:', errorMsg);
      }

    } catch (error) {
      console.error('[VibeCoder] Network/System Error:', error);
      setLogs(prev => [...prev, `> Connection failed.`]);
    } finally {
      setIsGenerating(false);
    }
  };

  // Knowledge Base Handlers
  const saveDoc = async (name: string, content: string, type: 'file' | 'url') => {
    try {
      const res = await fetch('http://localhost:3001/api/knowledge/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, content, type })
      });
      if (res.ok) {
        fetchKnowledge(); // Refresh list from server
        setLogs(prev => [...prev, `> Saved doc: ${name}`]);
      } else {
        alert("Failed to save doc");
      }
    } catch (e) {
      console.error(e);
      alert("Error saving doc");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      saveDoc(file.name, content, 'file');
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleAddLink = async () => {
    const url = window.prompt("Enter documentation URL:");
    if (!url) return;

    try {
      setLogs(prev => [...prev, `> Fetching doc: ${url}...`]);
      const response = await fetch('http://localhost:3001/api/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      const data = await response.json();
      if (response.ok) {
        // Save to persistent storage
        saveDoc(data.title || url, data.content, 'url');
      } else {
        alert("Failed to fetch URL: " + data.error);
        setLogs(prev => [...prev, `> Error fetching doc: ${data.error}`]);
      }
    } catch (error) {
      console.error(error);
      alert("Failed to fetch URL");
    }
  };

  const handleDeleteDoc = async (index: number) => {
    // We need the name to delete from server. 
    // Since we fetch from server, the local state 'docs' match server folders.
    const doc = knowledgeDocs[index];
    if (!doc) return;

    if (!window.confirm(`Delete ${doc.name}?`)) return;

    try {
      await fetch('http://localhost:3001/api/knowledge/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: doc.name })
      });
      fetchKnowledge();
    } catch (e) {
      console.error(e);
      alert("Failed to delete doc");
    }
  };


  // Helper to render content based on active tab
  const renderContent = () => {
    if (!generatedAppId && !isGenerating) return (
      <div className="flex flex-col items-center justify-center h-full opacity-50">
        <div className="w-[320px] h-[480px] border-4 border-[#333] rounded-[24px] flex items-center justify-center bg-black/50 shrink-0 mb-4">
          <span className="font-mono text-xs opacity-50">NO APP LOADED</span>
        </div>
        <p className="text-xs font-mono text-gray-500">Configure parameters and generate to start</p>
      </div>
    );

    if (isGenerating) return (
      <div className="flex flex-col items-center justify-center h-full">
        <Loader2 className="animate-spin text-[var(--md-sys-color-primary)] mb-4" size={48} />
        <div className="text-xs font-mono text-[var(--md-sys-color-primary)] animate-pulse">BOOTING SYSTEM...</div>
      </div>
    );

    if (activeTab === 'code' && appCode) {
      return (
        <div className="w-full h-full overflow-hidden flex flex-col items-center">
          <div className="w-[480px] flex-1 bg-black/80 rounded-xl border border-white/10 p-4 overflow-auto font-mono text-xs">
            <h3 className="text-[var(--md-sys-color-primary)] mb-2 font-bold flex items-center gap-2"><Code size={14} /> INDEX.HTML</h3>
            <pre className="text-gray-400 mb-6 whitespace-pre-wrap break-all">{appCode.html.substring(0, 500)}...</pre>

            <h3 className="text-white mb-2 font-bold flex items-center gap-2"><Code size={14} /> STYLE.CSS</h3>
            <pre className="text-gray-400 mb-6 whitespace-pre-wrap break-all">{appCode.css.substring(0, 500)}...</pre>

            <h3 className="text-[var(--md-sys-color-on-surface-variant)] mb-2 font-bold flex items-center gap-2"><Code size={14} /> SCRIPT.JS</h3>
            <pre className="text-gray-400 whitespace-pre-wrap break-all">{appCode.js.substring(0, 500)}...</pre>

            <div className="mt-4 pt-4 border-t border-white/10 text-center text-gray-500 italic">
              (Code truncated for preview)
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'goal') {
      return (
        <div className="w-full h-full flex flex-col items-center">
          <div className="w-[480px] bg-black/80 rounded-xl border border-white/10 p-6">
            <h3 className="text-xl font-bold text-white mb-4">Target Goal</h3>
            <div className="mb-6">
              <span className="text-xs uppercase text-gray-500 block mb-1">Original Prompt</span>
              <p className="text-sm text-gray-300 font-serif italic border-l-2 border-[var(--md-sys-color-primary)] pl-4">"{prompt}"</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs uppercase text-gray-500 block mb-1">Vibe Metrics</span>
                <ul className="text-xs font-mono text-[var(--md-sys-color-primary)]">
                  <li>Complexity: {complexity}%</li>
                  <li>Chaos: {chaos}%</li>
                  <li>Creativity: {creativity}%</li>
                </ul>
              </div>
              <div>
                <span className="text-xs uppercase text-gray-500 block mb-1">System Config</span>
                <ul className="text-xs font-mono text-white">
                  <li>Density: {uiDensity}%</li>
                  <li>Animation: {animationSpeed}%</li>
                  <li>Color Pop: {colorPop}%</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Default: 'design' (Preview)
    return (
      <div className="flex flex-col items-center">
        <iframe
          src={`http://localhost:3001/preview/${generatedAppId}/index.html`}
          className="w-[320px] h-[480px] border-none shadow-2xl rounded-[24px] shrink-0 bg-white"
          style={{ aspectRatio: '2/3' }}
          title="App Preview"
        />
      </div>
    );
  };

  // QR Code State
  const [showQRCode, setShowQRCode] = useState(false);

  // ... (fetchApps, useEffect, etc. - skipping unchanged lines)

  return (
    <div className="min-h-screen p-8 text-white">
      {showQRCode && generatedAppId && (
        <QRCodeGenerator
          onClose={() => setShowQRCode(false)}
          data={{
            title: `App ${generatedAppId.replace('app-', '')}`,
            url: deployedUrl || `http://${serverConfig?.ip || 'localhost'}:3001/preview/${generatedAppId}/index.html`, // Use deployed URL if available
            description: prompt || "Generated Vibe App",
            iconUrl: `http://${serverConfig?.ip || 'localhost'}:3001/api/logo`, // Local Proxy Icon
            themeColor: "#ff6d00"
          }}
        />
      )}

      <header className="mb-8 flex justify-between items-center px-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#ff6d00] to-white flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
            <Zap className="text-black fill-black" size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tighter neon-text">
              VIBE <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ff6d00] to-white">CODER</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)] tracking-[0.2em] uppercase">R1 App Generator</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-[#1c1b1f] rounded-full border border-white/10">
            <Activity size={16} className={`${isGenerating ? 'text-[#ff6d00] animate-pulse' : 'text-gray-500'}`} />
            <span className="text-xs font-mono">
              {isGenerating ? 'GENERATING...' : isConfiguringDocs ? 'CONFIGURING...' : `SYSTEM READY ${serverConfig ? `[${serverConfig.ip}]` : ''}`}
            </span>
          </div>

          <NetlifyManager
            appId={generatedAppId}
            onDeploySuccess={(url) => {
              setDeployedUrl(url);
              setShowQRCode(true);
            }}
          />

          {generatedAppId ? (
            <button
              onClick={() => setShowQRCode(true)}
              className="glass-button bg-[#ff6d00] text-black hover:bg-white hover:text-black flex items-center gap-2"
            >
              <QrCode size={16} /> QR CODE
            </button>
          ) : (
            <div className="text-xs text-gray-500 font-mono px-4">GENERATE APP TO LOAD</div>
          )}
        </div>
      </header >

      <main className="bento-grid">
        {/* LEFT COLUMN - MIXER CONTROLS */}
        <BentoCard title="Vibe Controls" className="col-span-4 md:col-span-8 xl:col-span-3 gap-8" rowSpan={4} step="1">
          <div className="flex flex-col gap-2 p-4 bg-[#121212] rounded-xl border border-white/5">
            <Knob label="Complexity" value={complexity} min={0} max={100} onChange={setComplexity} />
            <Knob label="Chaos" value={chaos} min={0} max={100} onChange={setChaos} />
            <Knob label="Creativity" value={creativity} min={0} max={100} onChange={setCreativity} />
          </div>

          <div className="space-y-6 px-2">
            <Slider label="UI Density" value={uiDensity} min={0} max={100} onChange={(e) => setUiDensity(parseInt(e.target.value))} />
            <Slider label="Animation Speed" value={animationSpeed} min={0} max={100} onChange={(e) => setAnimationSpeed(parseInt(e.target.value))} />
            <Slider label="Color Pop" value={colorPop} min={0} max={100} onChange={(e) => setColorPop(parseInt(e.target.value))} />
          </div>

          <div className="mt-4 p-4 rounded-xl border border-dashed border-white/20">
            <h4 className="text-xs uppercase text-gray-400 mb-3 font-semibold">Advancement Level</h4>
            <div className="flex bg-[#121212] rounded-lg p-1 gap-1">
              {['Basic', 'Pro', 'God Mode'].map((level) => (
                <button
                  key={level}
                  onClick={() => setAdvancementLevel(level)}
                  className={`flex-1 py-2 text-xs font-bold uppercase rounded transition-all duration-300 ${advancementLevel === level
                    ? 'bg-[#ff6d00] text-black shadow-lg'
                    : 'hover:bg-[#49454f] text-[#cac4d0]'
                    }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </BentoCard>

        {/* CENTER COLUMN - PREVIEW & OUTPUT */}
        {/* Expanded rowSpan for full device height */}
        <BentoCard className="col-span-4 md:col-span-8 xl:col-span-6 !p-0 group overflow-visible" rowSpan={4} step="3">
          <div className="absolute top-0 left-0 w-full h-12 bg-[#121212] border-b border-white/5 flex items-center justify-between px-4 z-10">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500/50" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
              <div className="w-3 h-3 rounded-full bg-green-500/50" />
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => setActiveTab('code')}
                className={`flex items-center gap-2 text-xs font-bold uppercase hover:text-[var(--md-sys-color-primary)] transition-colors ${activeTab === 'code' ? 'text-[var(--md-sys-color-primary)]' : 'text-gray-400'}`}
              >
                <Code size={14} /> Code
              </button>
              <button
                onClick={() => setActiveTab('design')}
                className={`flex items-center gap-2 text-xs font-bold uppercase hover:text-white transition-colors ${activeTab === 'design' ? 'text-white' : 'text-gray-400'}`}
              >
                <Layers size={14} /> Design
              </button>
              <button
                onClick={() => setActiveTab('goal')}
                className={`flex items-center gap-2 text-xs font-bold uppercase hover:text-[var(--md-sys-color-primary)] transition-colors ${activeTab === 'goal' ? 'text-[var(--md-sys-color-primary)]' : 'text-gray-400'}`}
              >
                <FileJson size={14} /> Goal
              </button>
            </div>
            <div className="flex items-center gap-2 text-gray-500 text-xs font-mono">
              <Eye size={14} /> PREVIEW
            </div>
          </div>

          <div className="w-full h-full pt-12 bg-[#050505] relative flex flex-col items-center justify-center p-8 overflow-auto">
            {renderContent()}

            {/* Log Console - Positioned below app for better interaction */}
            {logs.length > 0 && (
              <div className="mt-6 w-[480px] h-32 bg-black/80 backdrop-blur-sm rounded-lg p-3 font-mono text-xs text-green-400 overflow-y-auto border border-white/10 shadow-inner">
                {logs.map((log, i) => (
                  <div key={i} className="mb-1 border-b border-white/5 pb-1 last:border-0">{log}</div>
                ))}
              </div>
            )}
            {/* Background Grid Pattern */}
            <div className="absolute inset-0 opacity-10 pointer-events-none"
              style={{ backgroundImage: 'radial-gradient(#333 1px, transparent 1px)', backgroundSize: '20px 20px' }}
            />
          </div>
        </BentoCard>

        {/* RIGHT COLUMN - PROMPT & DOCS */}
        <BentoCard title="Prompt Engineering" className="col-span-4 md:col-span-4 xl:col-span-3" rowSpan={2} step="2">

          {/* LOAD OLD PROJECT SECTION */}
          <div className="mb-4 relative z-50">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="w-full flex items-center justify-between px-3 py-2 bg-[#2b2b2b] hover:bg-[#938f99]/20 border border-transparent rounded-lg text-xs font-mono transition-colors group"
            >
              <span className="text-gray-400 group-hover:text-white transition-colors">LOAD PROJECT</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider">{availableApps.length} SAVED</span>
                <div className={`transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`}>▼</div>
              </div>
            </button>

            {isDropdownOpen && (
              <div className="absolute top-full left-0 w-full mt-2 bg-[#1c1b1f] border border-white/20 rounded-xl overflow-hidden shadow-2xl max-h-[400px] overflow-y-auto z-[100]">
                <div className="p-2 grid grid-cols-2 gap-2">
                  {availableApps.map((app) => (
                    <button
                      key={app.appId}
                      onClick={() => handleLoadApp(app.appId)}
                      className={`group relative aspect-[9/16] rounded-xl overflow-hidden border transition-all duration-300 w-full hover:scale-[1.02] hover:shadow-lg ${generatedAppId === app.appId ? 'border-[#ff6d00] ring-1 ring-[#ff6d00]' : 'border-white/10 hover:border-white/30'}`}
                    >
                      {/* Full Background Preview */}
                      <div className="absolute inset-0 bg-black">
                        <iframe
                          src={`http://localhost:3001/preview/${app.appId}/index.html`}
                          className="w-full h-full border-none pointer-events-none select-none bg-white opacity-80 group-hover:opacity-100 transition-opacity"
                          tabIndex={-1}
                          title={`Thumb ${app.appId}`}
                        />
                      </div>

                      {/* Info Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent p-3 flex flex-col justify-end text-left">
                        <div className={`text-sm font-bold font-mono truncate transition-colors mb-0.5 ${generatedAppId === app.appId ? 'text-[#ff6d00]' : 'text-white'}`}>
                          {app.appId.replace('app-', '')}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${generatedAppId === app.appId ? 'bg-[#ff6d00]' : 'bg-green-500/50'}`}></span>
                          {formatTimeAgo(app.mtime)}
                        </div>
                      </div>

                      {/* Active Indicator */}
                      {generatedAppId === app.appId && (
                        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#ff6d00]" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Mode Toggle */}
          <div className="flex bg-[#121212] rounded-lg p-1 mb-4 border border-white/5">
            <button
              onClick={() => setGenerationMode('create')}
              className={`flex-1 py-1.5 text-xs font-bold uppercase rounded transition-all ${generationMode === 'create' ? 'bg-[#ff6d00] text-black' : 'text-[#cac4d0] hover:bg-[#49454f]'}`}
            >
              New App
            </button>
            <button
              onClick={() => generatedAppId && setGenerationMode('edit')}
              disabled={!generatedAppId}
              className={`flex-1 py-1.5 text-xs font-bold uppercase rounded transition-all ${generationMode === 'edit' ? 'bg-white text-black' : 'text-[#cac4d0]'} ${!generatedAppId ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#49454f]'}`}
            >
              Refine Current
            </button>
          </div>

          <label htmlFor="prompt-input" className="sr-only">Describe your app vibe</label>
          <textarea
            id="prompt-input"
            name="prompt"
            className="glass-input flex-1 resize-none text-sm font-mono mb-4 min-h-[80px]"
            placeholder={generationMode === 'edit' ? "Describe changes (e.g., 'Make the button blue')..." : "Describe your app vibe..."}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className={`w-full glass-button border-none text-black font-bold flex items-center justify-center gap-2 group disabled:opacity-50 mt-auto ${generationMode === 'edit' ? 'bg-white hover:bg-gray-200' : 'bg-[#ff6d00] hover:bg-[#ff852b]'}`}
          >
            {isGenerating ? <Loader2 className="animate-spin" /> : <Zap className="group-hover:text-black transition-colors" size={18} />}
            {isGenerating ? (generationMode === 'edit' ? 'UPDATING...' : 'GENERATING...') : (generationMode === 'edit' ? 'UPDATE APP' : 'GENERATE APP')}
          </button>
        </BentoCard>

        <BentoCard title="Knowledge Base" className="col-span-4 md:col-span-4 xl:col-span-3 min-h-[200px]" rowSpan={2}>
          <div className="flex flex-col gap-3 h-full">
            <div className="flex-1 overflow-y-auto pr-2 space-y-2">
              {/* Default SDK Lib */}
              <div className="flex items-center gap-3 p-3 rounded-lg bg-[#2b2b2b] border border-white/5 hover:bg-[#3d3d3d] cursor-pointer transition-colors group">
                <div className="p-2 rounded bg-blue-900 text-blue-400 group-hover:text-blue-300">
                  <FileJson size={20} />
                </div>
                <div className="flex-grow">
                  <div className="text-sm font-semibold">creations-sdk</div>
                  <div className="text-xs text-gray-400">Library Loaded</div>
                </div>
                <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
              </div>

              {/* Uploaded Docs */}
              {knowledgeDocs.map((doc, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-lg bg-[#2b2b2b] border border-white/5 hover:bg-[#3d3d3d] transition-colors group relative">
                  <div className={`p-2 rounded ${doc.type === 'url' ? 'bg-purple-900 text-purple-400' : 'bg-yellow-900 text-yellow-400'}`}>
                    {doc.type === 'url' ? <Link size={20} /> : <FileText size={20} />}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="text-sm font-semibold truncate">{doc.name}</div>
                    <div className="text-xs text-gray-400">{doc.type === 'url' ? 'Web Link' : 'Text File'}</div>
                  </div>
                  {isConfiguringDocs && (
                    <button
                      onClick={() => handleDeleteDoc(idx)}
                      className="text-red-400 hover:text-red-300 p-1 hover:bg-red-900/20 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 my-1" />

            <div className="flex gap-2">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                style={{ display: 'none' }}
                accept=".txt,.md,.json,.js,.css,.html"
                onChange={handleFileUpload}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 glass-button text-xs flex items-center justify-center gap-2 py-2 bg-transparent border border-[#938f99] text-[#ff6d00] hover:bg-[#ffdbcf] hover:text-[#391e00]"
              >
                <Upload size={14} /> Upload Docs
              </button>
              <button
                onClick={handleAddLink}
                className="flex-1 glass-button text-xs flex items-center justify-center gap-2 py-2 bg-transparent border border-[#938f99] text-[#ff6d00] hover:bg-[#ffdbcf] hover:text-[#391e00]"
              >
                <Link size={14} /> Add Link
              </button>
              <button
                onClick={() => setIsConfiguringDocs(!isConfiguringDocs)}
                className={`flex-1 glass-button text-xs flex items-center justify-center gap-2 py-2 bg-transparent border border-[#938f99] text-[#ff6d00] hover:bg-[#ffdbcf] hover:text-[#391e00] ${isConfiguringDocs ? 'bg-red-500/20 text-red-500 border-red-500' : ''}`}
              >
                <Settings size={14} /> {isConfiguringDocs ? 'Done' : 'Configure'}
              </button>
            </div>
          </div>
        </BentoCard>

      </main>
    </div >
  );
}

export default App;
