// Social handles extractor from text

export const extractSocialHandles = (text) => {
  if (!text) {
    return {
      instagram: null,
      twitter: null,
      facebook: null,
      linkedin: null,
      telegram: null,
      website: null
    };
  }

  const result = {
    instagram: null,
    twitter: null,
    facebook: null,
    linkedin: null,
    telegram: null,
    website: null
  };

  // Instagram patterns
  const instagramPatterns = [
    /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([a-zA-Z0-9._]+)/gi,
    /@([a-zA-Z0-9._]+)\s+(?:on\s+)?instagram/gi
  ];
  
  for (const pattern of instagramPatterns) {
    const match = text.match(pattern);
    if (match) {
      let handle = match[0];
      if (!handle.startsWith('http')) {
        handle = 'https://instagram.com/' + handle.replace(/@/g, '').replace(/instagram\.com\//g, '').replace(/on\s+instagram/gi, '').trim();
      } else if (!handle.startsWith('https://')) {
        handle = handle.replace('http://', 'https://');
      }
      result.instagram = handle.split(' ')[0].trim();
      break;
    }
  }

  // Twitter/X patterns
  const twitterPatterns = [
    /(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/([a-zA-Z0-9_]+)/gi,
    /@([a-zA-Z0-9_]+)\s+(?:on\s+)?(?:twitter|x)/gi
  ];
  
  for (const pattern of twitterPatterns) {
    const match = text.match(pattern);
    if (match) {
      let handle = match[0];
      if (!handle.startsWith('http')) {
        handle = 'https://twitter.com/' + handle.replace(/@/g, '').replace(/(?:twitter\.com|x\.com)\//g, '').replace(/on\s+(?:twitter|x)/gi, '').trim();
      } else if (!handle.startsWith('https://')) {
        handle = handle.replace('http://', 'https://');
      }
      // Normalize to twitter.com
      handle = handle.replace(/x\.com\//g, 'twitter.com/');
      result.twitter = handle.split(' ')[0].trim();
      break;
    }
  }

  // Facebook patterns
  const facebookPatterns = [
    /(?:https?:\/\/)?(?:www\.)?(?:facebook\.com|fb\.com)\/([a-zA-Z0-9.]+)/gi
  ];
  
  for (const pattern of facebookPatterns) {
    const match = text.match(pattern);
    if (match) {
      let handle = match[0];
      if (!handle.startsWith('http')) {
        handle = 'https://facebook.com/' + handle.replace(/(?:facebook\.com|fb\.com)\//g, '').trim();
      } else if (!handle.startsWith('https://')) {
        handle = handle.replace('http://', 'https://');
      }
      result.facebook = handle.split(' ')[0].trim();
      break;
    }
  }

  // LinkedIn patterns
  const linkedinPatterns = [
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:in|company)\/([a-zA-Z0-9-]+)/gi
  ];
  
  for (const pattern of linkedinPatterns) {
    const match = text.match(pattern);
    if (match) {
      let handle = match[0];
      if (!handle.startsWith('http')) {
        handle = 'https://linkedin.com/' + handle.replace(/linkedin\.com\//g, '').trim();
      } else if (!handle.startsWith('https://')) {
        handle = handle.replace('http://', 'https://');
      }
      result.linkedin = handle.split(' ')[0].trim();
      break;
    }
  }

  // Telegram patterns
  const telegramPatterns = [
    /(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/([a-zA-Z0-9_]+)/gi
  ];
  
  for (const pattern of telegramPatterns) {
    const match = text.match(pattern);
    if (match) {
      let handle = match[0];
      if (!handle.startsWith('http')) {
        handle = 'https://t.me/' + handle.replace(/(?:t\.me|telegram\.me)\//g, '').trim();
      } else if (!handle.startsWith('https://')) {
        handle = handle.replace('http://', 'https://');
      }
      result.telegram = handle.split(' ')[0].trim();
      break;
    }
  }

  // Website patterns (excluding social media and YouTube)
  const websitePatterns = [
    /(?:https?:\/\/)?(?:www\.)?([a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.[a-zA-Z]{2,})(?:\/[^\s]*)?/gi
  ];
  
  for (const pattern of websitePatterns) {
    const matches = text.match(pattern);
    if (matches) {
      for (const match of matches) {
        const url = match.toLowerCase();
        // Exclude social media and YouTube
        if (!url.includes('instagram.com') &&
            !url.includes('twitter.com') &&
            !url.includes('x.com') &&
            !url.includes('facebook.com') &&
            !url.includes('fb.com') &&
            !url.includes('linkedin.com') &&
            !url.includes('t.me') &&
            !url.includes('telegram.me') &&
            !url.includes('youtube.com') &&
            !url.includes('youtu.be')) {
          let website = match.trim();
          if (!website.startsWith('http')) {
            website = 'https://' + website;
          } else if (!website.startsWith('https://')) {
            website = website.replace('http://', 'https://');
          }
          result.website = website.split(' ')[0].trim();
          break;
        }
      }
      if (result.website) break;
    }
  }

  return result;
};

