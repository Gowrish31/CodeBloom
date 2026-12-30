import { ArrowUpRight, Play } from 'lucide-react';

const Resources = ({ topic, videos }) => {
  const items = videos?.items || [];
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${topic} tutorial`)}`;

  return (
    <div>
      {items.length > 0 ? (
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((video) => (
            <li key={video.id}>
              <a href={video.url} target="_blank" rel="noopener noreferrer" className="group block">
                <span className="relative block aspect-video overflow-hidden rounded-xl bg-leaf">
                  <img src={video.thumbnail} alt="" loading="lazy" width="320" height="180" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  <span className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
                    <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                  </span>
                </span>
                <span className="mt-3 line-clamp-2 font-semibold leading-snug group-hover:text-stem">{video.title}</span>
                <span className="mt-1 block text-sm text-soft">{video.channel}<span className="sr-only"> (opens YouTube in a new tab)</span></span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="max-w-prose rounded-xl bg-mist p-6">
          <h3 className="text-xl">No videos to show</h3>
          <p className="mt-1.5 text-soft">{videos?.message || 'Video results are not available for this course.'} You can look for tutorials on YouTube directly.</p>
        </div>
      )}
      <a href={searchUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary mt-8">
        Search YouTube for {topic.length > 30 ? 'this topic' : topic} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
};

export default Resources;
