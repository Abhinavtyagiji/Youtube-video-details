import './CardView.css';

const CardView = ({ channels }) => {
  const getSocialBadges = (socialHandles) => {
    const badges = [];
    if (socialHandles?.instagram) badges.push({ label: 'IG', url: socialHandles.instagram, color: '#E4405F' });
    if (socialHandles?.twitter) badges.push({ label: 'TW', url: socialHandles.twitter, color: '#1DA1F2' });
    if (socialHandles?.facebook) badges.push({ label: 'FB', url: socialHandles.facebook, color: '#1877F2' });
    if (socialHandles?.linkedin) badges.push({ label: 'LI', url: socialHandles.linkedin, color: '#0077B5' });
    if (socialHandles?.telegram) badges.push({ label: 'TG', url: socialHandles.telegram, color: '#0088CC' });
    if (socialHandles?.website) badges.push({ label: 'WEB', url: socialHandles.website, color: '#666' });
    return badges;
  };

  return (
    <div className="card-view-container">
      <div className="cards-grid">
        {channels.map((channel) => {
          const badges = getSocialBadges(channel.socialHandles);
          return (
            <div key={channel.id} className="channel-card">
              <div className="card-header">
                {channel.thumbnail && (
                  <img src={channel.thumbnail} alt={channel.title} className="channel-thumbnail" />
                )}
                <div className="channel-info">
                  <h3 className="channel-title" title={channel.title}>
                    {channel.title || 'N/A'}
                  </h3>
                  <div className="channel-stats">
                    <span className="stat-item">
                      <strong>{channel.subscriberCount?.toLocaleString() || 0}</strong> subscribers
                    </span>
                    <span className="stat-item">
                      <strong>{channel.videoCount || 0}</strong> videos
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="card-body">
                {channel.description && (
                  <p className="channel-description" title={channel.description}>
                    {channel.description.length > 150 
                      ? channel.description.substring(0, 150) + '...' 
                      : channel.description}
                  </p>
                )}
                
                <div className="card-details">
                  <div className="detail-row">
                    <span className="detail-label">Country:</span>
                    <span className="detail-value">{channel.country || 'N/A'}</span>
                  </div>
                  {channel.email && (
                    <div className="detail-row">
                      <span className="detail-label">Email:</span>
                      <span 
                        className="detail-value email-link" 
                        onClick={() => navigator.clipboard.writeText(channel.email)}
                        title="Click to copy"
                      >
                        {channel.email}
                      </span>
                    </div>
                  )}
                </div>

                {badges.length > 0 && (
                  <div className="card-social">
                    <span className="social-label">Social Links:</span>
                    <div className="social-badges">
                      {badges.map((badge, i) => (
                        <a
                          key={i}
                          href={badge.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="social-badge"
                          style={{ '--badge-color': badge.color }}
                          title={badge.url}
                        >
                          {badge.label}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {channel.videos && channel.videos.length > 0 && (
                  <div className="card-videos">
                    <span className="videos-label">Recent Videos:</span>
                    <div className="videos-list">
                      {channel.videos.slice(0, 3).map((video, idx) => (
                        <a
                          key={idx}
                          href={video.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="video-item"
                          title={video.title}
                        >
                          <span className="video-title">{video.title || 'Untitled'}</span>
                          <span className="video-stats">
                            {video.views?.toLocaleString() || 0} views
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CardView;

