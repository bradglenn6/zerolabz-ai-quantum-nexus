/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { DashboardLayout } from './components/DashboardLayout';
import { ChatInterface } from './pages/ChatInterface';
import { Analytics } from './pages/Analytics';
import { Models } from './pages/Models';
import { AccessControl } from './pages/AccessControl';
import { AccessControlPanel } from './components/AccessControlPanel';
import { Settings } from './pages/Settings';
import { TaskWorkspace } from './pages/TaskWorkspace';
import { ViewState } from './types';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>('chat');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const renderView = () => {
    switch (currentView) {
      case 'chat':
        return <ChatInterface />;
      case 'workspace':
        return <TaskWorkspace />;
      case 'analytics':
        return <Analytics />;
      case 'models':
        return <Models />;
      case 'access':
        return (
          <div className="space-y-6">
            <AccessControlPanel onAuthChange={setIsAuthenticated} />
            <AccessControl />
          </div>
        );
      case 'settings':
        return <Settings />;
      default:
        return <ChatInterface />;
    }
  };

  return (
    <DashboardLayout currentView={currentView} onViewChange={setCurrentView}>
      {renderView()}
    </DashboardLayout>
  );
}