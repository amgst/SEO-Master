import React from 'react';

interface GoogleSnippetPreviewProps {
  title: string;
  description: string;
  url: string;
}

const GoogleSnippetPreview: React.FC<GoogleSnippetPreviewProps> = ({ title, description, url }) => {
  // Format URL for display (e.g., https://example.com > blog > article)
  const displayUrl = url.replace(/^https?:\/\//, '').split('/').filter(Boolean).join(' › ');

  return (
    <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm max-w-2xl font-sans">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-7 h-7 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 text-xs overflow-hidden">
          <img 
            src={`https://www.google.com/s2/favicons?domain=${url}&sz=64`} 
            alt="Favicon" 
            className="w-4 h-4"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        </div>
        <div className="flex flex-col">
           <span className="text-sm text-slate-800 leading-tight truncate">{new URL(url).hostname}</span>
           <span className="text-xs text-slate-500 leading-tight truncate">{url}</span>
        </div>
        <div className="ml-auto text-slate-400">
           <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" /></svg>
        </div>
      </div>
      <h3 className="text-xl text-[#1a0dab] hover:underline cursor-pointer truncate font-medium">
        {title || "No Title Tag Found"}
      </h3>
      <p className="text-sm text-[#4d5156] mt-1 line-clamp-2">
        {description || "No meta description found. Google will generate one from the page content."}
      </p>
    </div>
  );
};

export default GoogleSnippetPreview;