import * as XLSX from 'xlsx';

export const exportToExcel = (channels, searchQuery) => {
  // Prepare data for Excel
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

  rows.push(headers);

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

    rows.push(row);
  });

  // Create workbook
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Set column widths
  const colWidths = [
    { wch: 30 }, // Channel Name
    { wch: 50 }, // Description
    { wch: 80 }, // About
    { wch: 15 }, // Subscriber Count
    { wch: 12 }, // Country
    { wch: 25 }, // Email
    { wch: 30 }, // Instagram
    { wch: 30 }, // Twitter/X
    { wch: 30 }, // Facebook
    { wch: 40 }, // LinkedIn
    { wch: 30 }, // Telegram
    { wch: 40 }, // Website
    { wch: 12 }  // Total Videos
  ];

  // Video column widths (repeat 5 times)
  for (let i = 0; i < 5; i++) {
    colWidths.push(
      { wch: 40 }, // Title
      { wch: 50 }, // Link
      { wch: 12 }, // Views
      { wch: 12 }, // Comment Count
      { wch: 80 }, // All Comments
      { wch: 30 }  // Topics
    );
  }

  ws['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, 'Channels');

  // Generate filename
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const filename = `YouTube_Channels_${searchQuery}_${timestamp}.xlsx`;

  // Write file
  XLSX.writeFile(wb, filename);
};

