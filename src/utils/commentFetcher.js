// Comment fetcher utility

export const fetchAllComments = async (apiKey, videoId, maxComments = 1000) => {
  try {
    const comments = [];
    let nextPageToken = null;
    const maxPerRequest = 100;
    const delay = 100; // 100ms delay between requests

    while (comments.length < maxComments) {
      let url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&maxResults=${maxPerRequest}&key=${apiKey}&order=relevance`;
      
      if (nextPageToken) {
        url += `&pageToken=${nextPageToken}`;
      }

      try {
        const response = await fetch(url);
        
        if (!response.ok) {
          // If comments are disabled or video not found, return empty
          if (response.status === 403 || response.status === 404) {
            return '';
          }
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        if (data.items && data.items.length > 0) {
          const videoComments = data.items.map(item => {
            const comment = item.snippet.topLevelComment.snippet.textDisplay;
            return comment.replace(/\n/g, ' ').replace(/\r/g, ' '); // Clean newlines
          });
          comments.push(...videoComments);
        }

        nextPageToken = data.nextPageToken;
        
        if (!nextPageToken || comments.length >= maxComments) {
          break;
        }

        // Delay before next request
        await new Promise(resolve => setTimeout(resolve, delay));
      } catch (error) {
        // If comments are disabled or other error, return what we have
        if (comments.length > 0) {
          break;
        }
        return '';
      }
    }

    // Join all comments with " | " separator
    return comments.slice(0, maxComments).join(' | ');
  } catch (error) {
    return '';
  }
};

