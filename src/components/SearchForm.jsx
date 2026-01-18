import { useState } from 'react';
import { EXTRACTION_MODES, PROCESSING_MODES, getModeConfig } from '../utils/modes';
import './SearchForm.css';

const TARGET_COUNTS = [
  { value: 50, label: '50' },
  { value: 100, label: '100' },
  { value: 150, label: '150' },
  { value: 200, label: '200' },
  { value: 250, label: '250' },
  { value: 500, label: '500' },
  { value: 1000, label: '1,000' },
  { value: 2500, label: '2,500' },
  { value: 5000, label: '5,000' },
  { value: 10000, label: '10,000' },
  { value: 25000, label: '25,000' },
  { value: 50000, label: '50,000' },
  { value: 100000, label: '1,00,000 (1 Lakh)' },
  { value: 200000, label: '2,00,000 (2 Lakh)' },
  { value: 500000, label: '5,00,000 (5 Lakh)' },
  { value: 1000000, label: '10,00,000 (10 Lakh)' }
];

const SearchForm = ({ onSearch, loading, apiKey: initialApiKey, searchQuery: initialQuery, targetCount: initialTargetCount, modes, onModeChange }) => {
  const [apiKey, setApiKey] = useState(initialApiKey || '');
  const [searchQuery, setSearchQuery] = useState(initialQuery || '');
  const [targetCount, setTargetCount] = useState(initialTargetCount || 500);
  const [extractionMode, setExtractionMode] = useState(modes?.extraction || 'standard');
  const [processingMode, setProcessingMode] = useState(modes?.processing || 'balanced');

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!apiKey.trim()) {
      alert('Please enter your YouTube API Key');
      return;
    }
    
    if (!searchQuery.trim()) {
      alert('Please enter a search query');
      return;
    }

    onSearch(apiKey.trim(), searchQuery.trim(), targetCount, extractionMode, processingMode);
    
    // Update parent modes
    if (onModeChange) {
      onModeChange(prev => ({
        ...prev,
        extraction: extractionMode,
        processing: processingMode
      }));
    }
  };

  return (
    <form className="search-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="apiKey">YouTube API Key</label>
          <input
            type="password"
            id="apiKey"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter your YouTube API Key"
            disabled={loading}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="searchQuery">Search Query</label>
          <input
            type="text"
            id="searchQuery"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g., tech channels, cooking"
            disabled={loading}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="targetCount">Target Count</label>
          <select
            id="targetCount"
            value={targetCount}
            onChange={(e) => setTargetCount(Number(e.target.value))}
            disabled={loading}
          >
            {TARGET_COUNTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="modes-section">
        <div className="mode-group">
          <label htmlFor="extractionMode">Extraction Mode</label>
          <div className="mode-options">
            {Object.values(EXTRACTION_MODES).map((mode) => (
              <label key={mode.id} className="mode-option">
                <input
                  type="radio"
                  name="extractionMode"
                  value={mode.id}
                  checked={extractionMode === mode.id}
                  onChange={(e) => setExtractionMode(e.target.value)}
                  disabled={loading}
                />
                <span className="mode-content">
                  <span className="mode-icon">{mode.icon}</span>
                  <div className="mode-details">
                    <span className="mode-name">{mode.name}</span>
                    <span className="mode-description">{mode.description}</span>
                  </div>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="mode-group">
          <label htmlFor="processingMode">Processing Mode</label>
          <div className="mode-options">
            {Object.values(PROCESSING_MODES).map((mode) => (
              <label key={mode.id} className="mode-option">
                <input
                  type="radio"
                  name="processingMode"
                  value={mode.id}
                  checked={processingMode === mode.id}
                  onChange={(e) => setProcessingMode(e.target.value)}
                  disabled={loading}
                />
                <span className="mode-content">
                  <span className="mode-icon">{mode.icon}</span>
                  <div className="mode-details">
                    <span className="mode-name">{mode.name}</span>
                    <span className="mode-description">{mode.description}</span>
                  </div>
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>
      
      <button type="submit" className="submit-button" disabled={loading}>
        {loading ? (
          <>
            <span className="button-spinner"></span>
            Extracting...
          </>
        ) : (
          <>
            <span className="button-icon">▶</span>
            Start Extraction
          </>
        )}
      </button>
    </form>
  );
};

export default SearchForm;

