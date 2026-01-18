import { exportToExcel } from './excelExport';
import { exportLargeDatasetToExcel } from './largeFileExport';

// CSV escaping helper
const escapeCSV = (value) => {
  if (value === null || value === undefined) {
    return '';
  }
  const stringValue = String(value);
  // If contains comma, quote, or newline, wrap in quotes and escape quotes
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

export const exportToCSV = (channels, searchQuery) => {
  const rows = [];

  // Headers
  const headers = [
    'Channel Name',
    'Channel Description',
    'About Section',
    'Subscriber Count',
    'Country',
    'Email',
    'Instagram',
    'Twitter/X',
    'Facebook',
    'LinkedIn',
    'Telegram',
    'Website',
    'Total Videos'
  ];

  // Add video headers (5 videos)
  for (let i = 1; i <= 5; i++) {
    headers.push(
      `Video ${i} Title`,
      `Video ${i} Link`,
      `Video ${i} Views`,
      `Video ${i} Comment Count`,
      `Video ${i} All Comments`,
      `Video ${i} Topics`
    );
  }

  rows.push(headers.map(escapeCSV).join(','));

  // Add channel data
  channels.forEach((channel) => {
    const row = [
      channel.title || '',
      channel.description || '',
      channel.about || '',
      channel.subscriberCount || 0,
      channel.country || '',
      channel.email || '',
      channel.socialHandles?.instagram || '',
      channel.socialHandles?.twitter || '',
      channel.socialHandles?.facebook || '',
      channel.socialHandles?.linkedin || '',
      channel.socialHandles?.telegram || '',
      channel.socialHandles?.website || '',
      channel.videoCount || 0
    ];

    // Add video data (up to 5 videos)
    for (let i = 0; i < 5; i++) {
      const video = channel.videos?.[i];
      if (video) {
        row.push(
          video.title || '',
          video.link || '',
          video.views || 0,
          video.commentCount || 0,
          video.allComments || '',
          (video.tags || []).join(', ') || ''
        );
      } else {
        row.push('', '', 0, 0, '', '');
      }
    }

    rows.push(row.map(escapeCSV).join(','));
  });

  // Create CSV content
  const csvContent = rows.join('\n');

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  link.setAttribute('href', url);
  link.setAttribute('download', `YouTube_Channels_${searchQuery}_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToJSON = (channels, searchQuery) => {
  const data = {
    searchQuery,
    exportDate: new Date().toISOString(),
    totalChannels: channels.length,
    channels
  };

  const jsonContent = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  link.setAttribute('href', url);
  link.setAttribute('download', `YouTube_Channels_${searchQuery}_${timestamp}.json`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToExcelFormat = (channels, searchQuery) => {
  // Use large file export for datasets > 50,000 channels
  if (channels.length > 50000) {
    exportLargeDatasetToExcel(channels, searchQuery);
  } else {
    exportToExcel(channels, searchQuery);
  }
};

