import { useState, useEffect } from 'react';
import { 
  Settings, Play, RefreshCw, Activity, Database, 
  Clock, CheckCircle, XCircle, AlertTriangle, BarChart3,
  ChevronDown, ChevronUp, Terminal
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { apiService } from '@/services/api';
import type { AdminStatus, BatchLog } from '@/types';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminPanel({ isOpen, onClose }: AdminPanelProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [lastUpdate, setLastUpdate] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [expandedLogs, setExpandedLogs] = useState<number[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statusData, updateData] = await Promise.all([
        apiService.getBatchStatus(),
        apiService.getLastUpdate()
      ]);
      setStatus(statusData);
      setLastUpdate(updateData);
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const triggerBatch = async () => {
    setTriggering(true);
    try {
      await apiService.triggerBatch();
      // Wait a bit and refresh
      setTimeout(loadData, 2000);
    } catch (error) {
      console.error('Failed to trigger batch:', error);
    } finally {
      setTriggering(false);
    }
  };

  const toggleLogExpansion = (logId: number) => {
    setExpandedLogs(prev => 
      prev.includes(logId) 
        ? prev.filter(id => id !== logId)
        : [...prev, logId]
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'running': return <RefreshCw className="w-4 h-4 text-yellow-500 animate-spin" />;
      default: return <Clock className="w-4 h-4 text-slate-500" />;
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'failed': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'running': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default: return 'bg-slate-700 text-slate-300';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-sm overflow-auto">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center">
              <Settings className="w-6 h-6 text-slate-300" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
              <p className="text-sm text-slate-400">System monitoring and control</p>
            </div>
          </div>
          <Button onClick={onClose} variant="outline" className="border-slate-700 text-slate-300">
            Close
          </Button>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-slate-800 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {/* System Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Batch Status</p>
                      <div className="flex items-center gap-2">
                        {status?.isRunning ? (
                          <>
                            <RefreshCw className="w-5 h-5 text-yellow-500 animate-spin" />
                            <span className="text-lg font-semibold text-yellow-500">Running</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            <span className="text-lg font-semibold text-green-500">Idle</span>
                          </>
                        )}
                      </div>
                    </div>
                    <Activity className="w-10 h-10 text-slate-700" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Total Predictions</p>
                      <p className="text-2xl font-bold text-slate-300">
                        {lastUpdate?.totals?.predictions?.toLocaleString() || '0'}
                      </p>
                    </div>
                    <Database className="w-10 h-10 text-slate-700" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Total Matches</p>
                      <p className="text-2xl font-bold text-slate-300">
                        {lastUpdate?.totals?.matches?.toLocaleString() || '0'}
                      </p>
                    </div>
                    <BarChart3 className="w-10 h-10 text-slate-700" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Batch Control */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-green-500" />
                  Batch Processing Control
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-950 rounded-lg">
                  <div>
                    <p className="font-medium text-slate-300">Manual Batch Trigger</p>
                    <p className="text-sm text-slate-500">
                      Runs the daily batch process immediately
                    </p>
                  </div>
                  <Button
                    onClick={triggerBatch}
                    disabled={triggering || status?.isRunning}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    {triggering ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 mr-2" />
                    )}
                    {triggering ? 'Running...' : 'Run Batch'}
                  </Button>
                </div>

                {lastUpdate?.lastBatch && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-3 bg-slate-950 rounded text-center">
                      <div className="text-xs text-slate-500 mb-1">Last Run</div>
                      <div className="text-sm font-medium text-slate-300">
                        {new Date(lastUpdate.lastBatch.completedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="p-3 bg-slate-950 rounded text-center">
                      <div className="text-xs text-slate-500 mb-1">Type</div>
                      <div className="text-sm font-medium text-slate-300 capitalize">
                        {lastUpdate.lastBatch.type}
                      </div>
                    </div>
                    <div className="p-3 bg-slate-950 rounded text-center">
                      <div className="text-xs text-slate-500 mb-1">Matches</div>
                      <div className="text-sm font-medium text-slate-300">
                        {lastUpdate.lastBatch.matchesProcessed}
                      </div>
                    </div>
                    <div className="p-3 bg-slate-950 rounded text-center">
                      <div className="text-xs text-slate-500 mb-1">Execution Time</div>
                      <div className="text-sm font-medium text-slate-300">
                        {(lastUpdate.lastBatch.executionTimeMs / 1000).toFixed(1)}s
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Batch Logs */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-green-500" />
                  Recent Batch Logs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {status?.recentLogs?.map((log: BatchLog) => (
                    <div 
                      key={log.id} 
                      className="border border-slate-800 rounded-lg overflow-hidden"
                    >
                      <div 
                        className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-800/50 transition-colors"
                        onClick={() => toggleLogExpansion(log.id)}
                      >
                        <div className="flex items-center gap-3">
                          {getStatusIcon(log.status)}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-slate-300 capitalize">
                                {log.batch_type} Batch
                              </span>
                              <Badge variant="outline" className={getStatusBadgeClass(log.status)}>
                                {log.status}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-500">
                              Started: {new Date(log.started_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right text-sm">
                            <span className="text-slate-500">Matches: </span>
                            <span className="text-slate-300">{log.matches_processed}</span>
                          </div>
                          {expandedLogs.includes(log.id) ? (
                            <ChevronUp className="w-5 h-5 text-slate-500" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-slate-500" />
                          )}
                        </div>
                      </div>
                      
                      {expandedLogs.includes(log.id) && (
                        <div className="px-4 pb-4 border-t border-slate-800 bg-slate-950/50">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                            <div>
                              <div className="text-xs text-slate-500 mb-1">Predictions</div>
                              <div className="text-sm text-slate-300">{log.predictions_calculated}</div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 mb-1">Execution Time</div>
                              <div className="text-sm text-slate-300">
                                {(log.execution_time_ms / 1000).toFixed(2)}s
                              </div>
                            </div>
                            {log.completed_at && (
                              <div>
                                <div className="text-xs text-slate-500 mb-1">Completed</div>
                                <div className="text-sm text-slate-300">
                                  {new Date(log.completed_at).toLocaleString()}
                                </div>
                              </div>
                            )}
                            {log.errors && (
                              <div className="col-span-full">
                                <div className="text-xs text-red-500 mb-1">Errors</div>
                                <div className="text-sm text-red-400">{log.errors}</div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Info */}
            <div className="flex items-start gap-3 p-4 bg-slate-900/50 border border-slate-800 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-slate-400">
                <p className="font-medium text-slate-300 mb-1">Scheduled Batch</p>
                <p>The daily batch process runs automatically at 00:00 server time.</p>
                <p className="mt-1">Manual triggers should only be used for testing or recovery purposes.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
