import { useState, type ElementType } from 'react';
import { ViewState } from '../types';
import { 
  MessageSquare, 
  ListTodo,
  BarChart3, 
  Cpu, 
  ShieldAlert, 
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { UnigasLogo } from './UnigasLogo';

interface SidebarProps {
  currentView: ViewState;
  onViewChange: (view: ViewState) => void;
}

export function Sidebar({ currentView, onViewChange }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems: { id: ViewState; label: string; icon: ElementType }[] = [
    { id: 'chat', label: 'Personal AI', icon: MessageSquare },
    { id: 'workspace', label: 'Tasks & Milestones', icon: ListTodo },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'models', label: 'Models', icon: Cpu },
    { id: 'access', label: 'Access Control', icon: ShieldAlert },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className={`${isCollapsed ? 'w-20' : 'w-64'} bg-white border-r border-slate-200 h-screen flex flex-col transition-all duration-300 shrink-0 relative overflow-hidden`}>
      <div className={`p-6 flex items-center border-b border-slate-100 ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
        <UnigasLogo className="w-8 h-8 shrink-0" />
        {!isCollapsed && (
          <div className="overflow-hidden whitespace-nowrap">
            <h1 className="font-bold text-slate-800 tracking-tight leading-tight">ZeroLabz AI</h1>
            <p className="text-[10px] uppercase font-semibold text-blue-600 tracking-wider">Quantum Nexus</p>
          </div>
        )}
      </div>
      
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2.5 rounded-md text-sm font-medium transition-colors ${
                isActive 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
              {!isCollapsed && <span className="whitespace-nowrap">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100 space-y-1">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? "Expand Menu" : undefined}
          className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2.5 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors`}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-5 h-5 text-slate-400 shrink-0" />
          ) : (
            <PanelLeftClose className="w-5 h-5 text-slate-400 shrink-0" />
          )}
          {!isCollapsed && <span className="whitespace-nowrap">Collapse Menu</span>}
        </button>
        <button 
          title={isCollapsed ? "Sign Out" : undefined}
          className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2.5 rounded-md text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors`}
        >
          <LogOut className="w-5 h-5 text-rose-500 shrink-0" />
          {!isCollapsed && <span className="whitespace-nowrap">Sign Out</span>}
        </button>
      </div>
    </div>
  );
}
