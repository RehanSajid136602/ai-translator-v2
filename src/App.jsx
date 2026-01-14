import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronDown, ArrowRightLeft, Mic, Volume2, X, Copy, Star, Share2,
  Info, CheckCircle, AlertCircle, FileText, Download, Loader2, Square
} from 'lucide-react';
import './index.css';
import './components/SettingsModal.css';
import Header from './components/Header';
import AudioVisualizer from './components/AudioVisualizer';
import HistoryPanel from './components/HistoryPanel';
import SettingsModal from './components/SettingsModal';
import { LANGUAGES } from './constants/languages';
import { translationWorker } from './workers/translationWorker.js';

const LanguageSelector = React.memo(({ langCode, isOpen, onToggle, onSelect, search, onSearch }) => {
  const selectedLang = LANGUAGES.find(l => l.code === langCode);

  const handleButtonClick = useCallback((e) => {
    e.stopPropagation();
    onToggle();
  }, [onToggle]);

  const handleDropdownClick = useCallback((e) => {
    e.stopPropagation();
  }, []);

  const handleLanguageSelect = useCallback((code) => {
    onSelect(code);
  }, [onSelect]);

  const handleSearchChange = useCallback((e) => {
    onSearch(e.target.value);
  }, [onSearch]);

  const filteredLanguages = useMemo(() => {
    if (!search.trim()) return LANGUAGES;
    const searchLower = search.toLowerCase();
    return LANGUAGES.filter(l => l.name.toLowerCase().includes(searchLower));
  }, [search]);

  return (
    <div className="lang-select-wrapper">
      <button className="lang-select-btn" onClick={handleButtonClick}>
        <span className="flex items-center gap-2">
          <span className={`fi fi-${selectedLang?.flag}`}></span>
          <span>{selectedLang?.name}</span>
        </span>
        <ChevronDown size={16} />
      </button>
      <div className={`lang-dropdown ${isOpen ? 'active' : ''}`} onClick={handleDropdownClick}>
        <div className="lang-search">
          <input
            type="text" placeholder="Search..." value={search}
            onChange={handleSearchChange} autoFocus
          />
        </div>
        <div className="lang-list">
          {filteredLanguages.map(lang => (
            <div
              key={lang.code} className={`lang-option ${lang.code === langCode ? 'selected' : ''}`}
              onClick={() => handleLanguageSelect(lang.code)}
            >
              <span className={`fi fi-${lang.flag}`}></span>
              <span>{lang.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

function App() {
  const [sourceLang, setSourceLang] = useState('auto');
  const [targetLang, setTargetLang] = useState('es');
  const [text, setText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem('translationHistory') || '[]'));
  const [favorites, setFavorites] = useState(() => JSON.parse(localStorage.getItem('favorites') || '[]'));
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [detectedLang, setDetectedLang] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [voicePrefs, setVoicePrefs] = useState(() => JSON.parse(localStorage.getItem('voicePrefs') || '{}'));
  const [rate, setRate] = useState(() => parseFloat(localStorage.getItem('ttsRate') || '1.0'));
  const [pitch, setPitch] = useState(() => parseFloat(localStorage.getItem('ttsPitch') || '1.0'));
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [langSearch, setLangSearch] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioStream, setAudioStream] = useState(null);
  const [ttsAudioUrl, setTtsAudioUrl] = useState(null);
  const [cachedTtsMeta, setCachedTtsMeta] = useState({ text: '', lang: '' });
  const [translationProgress, setTranslationProgress] = useState({ show: false, current: 0, total: 0, percent: 0 });
  const [isTranslating, setIsTranslating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const ttsBlobUrlRef = useRef(null);

  // Debounce Translation
  useEffect(() => {
    const timer = setTimeout(() => {
      if (text.trim()) translateText();
      else {
        setTranslatedText('');
        setTtsAudioUrl(null);
        setCachedTtsMeta({ text: '', lang: '' });
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [text, sourceLang, targetLang]);

  // Pre-fetch Audio with proper cleanup
  useEffect(() => {
    if (!translatedText || !targetLang) return;

    // Revoke previous blob URL to prevent memory leaks
    if (ttsBlobUrlRef.current) {
      URL.revokeObjectURL(ttsBlobUrlRef.current);
      ttsBlobUrlRef.current = null;
    }

    setTtsAudioUrl(null);
    const prefetch = async () => {
      try {
        const url = `/api/tts?text=${encodeURIComponent(translatedText)}&lang=${targetLang}`;
        const res = await fetch(url);
        if (res.ok) {
          const blob = await res.blob();
          const objectUrl = URL.createObjectURL(blob);
          ttsBlobUrlRef.current = objectUrl;
          setTtsAudioUrl(objectUrl);
          setCachedTtsMeta({ text: translatedText, lang: targetLang });
        }
      } catch (e) {}
    };
    prefetch();

    // Cleanup on unmount or dependency change
    return () => {
      if (ttsBlobUrlRef.current) {
        URL.revokeObjectURL(ttsBlobUrlRef.current);
        ttsBlobUrlRef.current = null;
      }
    };
  }, [translatedText, targetLang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Batch localStorage updates for better performance
  useEffect(() => {
    localStorage.setItem('translationHistory', JSON.stringify(history));
    localStorage.setItem('favorites', JSON.stringify(favorites));
  }, [history, favorites]);

  useEffect(() => {
    localStorage.setItem('voicePrefs', JSON.stringify(voicePrefs));
    localStorage.setItem('ttsRate', rate);
    localStorage.setItem('ttsPitch', pitch);
  }, [voicePrefs, rate, pitch]);

  useEffect(() => {
    const hide = () => setActiveDropdown(null);
    document.addEventListener('click', hide);
    return () => document.removeEventListener('click', hide);
  }, []);

  // Cleanup worker on unmount
  useEffect(() => {
    return () => {
      translationWorker.terminate();
    };
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts(p => [...p, { id, message, type }]);
    const timer = setTimeout(() => {
      setToasts(p => p.filter(t => t.id !== id));
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // Set up translation worker event handlers
  useEffect(() => {
    translationWorker.onProgress = (data) => {
      setTranslationProgress({
        show: true,
        current: data.current,
        total: data.total,
        percent: data.progress
      });
    };

    translationWorker.onComplete = (data) => {
      if (data.success) {
        setTranslatedText(data.translation);
        
        if (sourceLang === 'auto' && data.detectedLang) {
          const l = LANGUAGES.find(x => x.code === data.detectedLang);
          setDetectedLang(l ? l.name : data.detectedLang);
        }

        setHistory(p => [{
          source: text,
          target: data.translation,
          sourceLang: (sourceLang === 'auto' ? (data.detectedLang || 'auto') : sourceLang),
          targetLang,
          timestamp: new Date().toISOString()
        }, ...p].slice(0, 50));

        showToast(`Translation complete (${data.chunksProcessed} chunks)`, 'success');
      }
      setIsTranslating(false);
      setIsLoading(false);
      setTranslationProgress({ show: false, current: 0, total: 0, percent: 0 });
    };

    translationWorker.onError = (data) => {
      showToast(data.error || 'Translation failed', 'error');
      setIsTranslating(false);
      setIsLoading(false);
      setTranslationProgress({ show: false, current: 0, total: 0, percent: 0 });
    };

    return () => {
      translationWorker.onProgress = null;
      translationWorker.onComplete = null;
      translationWorker.onError = null;
    };
  }, [text, sourceLang, targetLang]);

  const translateText = () => {
    if (!text.trim() || isTranslating) return;

    setIsLoading(true);
    setIsTranslating(true);
    setTranslatedText('');
    setTranslationProgress({ show: false, current: 0, total: 0, percent: 0 });

    // Use worker for background translation
    translationWorker.translate(text, sourceLang, targetLang);
  };

  const speakText = async (txt, lang) => {
    if (!txt) return;

    // If already playing, stop first
    if (isPlaying) {
      stopSpeaking();
      return;
    }

    window.speechSynthesis.cancel();
    if (window.currentAudio) {
      window.currentAudio.pause();
      window.currentAudio = null;
    }

    setIsPlaying(true);

    try {
      showToast('Loading Neural Audio...', 'info');

      if (ttsAudioUrl && cachedTtsMeta.text === txt && cachedTtsMeta.lang === lang) {
        const audio = new Audio(ttsAudioUrl);
        window.currentAudio = audio;
        audio.play();
        audio.onended = () => setIsPlaying(false);
        audio.onerror = () => {
          setIsPlaying(false);
          nativeFallback(txt, lang);
        };
        return;
      }

      const res = await fetch(`/api/tts?text=${encodeURIComponent(txt)}&lang=${lang}`);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const audio = new Audio(URL.createObjectURL(blob));
      window.currentAudio = audio;
      audio.play();
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        setIsPlaying(false);
        nativeFallback(txt, lang);
      };
    } catch (e) {
      nativeFallback(txt, lang);
    }
  };

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    if (window.currentAudio) {
      window.currentAudio.pause();
      window.currentAudio = null;
    }
    setIsPlaying(false);
  }, []);

  const nativeFallback = (txt, lang) => {
    setIsPlaying(true);
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = lang;
    u.onend = () => setIsPlaying(false);
    u.onerror = () => setIsPlaying(false);
    window.speechSynthesis.speak(u);
  };

  const toggleRecording = async () => {
    if (!('webkitSpeechRecognition' in window)) return showToast('Not supported', 'error');
    if (isRecording) return recognitionRef.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setAudioStream(stream);
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SpeechRecognition();
      rec.lang = sourceLang === 'zh' ? 'zh-CN' : sourceLang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onstart = () => { setIsRecording(true); showToast('Listening...', 'success'); };
      rec.onresult = (e) => {
        let t = '';
        for (let i = e.resultIndex; i < e.results.length; ++i) {
          if (e.results[i].isFinal) {
            t += e.results[i][0].transcript;
          }
        }
        if (t.trim()) {
          setText(prev => (prev ? prev.trim() + ' ' : '') + t.trim());
        }
      };
      rec.onend = () => { setIsRecording(false); if (audioStream) audioStream.getTracks().forEach(x => x.stop()); };
      recognitionRef.current = rec;
      rec.start();
    } catch (e) { showToast('Mic Denied', 'error'); }
  };

  // Memoized event handlers
  const handleFileUpload = useCallback((e) => {
    const f = e.target.files?.[0];
    if (f) {
      const r = new FileReader();
      r.onload = (x) => setText(x.target.result);
      r.readAsText(f);
    }
  }, []);

  const handleFileButtonClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleClearText = useCallback(() => {
    setText('');
  }, []);

  const handleSwapLanguages = useCallback(() => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setText(translatedText);
    setTranslatedText(text);
  }, [sourceLang, targetLang, text, translatedText]);

  const handleDownloadTranslation = useCallback(() => {
    const b = new Blob([translatedText], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'translation.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  }, [translatedText]);

  const handleCopyToClipboard = useCallback(() => {
    navigator.clipboard.writeText(translatedText);
    showToast('Copied', 'success');
  }, [translatedText, showToast]);

  const handleToggleFavorite = useCallback(() => {
    const isF = favorites.some(f => f.source === text);
    if (isF) {
      setFavorites(p => p.filter(f => f.source !== text));
    } else {
      setFavorites(p => [{ source: text, target: translatedText, sourceLang, targetLang, timestamp: new Date().toISOString() }, ...p]);
    }
  }, [text, translatedText, sourceLang, targetLang, favorites]);

  const handleShare = useCallback(() => {
    if (navigator.share) {
      navigator.share({ title: 'Translation', text: translatedText });
    } else {
      showToast('Share not supported', 'info');
    }
  }, [translatedText, showToast]);

  const handleExportHistory = useCallback((format) => {
    let c;
    if (format === 'json') {
      c = JSON.stringify(history);
    } else {
      c = history.map(i => `${i.source},${i.target}`).join('\n');
    }
    const b = new Blob([c], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = `history.${format}`;
    a.click();
    URL.revokeObjectURL(a.href);
  }, [history]);

  const handleHistorySelect = useCallback((item) => {
    setSourceLang(item.sourceLang);
    setTargetLang(item.targetLang);
    setText(item.source);
    setTranslatedText(item.target);
    setIsHistoryOpen(false);
  }, []);

  const isFavorite = useMemo(() => {
    return favorites.some(f => f.source === text);
  }, [favorites, text]);

  // Memoize the isFavorite value for the render
  const favoriteIconFill = isFavorite ? "currentColor" : "none";

  return (
    <>
      <div className="bg-gradient-orb orb-1"></div><div className="bg-gradient-orb orb-2"></div><div className="bg-gradient-orb orb-3"></div><div className="bg-grain"></div>
      <div className="toast-container">{toasts.map(t => <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>)}</div>
      <Header toggleTheme={() => setTheme(t => t === 'light' ? 'dark' : 'light')} toggleHistory={() => setIsHistoryOpen(true)} toggleSettings={() => setIsSettingsOpen(true)} theme={theme} />
      <main className="container">
        <div className="translator-grid">
          <div className={`card ${isDragging ? 'dragging' : ''}`} onDragOver={e => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={e => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files[0]; if (f) { const r = new FileReader(); r.onload = x => setText(x.target.result); r.readAsText(f); } }}>
            <div className="flex justify-between items-center mb-2">
              <LanguageSelector langCode={sourceLang} isOpen={activeDropdown === 'source'} onToggle={() => setActiveDropdown('source')} onSelect={c => { setSourceLang(c); setActiveDropdown(null); }} search={langSearch} onSearch={setLangSearch} />
              {sourceLang === 'auto' && detectedLang && <div className="detected-badge">Detected: {detectedLang}</div>}
            </div>
            <div className="textarea-wrapper"><textarea value={text} onChange={e => setText(e.target.value)} placeholder="Type or drop .txt file..." spellCheck="false" autoFocus /><AudioVisualizer isRecording={isRecording} stream={audioStream} /></div>
            <div className="card-footer">
              <div className="action-group">
                <button className={`icon-btn mic-btn ${isRecording ? 'listening' : ''}`} onClick={toggleRecording}><div className="mic-waves"></div><Mic size={20} /></button>
                <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept=".txt" onChange={handleFileUpload} />
                <button className="icon-btn" onClick={handleFileButtonClick}><FileText size={20} /></button>
                <button
                  className={`icon-btn ${isPlaying ? 'tts-playing' : ''}`}
                  onClick={() => speakText(text, sourceLang)}
                  title={isPlaying ? 'Stop' : 'Listen'}
                >
                  {isPlaying ? <Square size={20} className="text-error" /> : <Volume2 size={20} />}
                </button>
              </div>
              <div className="action-group"><span className="font-mono text-sm opacity-50">{text.length}/25000</span><button className="icon-btn" onClick={handleClearText}><X size={20} /></button></div>
            </div>
          </div>
          <div className="swap-container"><button className="swap-btn" onClick={handleSwapLanguages}><ArrowRightLeft size={20} /></button></div>
          <div className="card">
            {(isLoading || isTranslating) && (
              <div className="loading-overlay">
                {translationProgress.show ? (
                  <div className="translation-progress">
                    <Loader2 size={40} className="spinner" />
                    <div className="progress-info">
                      <span>Translating chunk {translationProgress.current} of {translationProgress.total}...</span>
                      <div className="progress-bar">
                        <div 
                          className="progress-fill" 
                          style={{ width: `${translationProgress.percent}%` }}
                        ></div>
                      </div>
                      <span className="progress-percent">{Math.round(translationProgress.percent)}%</span>
                    </div>
                  </div>
                ) : (
                  <div className="loading-spinner"></div>
                )}
              </div>
            )}
            <LanguageSelector langCode={targetLang} isOpen={activeDropdown === 'target'} onToggle={() => setActiveDropdown('target')} onSelect={c => { setTargetLang(c); setActiveDropdown(null); }} search={langSearch} onSearch={setLangSearch} />
            <div className="textarea-wrapper"><textarea value={translatedText} readOnly placeholder="Translation" style={{ opacity: isLoading ? 0.7 : 1 }} /></div>
            <div className="card-footer">
              <div className="action-group">
                <button
                  className={`icon-btn ${isPlaying ? 'tts-playing' : ''}`}
                  onClick={() => speakText(translatedText, targetLang)}
                  title={isPlaying ? 'Stop' : 'Listen'}
                >
                  {isPlaying ? <Square size={20} className="text-error" /> : <Volume2 size={20} />}
                </button>
                <button className="icon-btn" onClick={handleDownloadTranslation}><Download size={20} /></button>
              </div>
              <div className="action-group">
                <button className="icon-btn" onClick={handleCopyToClipboard}><Copy size={20} /></button>
                <button className={`icon-btn ${isFavorite ? 'text-warning' : ''}`} onClick={handleToggleFavorite}><Star size={20} fill={favoriteIconFill} /></button>
                <button className="icon-btn" onClick={handleShare}><Share2 size={20} /></button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <HistoryPanel isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} history={history} onSelect={handleHistorySelect} onClear={() => setHistory([])} onExport={handleExportHistory} />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} voicePrefs={voicePrefs} setVoicePrefs={setVoicePrefs} rate={rate} setRate={setRate} pitch={pitch} setPitch={setPitch} currentSourceLang={sourceLang} currentTargetLang={targetLang} />
    </>
  );
}
export default App;
