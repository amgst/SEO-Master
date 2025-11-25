import React, { useState } from 'react';
import { CheckCircle, AlertTriangle, XCircle, ChevronDown, ChevronUp, Edit3, Wand2, Save, X } from 'lucide-react';
import { AuditItem, AuditStatus, getStatusColor, getStatusIconColor } from '../types';
import { generateOptimizationSuggestion } from '../services/geminiService';

interface AuditCardProps {
  item: AuditItem;
  url: string;
  onUpdate: (id: string, newValue: string) => void;
}

const AuditCard: React.FC<AuditCardProps> = ({ item, url, onUpdate }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(item.value);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);

  const Icon = item.status === AuditStatus.PASS ? CheckCircle : 
               item.status === AuditStatus.WARNING ? AlertTriangle : XCircle;

  const handleSuggest = async () => {
    setIsLoadingSuggestions(true);
    const results = await generateOptimizationSuggestion(item.label, item.value, url);
    setSuggestions(results);
    setIsLoadingSuggestions(false);
  };

  const handleSave = () => {
    onUpdate(item.id, editValue);
    setIsEditing(false);
    setSuggestions([]);
  };

  return (
    <div className={`mb-4 bg-white border rounded-lg transition-all ${getStatusColor(item.status)}`}>
      {/* Header */}
      <div 
        className="flex items-center p-4 cursor-pointer hover:bg-slate-50/50 rounded-t-lg"
        onClick={() => !isEditing && setIsExpanded(!isExpanded)}
      >
        <div className="mr-3 mt-1 self-start">
           <Icon size={24} color={getStatusIconColor(item.status)} />
        </div>
        
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-slate-800">{item.label}</h4>
            <div className="flex items-center gap-2">
               <span className={`text-xs font-bold px-2 py-0.5 rounded border uppercase ${
                   item.status === AuditStatus.PASS ? 'bg-green-100 text-green-700 border-green-200' :
                   item.status === AuditStatus.WARNING ? 'bg-orange-100 text-orange-700 border-orange-200' :
                   'bg-red-100 text-red-700 border-red-200'
               }`}>
                 {item.status}
               </span>
               {!isEditing && (
                 <button className="text-slate-400 hover:text-slate-600 transition-colors">
                   {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                 </button>
               )}
            </div>
          </div>
          
          {!isEditing && (
            <p className="text-sm text-slate-600 mt-1 font-mono bg-slate-50 px-2 py-1 rounded border border-slate-100 inline-block max-w-full truncate">
              {item.value || "Missing"}
            </p>
          )}
        </div>
      </div>

      {/* Expanded Content */}
      {(isExpanded || isEditing) && (
        <div className="px-4 pb-4 pl-12">
          {!isEditing ? (
             <div className="space-y-3">
               <p className="text-slate-600 text-sm">{item.description}</p>
               
               <div className="bg-blue-50 p-3 rounded-md border border-blue-100">
                 <h5 className="text-xs font-bold text-blue-800 uppercase mb-1">Recommendation</h5>
                 <p className="text-blue-700 text-sm">{item.recommendation}</p>
               </div>

               <button 
                 onClick={() => {
                     setIsEditing(true);
                     setEditValue(item.value);
                 }}
                 className="flex items-center gap-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 px-3 py-1.5 rounded hover:bg-slate-50 hover:text-blue-600 transition-colors"
               >
                 <Edit3 size={16} />
                 Edit & Fix
               </button>
             </div>
          ) : (
            <div className="bg-white p-4 rounded border border-slate-200 shadow-inner">
               <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Editor</label>
               <textarea
                 className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-800 text-sm font-mono mb-3"
                 rows={3}
                 value={editValue}
                 onChange={(e) => setEditValue(e.target.value)}
               />
               
               {/* Suggestions */}
               {suggestions.length > 0 && (
                 <div className="mb-3 space-y-2">
                    <p className="text-xs text-slate-500 font-medium">AI Suggestions:</p>
                    {suggestions.map((sug, idx) => (
                      <div 
                        key={idx} 
                        onClick={() => setEditValue(sug)}
                        className="p-2 bg-purple-50 border border-purple-100 rounded text-sm text-purple-900 cursor-pointer hover:bg-purple-100 transition-colors"
                      >
                        {sug}
                      </div>
                    ))}
                 </div>
               )}

               <div className="flex items-center justify-between">
                 <button 
                   onClick={handleSuggest}
                   disabled={isLoadingSuggestions}
                   className="flex items-center gap-2 text-xs font-medium text-purple-600 hover:text-purple-800 transition-colors disabled:opacity-50"
                 >
                   <Wand2 size={16} />
                   {isLoadingSuggestions ? "Generating..." : "Get AI Suggestions"}
                 </button>

                 <div className="flex items-center gap-2">
                    <button 
                      onClick={() => { setIsEditing(false); setSuggestions([]); }}
                      className="flex items-center gap-1 text-sm text-slate-600 hover:text-slate-800 px-3 py-1.5"
                    >
                      <X size={16} /> Cancel
                    </button>
                    <button 
                      onClick={handleSave}
                      className="flex items-center gap-1 text-sm text-white bg-blue-600 hover:bg-blue-700 px-4 py-1.5 rounded shadow-sm"
                    >
                      <Save size={16} /> Update
                    </button>
                 </div>
               </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AuditCard;