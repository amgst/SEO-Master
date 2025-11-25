import React from 'react';
import { Globe } from 'lucide-react';

interface SocialSharePreviewProps {
  title: string;
  description: string;
  url: string;
}

const SocialSharePreview: React.FC<SocialSharePreviewProps> = ({ title, description, url }) => {
  let hostname = 'example.com';
  try {
    hostname = new URL(url).hostname.toUpperCase();
  } catch (e) {
    // ignore invalid url for preview
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm max-w-lg w-full font-sans overflow-hidden mx-auto">
      {/* Social Platform Header Mock */}
      <div className="p-3 flex items-center gap-3 border-b border-slate-100 bg-slate-50/50">
        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white">
          <Globe size={16} />
        </div>
        <div>
          <div className="h-2.5 w-24 bg-slate-200 rounded mb-1"></div>
          <div className="h-2 w-16 bg-slate-100 rounded"></div>
        </div>
      </div>

      {/* OG Image Placeholder */}
      <div className="h-48 bg-slate-100 flex flex-col items-center justify-center text-slate-400 border-b border-slate-100 relative overflow-hidden group">
        <div className="absolute inset-0 bg-slate-200/50 -skew-x-12 translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
        <Globe size={48} className="mb-2 opacity-20" />
        <span className="text-sm font-medium opacity-50">{hostname}</span>
      </div>

      {/* Content */}
      <div className="p-3 bg-slate-50 border-t border-slate-100">
        <div className="uppercase text-xs text-slate-500 mb-1 truncate">{hostname}</div>
        <h3 className="text-slate-900 font-bold text-base leading-tight mb-1 line-clamp-2">
          {title || "No Title Tag Found"}
        </h3>
        <p className="text-slate-600 text-sm line-clamp-2 leading-snug">
          {description || "No meta description found. Social platforms will try to scrape the first paragraph of text they find on the page."}
        </p>
      </div>
    </div>
  );
};

export default SocialSharePreview;