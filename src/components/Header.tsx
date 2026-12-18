import { Bell, Search, UserCircle2 } from 'lucide-react';
import { ViewState } from '../types';

interface HeaderProps {
  currentView: ViewState;
}

export function Header({ currentView }: HeaderProps) {
  const titles: Record<ViewState, string> = {
    chat: 'ZeroLabz Personal AI',
    workspace: 'Tasks, Benchmarks & Milestones',
    analytics: 'Usage Analytics & Performance',
    models: 'Model Deployment',
    access: 'Gateway Access & Security Boundaries',
    settings: 'System Configuration',
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
      <h2 className="text-xl font-semibold text-slate-800">{titles[currentView]}</h2>
      
      <div className="flex items-center gap-6">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            placeholder="Search resources..." 
            className="pl-9 pr-4 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all w-64"
          />
        </div>
        
        <button className="relative text-slate-500 hover:text-slate-700 transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute 0 right-0 w-2 h-2 bg-blue-500 rounded-full border-2 border-white"></span>
        </button>
        
        <div className="flex items-center gap-3 border-l border-slate-200 pl-6">
          <div className="text-right">
            <p className="text-sm font-medium text-slate-700 leading-none">Admin User</p>
            <p className="text-xs text-slate-500 mt-1">Enterprise Tier</p>
          </div>
          <UserCircle2 className="w-8 h-8 text-slate-400" />
        </div>
      </div>
    </header>
  );
}
