// Mode configuration system

export const EXTRACTION_MODES = {
  QUICK: {
    id: 'quick',
    name: 'Quick Mode',
    description: 'Fast extraction with basic channel data (no comments, 2 videos)',
    fetchComments: false,
    maxVideos: 2,
    maxCommentsPerVideo: 0,
    icon: '⚡'
  },
  STANDARD: {
    id: 'standard',
    name: 'Standard Mode',
    description: 'Balanced extraction with moderate detail (comments, 5 videos)',
    fetchComments: true,
    maxVideos: 5,
    maxCommentsPerVideo: 1000,
    icon: '⚖️'
  },
  DETAILED: {
    id: 'detailed',
    name: 'Detailed Mode',
    description: 'Comprehensive extraction with all details (all comments, 10 videos)',
    fetchComments: true,
    maxVideos: 10,
    maxCommentsPerVideo: 2000,
    icon: '🔍'
  }
};

export const DISPLAY_MODES = {
  TABLE: {
    id: 'table',
    name: 'Table View',
    description: 'Traditional table layout',
    icon: '📊'
  },
  CARD: {
    id: 'card',
    name: 'Card View',
    description: 'Grid of channel cards',
    icon: '🃏'
  },
  COMPACT: {
    id: 'compact',
    name: 'Compact View',
    description: 'Dense table with more columns visible',
    icon: '📋'
  }
};

export const PROCESSING_MODES = {
  FAST: {
    id: 'fast',
    name: 'Fast Processing',
    description: 'Higher concurrency, faster extraction (may hit rate limits)',
    maxConcurrent: 8,
    delay: 200,
    icon: '🚀'
  },
  BALANCED: {
    id: 'balanced',
    name: 'Balanced Processing',
    description: 'Optimal balance between speed and reliability',
    maxConcurrent: 5,
    delay: 500,
    icon: '⚖️'
  },
  THOROUGH: {
    id: 'thorough',
    name: 'Thorough Processing',
    description: 'Lower concurrency, more reliable (safer for large datasets)',
    maxConcurrent: 3,
    delay: 2000,
    icon: '🛡️'
  }
};

export const getDefaultModes = () => ({
  extraction: EXTRACTION_MODES.STANDARD.id,
  display: DISPLAY_MODES.TABLE.id,
  processing: PROCESSING_MODES.BALANCED.id
});

export const getModeConfig = (type, modeId) => {
  const modes = {
    extraction: EXTRACTION_MODES,
    display: DISPLAY_MODES,
    processing: PROCESSING_MODES
  };
  
  const modeMap = modes[type];
  if (!modeMap) return null;
  
  // Find mode by id (case-insensitive)
  const mode = Object.values(modeMap).find(m => m.id.toLowerCase() === modeId?.toLowerCase());
  
  if (mode) return mode;
  
  // Return defaults if not found
  if (type === 'extraction') return EXTRACTION_MODES.STANDARD;
  if (type === 'processing') return PROCESSING_MODES.BALANCED;
  if (type === 'display') return DISPLAY_MODES.TABLE;
  
  return null;
};

