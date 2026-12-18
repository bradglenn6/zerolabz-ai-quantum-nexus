import React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ViewState } from '../types';

interface DashboardLayoutProps {
  currentView: ViewState;
  onViewChange: (view: ViewState) => void;
  children: React.ReactNode;
}

export function DashboardLayout({ currentView, onViewChange, children }: DashboardLayoutProps) {
  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans">
      <Sidebar currentView={currentView} onViewChange={onViewChange} />
      
      <div className="flex-1 flex flex-col min-w-0">
        <Header currentView={currentView} />
        
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
