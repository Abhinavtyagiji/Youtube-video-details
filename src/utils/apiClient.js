// API client with retry logic and parallel batch processing

export const fetchWithRetry = async (url, retries = 3) => {
  let lastError;
  let backoff = 1000; // Initial backoff: 1 second

  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url);
      
      if (response.ok) {
        return await response.json();
      }

      // Check for quota exceeded
      if (response.status === 403) {
        const errorData = await response.json().catch(() => ({}));
        if (errorData.error?.message?.includes('quota') || 
            errorData.error?.message?.includes('quotaExceeded')) {
          throw new Error('API quota exceeded. Please try again later or use a different API key.');
        }
      }

      // Check for rate limiting
      if (response.status === 429) {
        if (i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, backoff));
          backoff = Math.min(backoff * 2, 10000); // Max 10 seconds
          continue;
        }
      }

      // For other errors, try to get error message
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`);
    } catch (error) {
      lastError = error;
      
      // If it's a quota error, don't retry
      if (error.message.includes('quota')) {
        throw error;
      }

      // If it's a network error or rate limit, retry with backoff
      if (i < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, backoff));
        backoff = Math.min(backoff * 2, 10000);
      }
    }
  }

  throw lastError || new Error('Request failed after retries');
};

export const fetchBatchesInParallel = async (urls, maxConcurrent = 5) => {
  const results = [];
  const errors = [];

  for (let i = 0; i < urls.length; i += maxConcurrent) {
    const batch = urls.slice(i, i + maxConcurrent);
    
    const batchPromises = batch.map(async (url, index) => {
      try {
        const result = await fetchWithRetry(url);
        return { success: true, data: result, index: i + index };
      } catch (error) {
        return { success: false, error: error.message, index: i + index };
      }
    });

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);

    // Small delay between batches
    if (i + maxConcurrent < urls.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return results;
};

