import React, { useState, useEffect } from 'react';
import { ArrowRight, Link, Code, Globe, RefreshCw, Terminal, Share2, Copy, Check } from 'lucide-react';

interface DataEndpointPageProps {
  onBack: () => void;
}

const DataEndpointPage: React.FC<DataEndpointPageProps> = ({ onBack }) => {
  const [inputValue, setInputValue] = useState('');
  const [currentUrlData, setCurrentUrlData] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // Read URL params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const strParam = params.get('str');
    if (strParam) {
      setInputValue(strParam);
      setCurrentUrlData(strParam);
    }
  }, []);

  const updateUrl = (val: string) => {
    setInputValue(val);
    
    // Update Browser URL without reloading
    const newUrl = val ? `/data?str=${encodeURIComponent(val)}` : '/data';
    window.history.pushState({ path: newUrl }, '', newUrl);
    
    setCurrentUrlData(val);
  };

  const handleCopyUrl = () => {
    const fullUrl = window.location.href;
    navigator.clipboard.writeText(fullUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 min-h-screen pb-6 animate-fade-in relative">
      
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white shadow-sm sticky top-0 z-10">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
           <ArrowRight className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-xl font-black text-gray-800 flex items-center gap-2">
           <span>بيانات الرابط</span>
           <Globe className="w-5 h-5 text-blue-500" />
        </h1>
        <div className="w-9"></div>
      </div>

      <div className="p-4 space-y-6">
        
        {/* URL Display Box */}
        <div className="bg-gray-900 rounded-2xl p-5 text-left shadow-lg relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-100 transition-opacity">
              <Code className="w-16 h-16 text-white" />
           </div>
           
           <h3 className="text-gray-400 text-xs font-bold uppercase mb-2 flex items-center gap-2">
              <Terminal className="w-3 h-3" />
              Current Endpoint
           </h3>
           <div className="font-mono text-green-400 text-sm break-all bg-black/30 p-3 rounded-xl border border-white/10">
              {window.location.origin}/data
              {currentUrlData && <span className="text-yellow-400">?str={currentUrlData}</span>}
           </div>
        </div>

        {/* Input Section */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
           <label className="block text-right text-sm font-bold text-gray-700 mb-2">أدخل النص لتحديث الرابط</label>
           <div className="relative">
              <input 
                type="text" 
                value={inputValue}
                onChange={(e) => updateUrl(e.target.value)}
                placeholder="اكتب هنا (مثل: HelloWorld)" 
                className="w-full p-4 pl-10 border border-gray-200 rounded-xl text-right bg-gray-50 focus:bg-white focus:border-blue-500 outline-none transition-all font-mono text-sm" 
              />
              <RefreshCw className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin-slow" />
           </div>
           <p className="text-[10px] text-gray-400 mt-2 text-right">
              سيتم تحديث الرابط في الأعلى تلقائياً عند الكتابة. يمكنك نسخ الرابط ومشاركته لفتح هذه الصفحة بنفس البيانات.
           </p>
        </div>

        {/* Data Visualization */}
        {currentUrlData ? (
           <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 text-center animate-scale-in">
              <h3 className="text-blue-800 font-black text-lg mb-1">البيانات المستلمة</h3>
              <p className="text-blue-600/70 text-xs font-bold mb-4">Value from URL Parameter</p>
              <div className="text-3xl font-black text-gray-800 break-words">{currentUrlData}</div>
           </div>
        ) : (
           <div className="text-center py-8 text-gray-400 border-2 border-dashed border-gray-200 rounded-2xl">
              <Link className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-xs font-bold">لا توجد بيانات في الرابط حالياً</p>
           </div>
        )}

        {/* Actions */}
        <button 
          onClick={handleCopyUrl}
          className={`w-full py-4 rounded-xl font-black text-sm shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 ${isCopied ? 'bg-green-500 text-white' : 'bg-gray-800 text-white hover:bg-gray-900'}`}
        >
           {isCopied ? (
              <>
                 <span>تم نسخ الرابط</span>
                 <Check className="w-5 h-5" />
              </>
           ) : (
              <>
                 <span>نسخ الرابط الكامل</span>
                 <Copy className="w-5 h-5" />
              </>
           )}
        </button>

      </div>
    </div>
  );
};

export default DataEndpointPage;