import React, { Component, ErrorInfo, ReactNode } from 'react';
import { 
  AlertOctagon, Copy, RefreshCw, XCircle, ChevronRight, 
  Terminal, Code2, Bug, LifeBuoy, ShieldAlert, Info
} from 'lucide-react';
import { LogService } from '../../services/LogService';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isExpanded: boolean;
  copied: boolean;
}

class AdvancedErrorOverlay extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    isExpanded: false,
    copied: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null, isExpanded: false, copied: false };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    LogService.error(error.message, 'ReactErrorBoundary', error);
    this.setState({ error, errorInfo });
    
    // إغلاق الواجهة عند الضغط على Esc
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') this.handleReset();
    };
    window.addEventListener('keydown', handleKeyDown);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  private copyError = () => {
    const { error, errorInfo } = this.state;
    const text = `
Error: ${error?.message}
Stack: ${error?.stack}
Component Stack: ${errorInfo?.componentStack}
    `;
    navigator.clipboard.writeText(text);
    this.setState({ copied: true });
    setTimeout(() => this.setState({ copied: false }), 2000);
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[9999] bg-gray-950/90 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 font-sans select-text" dir="rtl">
          <div 
            className="absolute inset-0 z-0" 
            onClick={() => this.setState({ hasError: false })}
          ></div>
          
          <div className="w-full max-w-4xl bg-[#0c0e14] border border-red-500/30 rounded-[2.5rem] shadow-[0_0_50px_-12px_rgba(239,68,68,0.3)] overflow-hidden flex flex-col relative z-10 animate-scale-in">
            
            {/* Header */}
            <div className="bg-red-500/10 p-6 border-b border-red-500/20 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-red-500 rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/20">
                  <AlertOctagon className="w-7 h-7 text-white animate-pulse" />
                </div>
                <div>
                  <h1 className="text-xl font-black text-white flex items-center gap-2">
                    حدث خطأ في النظام
                    <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full border border-red-500/30 font-mono uppercase tracking-widest">Runtime Error</span>
                  </h1>
                  <p className="text-xs text-red-400/60 font-bold mt-0.5">تم رصد مشكلة تقنية تعيق استمرار العرض</p>
                </div>
              </div>
              <button 
                onClick={() => this.setState({ hasError: false })}
                className="p-2 hover:bg-white/5 rounded-xl transition-colors"
              >
                <XCircle className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            {/* Error Message Section */}
            <div className="p-8 space-y-6 flex-1 overflow-y-auto no-scrollbar">
              
              <div className="bg-white/5 rounded-[2rem] p-6 border border-white/5 relative overflow-hidden group">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
                 <div className="flex items-start gap-4 relative z-10">
                    <div className="p-3 bg-red-500/10 rounded-2xl">
                        <Bug className="w-5 h-5 text-red-500" />
                    </div>
                    <div className="flex-1">
                        <span className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1 block">توصيف المشكلة</span>
                        <h2 className="text-lg font-black text-white leading-relaxed text-right">
                          {this.state.error && this.state.error.message}
                        </h2>
                    </div>
                 </div>
              </div>

              {/* Sub-Problems / Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="bg-white/5 rounded-3xl p-5 border border-white/5">
                    <div className="flex items-center gap-3 mb-3">
                        <Terminal className="w-4 h-4 text-primary" />
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">كود الخطأ / المرجع</span>
                    </div>
                    <code className="text-xs font-mono text-primary bg-primary/10 px-3 py-1.5 rounded-lg border border-primary/20 block text-center">
                        {this.state.error?.name || 'ERR_UNKNOWN_CONTEXT'}
                    </code>
                 </div>
                 <div className="bg-white/5 rounded-3xl p-5 border border-white/5">
                    <div className="flex items-center gap-3 mb-3 text-right justify-end">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">تفرع المشكلة</span>
                        <Code2 className="w-4 h-4 text-green-400" />
                    </div>
                    <div className="flex items-center justify-center gap-2 text-xs font-bold text-gray-300">
                        <span>مكون:</span>
                        <span className="bg-white/10 px-2 py-0.5 rounded text-green-400 font-mono">React_Fiber_Engine</span>
                    </div>
                 </div>
              </div>

              {/* Stack Trace */}
              <div className="space-y-3">
                 <button 
                    onClick={() => this.setState({ isExpanded: !this.state.isExpanded })}
                    className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition-all border border-white/5 group"
                 >
                    <div className={`transition-transform duration-300 ${this.state.isExpanded ? 'rotate-90' : 'rotate-0'}`}>
                        <ChevronRight className="w-5 h-5 text-gray-500" />
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-black text-gray-300 group-hover:text-white transition-colors">عرض تفاصيل تتبع الخطأ (Stack Trace)</span>
                        <Info className="w-4 h-4 text-primary" />
                    </div>
                 </button>

                 {this.state.isExpanded && (
                    <div className="bg-black/50 rounded-2xl p-4 border border-white/5 animate-slide-down">
                        <pre className="text-[10px] font-mono text-gray-500 overflow-x-auto p-4 leading-relaxed text-left" dir="ltr">
                           {this.state.error?.stack}
                           {`\n\n--- Component Stack ---\n`}
                           {this.state.errorInfo?.componentStack}
                        </pre>
                    </div>
                 )}
              </div>

              {/* Helpful Tips */}
              <div className="bg-primary/5 rounded-3xl p-6 border border-primary/10 flex items-start gap-4">
                 <div className="p-2 bg-primary/10 rounded-xl">
                    <LifeBuoy className="w-5 h-5 text-primary" />
                 </div>
                 <div className="text-right">
                    <p className="text-xs font-bold text-gray-300 leading-relaxed">
                        نصيحة للمطور: يمكنك تعطيل هذه الواجهة عبر إعداد 
                        <code className="mx-1 bg-black/40 px-1.5 py-0.5 rounded text-primary font-mono">server.hmr.overlay</code> 
                        إلى 
                        <code className="mx-1 bg-black/40 px-1.5 py-0.5 rounded text-red-400 font-mono">false</code> 
                        داخل ملف 
                        <span className="text-white underline decoration-primary font-mono ml-1">vite.config.ts</span>.
                    </p>
                 </div>
              </div>

            </div>

            {/* Footer / Actions */}
            <div className="p-6 bg-white/5 border-t border-white/5 flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={this.handleReset}
                  className="flex-1 py-4 bg-white text-black rounded-[1.5rem] font-black text-xs shadow-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                    <RefreshCw className="w-4 h-4" />
                    تحديث وإعادة المحاولة
                </button>
                <button 
                  onClick={this.copyError}
                  className={`flex-1 py-4 rounded-[1.5rem] font-black text-xs transition-all flex items-center justify-center gap-3 border ${this.state.copied ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-white/5 text-white border-white/10 hover:bg-white/10'}`}
                >
                    {this.state.copied ? <ShieldAlert className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {this.state.copied ? 'تم نسخ التقرير' : 'نسخ كود الخطأ'}
                </button>
            </div>
            
            <div className="bg-black p-3 text-center">
                <p className="text-[9px] font-black text-gray-600 uppercase tracking-[0.3em]">
                    اضغط ESC للإغلاق • انقر خارج النافذة للمتابعة • قم بإصلاح الكود للمزامنة التلقائية
                </p>
            </div>

          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default AdvancedErrorOverlay;
