const axios = require('axios');
const env = require('../config/env');

const ENTITIES = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>' };
const decode = (value = '') => value.replace(/&(amp|quot|#39|lt|gt);/g, (entity) => ENTITIES[entity]);

const result = (status, items, message) => ({ status, items, message });

/**
 * Searches YouTube for tutorials. Never throws, because videos are an extra:
 * a failure is reported through `status` and never replaced with invented videos.
 */
async function searchVideos(topic, signal) {
  if (!env.youtube.apiKey) {
    return result('not_configured', [], 'Video search is not set up on this server.');
  }
  try {
    const { data } = await axios.get(`${env.youtube.baseUrl}/search`, {
      params: {
        part: 'snippet',
        q: `${topic} tutorial`,
        type: 'video',
        videoEmbeddable: 'true',
        safeSearch: 'strict',
        relevanceLanguage: 'en',
        maxResults: 6,
        key: env.youtube.apiKey
      },
      timeout: 10000,
      signal
    });
    const items = (data.items || [])
      .filter((item) => item.id?.videoId)
      .map((item) => ({
        id: item.id.videoId,
        title: decode(item.snippet.title),
        channel: decode(item.snippet.channelTitle),
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
        thumbnail: `https://i.ytimg.com/vi/${item.id.videoId}/mqdefault.jpg`
      }));
    return items.length > 0 ? result('ok', items, '') : result('empty', [], 'YouTube has no matching videos.');
  } catch (err) {
    if (signal?.aborted) return result('error', [], 'The search was cancelled.');
    const reason = err.response?.data?.error?.message || err.message;
    console.error(`[youtube] Search failed: ${err.response?.status || err.code || ''} ${reason}`);
    return result('error', [], 'YouTube could not be searched right now.');
  }
}

module.exports = { searchVideos };
