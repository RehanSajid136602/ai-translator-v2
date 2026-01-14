import React, { useEffect, useState, useCallback, useMemo, memo } from 'react';
import { X, Volume2, Globe, Settings } from 'lucide-react';
import { LANGUAGES } from '../constants/languages';

const SettingsModal = memo(({ 
  isOpen, 
  onClose, 
  voicePrefs, 
  setVoicePrefs, 
  rate, 
  setRate, 
  pitch, 
  setPitch,
  currentSourceLang,
  currentTargetLang
}) => {
  const [availableVoices, setAvailableVoices] = useState([]);

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const getVoicesForLang = useCallback((langCode) => {
    return availableVoices.filter(v => v.lang.startsWith(langCode));
  }, [availableVoices]);

  const renderVoiceSelect = useCallback((label, langCode) => {
    const voices = getVoicesForLang(langCode);
    const langName = LANGUAGES.find(l => l.code === langCode)?.name || langCode;

    if (voices.length === 0) return (
      <div className="setting-group">
        <label>{label} ({langName})</label>
        <div className="text-sm opacity-60 italic bg-info/10 p-2 rounded border border-info/20">
          No native voices found on your system for this language. 
          The app will automatically use a high-quality Cloud Fallback for speech.
        </div>
      </div>
    );

    return (
      <div className="setting-group">
        <label>{label} ({langName})</label>
        <select 
          value={voicePrefs[langCode] || ''}
          onChange={(e) => setVoicePrefs(prev => ({ ...prev, [langCode]: e.target.value }))}
          className="settings-select"
        >
          <option value="">Default Voice</option>
          {voices.map(voice => (
            <option key={voice.voiceURI} value={voice.voiceURI}>
              {voice.name}
            </option>
          ))}
        </select>
      </div>
    );
  }, [getVoicesForLang, voicePrefs, setVoicePrefs]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="flex items-center gap-2">
            <Settings size={24} className="text-accent-primary" /> 
            Settings
          </h2>
          <button className="icon-btn" onClick={onClose}><X size={24} /></button>
        </div>

        <div className="modal-body">
          <div className="settings-section">
            <h3 className="flex items-center gap-2 text-accent-secondary">
              <Volume2 size={18} /> Text-to-Speech
            </h3>
            
            <div className="range-group">
              <div className="flex justify-between">
                <label>Speed ({rate}x)</label>
              </div>
              <input 
                type="range" 
                min="0.5" 
                max="2" 
                step="0.1" 
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
              />
            </div>

            <div className="range-group">
              <div className="flex justify-between">
                <label>Pitch ({pitch})</label>
              </div>
              <input 
                type="range" 
                min="0.5" 
                max="2" 
                step="0.1" 
                value={pitch}
                onChange={(e) => setPitch(parseFloat(e.target.value))}
              />
            </div>
          </div>

          <div className="settings-section">
            <h3 className="flex items-center gap-2 text-accent-secondary">
              <Globe size={18} /> Preferred Voices
            </h3>
            <p className="text-sm opacity-70 mb-4">Select preferred voices for your current languages.</p>
            
            {renderVoiceSelect("Source Language", currentSourceLang)}
            {renderVoiceSelect("Target Language", currentTargetLang)}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
});

SettingsModal.displayName = 'SettingsModal';

export default SettingsModal;
