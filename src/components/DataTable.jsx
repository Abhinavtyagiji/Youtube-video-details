import { useState, useMemo } from 'react';
import { exportToCSV, exportToJSON, exportToExcelFormat } from '../utils/exportFormats';
import { DISPLAY_MODES } from '../utils/modes';
import CardView from './CardView';
import './DataTable.css';

const DataTable = ({ channels, searchQuery, isExporting, onExportStart, onExportEnd, displayMode = 'table' }) => {
  const [exportFormat, setExportFormat] = useState('excel');
  const [searchFilter, setSearchFilter] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [currentDisplayMode, setCurrentDisplayMode] = useState(displayMode);

  // Filter and sort channels
  const filteredAndSortedChannels = useMemo(() => {
    let filtered = channels;

    // Apply search filter
    if (searchFilter.trim()) {
      const query = searchFilter.toLowerCase();
      filtered = channels.filter(channel =>
        channel.title?.toLowerCase().includes(query) ||
        channel.description?.toLowerCase().includes(query) ||
        channel.email?.toLowerCase().includes(query) ||
        channel.country?.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    if (sortConfig.key) {
      filtered = [...filtered].sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];

        if (typeof aVal === 'string') {
          aVal = aVal.toLowerCase();
          bVal = bVal.toLowerCase();
        }

        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }, [channels, searchFilter, sortConfig]);

  // Show only first 1000 channels in UI
  const displayChannels = filteredAndSortedChannels.slice(0, 1000);
  const hasMore = filteredAndSortedChannels.length > 1000;

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleExport = async () => {
    if (channels.length === 0) return;

      onExportStart();

    try {
      switch (exportFormat) {
        case 'csv':
          exportToCSV(channels, searchQuery);
          break;
        case 'json':
          exportToJSON(channels, searchQuery);
          break;
        case 'excel':
          exportToExcelFormat(channels, searchQuery);
          break;
        default:
          exportToExcelFormat(channels, searchQuery);
      }
      onExportEnd(true);
    } catch (error) {
      console.error('Export error:', error);
      onExportEnd(false);
      alert('Error exporting data: ' + error.message);
    }
  };

  const getSocialBadges = (socialHandles) => {
    const badges = [];
    if (socialHandles?.instagram) badges.push({ label: 'IG', url: socialHandles.instagram });
    if (socialHandles?.twitter) badges.push({ label: 'TW', url: socialHandles.twitter });
    if (socialHandles?.facebook) badges.push({ label: 'FB', url: socialHandles.facebook });
    if (socialHandles?.linkedin) badges.push({ label: 'LI', url: socialHandles.linkedin });
    if (socialHandles?.telegram) badges.push({ label: 'TG', url: socialHandles.telegram });
    if (socialHandles?.website) badges.push({ label: 'WEB', url: socialHandles.website });
    return badges;
  };

  return (
    <div className="data-table-container">
      <div className="table-header">
        <div className="header-top">
          <h2>Extracted Channels ({channels.length.toLocaleString()})</h2>
          <div className="display-mode-selector">
            {Object.values(DISPLAY_MODES).map((mode) => (
              <button
                key={mode.id}
                className={`display-mode-btn ${currentDisplayMode === mode.id ? 'active' : ''}`}
                onClick={() => setCurrentDisplayMode(mode.id)}
                title={mode.description}
              >
                <span className="mode-icon">{mode.icon}</span>
                <span className="mode-name">{mode.name}</span>
              </button>
            ))}
          </div>
        </div>
        {hasMore && <p className="display-note">Showing first 1,000 channels. All {channels.length.toLocaleString()} channels will be included in export.</p>}
        
        <div className="table-controls">
          <div className="search-filter">
            <input
              type="text"
              placeholder="Search channels..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="filter-input"
            />
            {searchFilter && (
              <button
                className="clear-filter"
                onClick={() => setSearchFilter('')}
                title="Clear filter"
              >
                ×
              </button>
            )}
          </div>
          
          <div className="export-controls">
          <select
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value)}
            disabled={isExporting || channels.length === 0}
            className="format-selector"
          >
            <option value="excel">Excel</option>
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
          <button
            onClick={handleExport}
            disabled={isExporting || channels.length === 0}
            className="export-button"
          >
            {isExporting ? (
              <>
                <span className="spinner"></span>
                Exporting...
              </>
            ) : (
              <>
                <span className="export-icon">⬇</span>
                Export ({channels.length.toLocaleString()} channels)
              </>
            )}
          </button>
        </div>
        </div>
      </div>

      {channels.length > 0 ? (
        currentDisplayMode === 'card' ? (
          <CardView channels={displayChannels} />
        ) : (
          <div className={`table-wrapper ${currentDisplayMode === 'compact' ? 'compact' : ''}`}>
            <table className={`data-table ${currentDisplayMode === 'compact' ? 'compact-table' : ''}`}>
            <thead>
              <tr>
                <th>#</th>
                <th 
                  className="sortable" 
                  onClick={() => handleSort('title')}
                  title="Click to sort"
                >
                  Channel Name
                  {sortConfig.key === 'title' && (
                    <span className="sort-indicator">
                      {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                    </span>
                  )}
                </th>
                <th 
                  className="sortable" 
                  onClick={() => handleSort('subscriberCount')}
                  title="Click to sort"
                >
                  Subscribers
                  {sortConfig.key === 'subscriberCount' && (
                    <span className="sort-indicator">
                      {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                    </span>
                  )}
                </th>
                <th>Country</th>
                <th>Email</th>
                <th 
                  className="sortable" 
                  onClick={() => handleSort('videoCount')}
                  title="Click to sort"
                >
                  Videos
                  {sortConfig.key === 'videoCount' && (
                    <span className="sort-indicator">
                      {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                    </span>
                  )}
                </th>
                <th>Social Links</th>
              </tr>
            </thead>
            <tbody>
              {displayChannels.length > 0 ? (
                displayChannels.map((channel, index) => {
                  const badges = getSocialBadges(channel.socialHandles);
                  return (
                    <tr key={channel.id} className="table-row">
                      <td>{index + 1}</td>
                      <td className="channel-name" title={channel.title || 'N/A'}>
                        {channel.title || 'N/A'}
                      </td>
                      <td className="subscriber-count">
                        {channel.subscriberCount?.toLocaleString() || 0}
                      </td>
                      <td>{channel.country || 'N/A'}</td>
                      <td className="email-cell">
                        {channel.email ? (
                          <span 
                            className="email-link" 
                            title="Click to copy"
                            onClick={() => {
                              navigator.clipboard.writeText(channel.email);
                              // Visual feedback could be added here
                            }}
                          >
                            {channel.email}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>{channel.videoCount || 0}</td>
                      <td>
                        <div className="social-badges">
                          {badges.length > 0 ? (
                            badges.map((badge, i) => (
                              <a
                                key={i}
                                href={badge.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="social-badge"
                                title={badge.url}
                              >
                                {badge.label}
                              </a>
                            ))
                          ) : (
                            <span className="no-social">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="no-results">
                    {searchFilter ? 'No channels match your search.' : 'No channels to display.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        )
      ) : (
        <div className="no-data">
          <p>No channels extracted yet. Start an extraction to see data here.</p>
        </div>
      )}
    </div>
  );
};

export default DataTable;

