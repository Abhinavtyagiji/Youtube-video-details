import { useState, useEffect, useRef } from 'react';
import SearchForm from './components/SearchForm';
import DataTable from './components/DataTable';
import Toast from './components/Toast';
import { initDB, saveChannels, getAllChannels, clearStorage } from './utils/storage';
import { fetchWithRetry, fetchBatchesInParallel } from './utils/apiClient';
import { fetchAllComments } from './utils/commentFetcher';
import { extractSocialHandles } from './utils/socialHandlesExtractor';
import { getDefaultModes, getModeConfig } from './utils/modes';
import './App.css';

function App() {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [stats, setStats] = useState({ total: 0, processed: 0, rate: 0 });
  const [isExtracting, setIsExtracting] = useState(false);
  const [targetCount, setTargetCount] = useState(500);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState(null);
  const [modes, setModes] = useState(getDefaultModes());
  const shouldStopRef = useRef(false);
  const startTimeRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Load data from IndexedDB on mount
  useEffect(() => {
    const loadStoredData = async () => {
      try {
        await initDB();
        const storedChannels = await getAllChannels();
        setChannels(storedChannels);
        setStats({
          total: storedChannels.length,
          processed: storedChannels.length,
          rate: 0
        });
      } catch (error) {
        console.error('Error loading stored data:', error);
      }
    };

    loadStoredData();
  }, []);

  // Phase 1: Collect channel IDs
  const collectChannelIds = async (apiKey, query, targetCount) => {
    const channelIds = new Set();
    const queryVariations = [
      query,
      `${query} India`,
      `${query} channel`,
      `${query} Indian`,
      `India ${query}`
    ];

    const delay = targetCount > 50000 ? 2000 : 500;
    const maxSearchesPerVariation = 200;

    for (const variation of queryVariations) {
      if (shouldStopRef.current) break;

      let nextPageToken = null;
      let searchCount = 0;

      while (searchCount < maxSearchesPerVariation && channelIds.size < targetCount * 3) {
        if (shouldStopRef.current) break;

        try {
          let url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(variation)}&maxResults=50&key=${apiKey}`;
          
          if (nextPageToken) {
            url += `&pageToken=${nextPageToken}`;
          }

          const data = await fetchWithRetry(url);

          if (data.items) {
            data.items.forEach((item) => {
              if (item.id?.channelId) {
                channelIds.add(item.id.channelId);
              }
            });
          }

          nextPageToken = data.nextPageToken;
          searchCount++;

          if (!nextPageToken) break;

          // Update progress
          setStats(prev => ({
            ...prev,
            processed: channelIds.size
          }));

          await new Promise(resolve => setTimeout(resolve, delay));
        } catch (error) {
          console.error('Error in channel ID collection:', error);
          if (error.message.includes('quota')) {
            throw error;
          }
          break;
        }
      }
    }

    return Array.from(channelIds);
  };

  // Phase 2: Process channels
  const processChannels = async (apiKey, channelIds, targetCount, extractionMode, processingMode) => {
    const processedChannels = [];
    const batchSize = 100;
    
    // Get processing mode config
    const procMode = getModeConfig('processing', processingMode);
    let maxConcurrent = procMode.maxConcurrent;
    let delay = procMode.delay;
    
    // Adjust for large targets
    if (targetCount > 50000) {
      maxConcurrent = Math.min(maxConcurrent, 3);
      delay = Math.max(delay, 2000);
    }
    
    // Get extraction mode config
    const extMode = getModeConfig('extraction', extractionMode);

    startTimeRef.current = Date.now();

    for (let i = 0; i < channelIds.length && processedChannels.length < targetCount; i += batchSize * maxConcurrent) {
      if (shouldStopRef.current) break;

      const batchGroups = [];
      for (let j = 0; j < maxConcurrent && i + j * batchSize < channelIds.length; j++) {
        const batchStart = i + j * batchSize;
        const batchEnd = Math.min(batchStart + batchSize, channelIds.length);
        batchGroups.push(channelIds.slice(batchStart, batchEnd));
      }

      // Process batches in parallel
      const batchPromises = batchGroups.map(async (batch) => {
        if (shouldStopRef.current || processedChannels.length >= targetCount) {
          return [];
        }

        try {
          // Fetch channel details
          const idsParam = batch.join(',');
          const channelsUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails,brandingSettings&id=${idsParam}&key=${apiKey}`;
          
          const channelsData = await fetchWithRetry(channelsUrl);
          
          if (!channelsData.items) return [];

          const validChannels = [];

          for (const channelData of channelsData.items) {
            if (shouldStopRef.current || processedChannels.length >= targetCount) break;

            const snippet = channelData.snippet || {};
            const statistics = channelData.statistics || {};
            const contentDetails = channelData.contentDetails || {};
            const brandingSettings = channelData.brandingSettings || {};

            // Filter: Country must be 'IN' and subscribers < 1,000,000
            const country = snippet.country;
            const subscriberCount = parseInt(statistics.subscriberCount || 0);

            if (country !== 'IN' || subscriberCount >= 1000000) {
              continue;
            }

            // Extract email from about section
            const about = brandingSettings.channel?.description || snippet.description || '';
            const emailMatch = about.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
            const email = emailMatch ? emailMatch[0] : null;

            // Extract social handles
            const socialHandles = extractSocialHandles(about);

            // Fetch uploads playlist
            const uploadsPlaylistId = contentDetails.relatedPlaylists?.uploads;
            let videos = [];

            if (uploadsPlaylistId) {
              try {
                // Get videos based on extraction mode
                const maxVideos = extMode.maxVideos;
                const playlistUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxVideos}&key=${apiKey}`;
                const playlistData = await fetchWithRetry(playlistUrl);

                if (playlistData.items && playlistData.items.length > 0) {
                  const videoIds = playlistData.items
                    .map(item => item.snippet?.resourceId?.videoId)
                    .filter(Boolean);

                  if (videoIds.length > 0) {
                    // Fetch video details
                    const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoIds.join(',')}&key=${apiKey}`;
                    const videosData = await fetchWithRetry(videosUrl);

                    if (videosData.items) {
                      // Process each video
                      for (const videoItem of videosData.items) {
                        const videoSnippet = videoItem.snippet || {};
                        const videoStats = videoItem.statistics || {};
                        const videoId = videoItem.id;

                        // Fetch comments based on extraction mode
                        let allComments = '';
                        if (extMode.fetchComments) {
                          allComments = await fetchAllComments(apiKey, videoId, extMode.maxCommentsPerVideo);
                        }

                        videos.push({
                          id: videoId,
                          title: videoSnippet.title || '',
                          views: parseInt(videoStats.viewCount || 0),
                          commentCount: parseInt(videoStats.commentCount || 0),
                          publishedAt: videoSnippet.publishedAt || '',
                          tags: videoSnippet.tags || [],
                          description: videoSnippet.description || '',
                          link: `https://www.youtube.com/watch?v=${videoId}`,
                          allComments: allComments
                        });
                      }
                    }
                  }
                }
              } catch (error) {
                console.error('Error fetching videos:', error);
                // Continue even if video fetch fails
              }
            }

            const channel = {
              id: channelData.id,
              title: snippet.title || '',
              description: snippet.description || '',
              thumbnail: snippet.thumbnails?.default?.url || '',
              subscriberCount: subscriberCount,
              videoCount: parseInt(statistics.videoCount || 0),
              country: country,
              customUrl: snippet.customUrl || null,
              about: about,
              email: email,
              socialHandles: socialHandles,
              videos: videos.slice(0, extMode.maxVideos)
            };

            validChannels.push(channel);
          }

          return validChannels;
        } catch (error) {
          console.error('Error processing batch:', error);
          if (error.message.includes('quota')) {
            throw error;
          }
          return [];
        }
      });

      const batchResults = await Promise.all(batchPromises);
      const newChannels = batchResults.flat();

      processedChannels.push(...newChannels);

      // Save to IndexedDB
      if (newChannels.length > 0) {
        await saveChannels(newChannels);
      }

      // Update state using functional update to avoid stale closure
      setChannels(prevChannels => {
        const allChannels = [...prevChannels, ...newChannels];
        
        // Update stats based on the new channel count
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const rate = allChannels.length / elapsed;
        setStats({
          total: allChannels.length,
          processed: allChannels.length,
          rate: rate
        });
        
        return allChannels;
      });

      // Delay between batch groups
      if (i + batchSize * maxConcurrent < channelIds.length && processedChannels.length < targetCount) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    return processedChannels;
  };

  const handleSearch = async (key, query, count, extractionMode, processingMode) => {
    setApiKey(key);
    setSearchQuery(query);
    setTargetCount(count);
    setError(null);
    setLoading(true);
    setIsExtracting(true);
    shouldStopRef.current = false;

    try {
      // Phase 1: Collect channel IDs
      setStats({ total: 0, processed: 0, rate: 0 });
      const channelIds = await collectChannelIds(key, query, count);

      if (shouldStopRef.current) {
        setLoading(false);
        setIsExtracting(false);
        return;
      }

      // Phase 2: Process channels with modes
      await processChannels(key, channelIds, count, extractionMode, processingMode);
      
      if (!shouldStopRef.current) {
        showToast(`Successfully extracted ${channels.length} channels!`, 'success');
      } else {
        showToast('Extraction stopped. Data saved.', 'info');
      }
    } catch (error) {
      console.error('Extraction error:', error);
      setError(error.message || 'An error occurred during extraction');
      showToast(error.message || 'An error occurred during extraction', 'error');
    } finally {
      setLoading(false);
      setIsExtracting(false);
    }
  };

  const handleStop = () => {
    shouldStopRef.current = true;
    setLoading(false);
    setIsExtracting(false);
    showToast('Extraction stopped. Your data has been saved.', 'info');
  };

  const handleExportStart = () => {
    setIsExporting(true);
  };

  const handleExportEnd = (success = true) => {
    setIsExporting(false);
    if (success) {
      showToast('Export completed successfully!', 'success');
    }
  };

  const progressPercentage = targetCount > 0 ? Math.min((stats.total / targetCount) * 100, 100) : 0;

  return (
    <div className="app">
      <header className="app-header">
        <h1>YouTube Channel Data Extractor</h1>
        <p>Extract and analyze YouTube channel data with real-time progress tracking</p>
      </header>

      <div className="app-content">
        <SearchForm
          onSearch={handleSearch}
          loading={loading}
          apiKey={apiKey}
          searchQuery={searchQuery}
          targetCount={targetCount}
          modes={modes}
          onModeChange={setModes}
        />

        {isExtracting && (
          <div className="stats-panel">
            <div className="stats-grid">
              <div className="stats-item">
                <span className="stats-label">Total Extracted:</span>
                <span className="stats-value animate-number">{stats.total.toLocaleString()}</span>
              </div>
              <div className="stats-item">
                <span className="stats-label">Target:</span>
                <span className="stats-value">{targetCount.toLocaleString()}</span>
              </div>
              <div className="stats-item">
                <span className="stats-label">Progress:</span>
                <span className="stats-value">{progressPercentage.toFixed(1)}%</span>
              </div>
              <div className="stats-item">
                <span className="stats-label">Rate:</span>
                <span className="stats-value animate-number">{stats.rate.toFixed(2)} channels/sec</span>
              </div>
            </div>
            <div className="progress-bar-container">
              <div className="progress-bar" style={{ width: `${progressPercentage}%` }}></div>
            </div>
            <button onClick={handleStop} className="stop-button">
              <span className="stop-icon">⏹</span>
              Stop Extraction
            </button>
          </div>
        )}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <DataTable
          channels={channels}
          searchQuery={searchQuery}
          isExporting={isExporting}
          onExportStart={handleExportStart}
          onExportEnd={handleExportEnd}
          displayMode={modes.display}
        />
      </div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

export default App;

