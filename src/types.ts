export type ViewState = 'chat' | 'workspace' | 'analytics' | 'models' | 'access' | 'settings';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'analyst';
  avatar?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  model: string;
}

export interface ModelMetrics {
  id: string;
  name: string;
  status: 'active' | 'deploying' | 'offline';
  latency: number;
  requests: number;
  cost: number;
}
