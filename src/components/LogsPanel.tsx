import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ScrollText,
  Search,
  User as UserIcon,
  Star,
  AlertTriangle,
  Award,
  Ban,
  CheckCircle,
  Trophy,
  ShoppingBag,
  MessageSquare,
  Ticket,
  Settings,
  Info,
} from 'lucide-react';
import { getLogs, getUserById, useRealtimeSync } from '@/hooks/useStorage';
import type { LogEntry, User } from '@/types';
import { getUsernameColor } from '@/types';

interface LogsPanelProps {
  currentUser: User | null;
}

export default function LogsPanel({ currentUser: _currentUser }: LogsPanelProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<LogEntry['type'] | 'all'>('all');
  const [userFilter, setUserFilter] = useState('');

  const loadLogs = () => {
    let filteredLogs = getLogs();

    if (typeFilter !== 'all') {
      filteredLogs = filteredLogs.filter((l) => l.type === typeFilter);
    }

    if (userFilter.trim()) {
      filteredLogs = filteredLogs.filter((l) => {
        const user = getUserById(l.user_id);
        const targetUser = l.target_id ? getUserById(l.target_id) : null;
        return (
          user?.nickname.toLowerCase().includes(userFilter.toLowerCase()) ||
          user?.username.toLowerCase().includes(userFilter.toLowerCase()) ||
          targetUser?.nickname.toLowerCase().includes(userFilter.toLowerCase()) ||
          targetUser?.username.toLowerCase().includes(userFilter.toLowerCase())
        );
      });
    }

    if (search.trim()) {
      filteredLogs = filteredLogs.filter(
        (l) =>
          l.action.toLowerCase().includes(search.toLowerCase()) ||
          l.details?.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Sort by date descending
    filteredLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    setLogs(filteredLogs);
  };

  useEffect(() => {
    loadLogs();
  }, [typeFilter, userFilter, search]);

  useRealtimeSync((type) => {
    if (type === 'logs_updated') {
      loadLogs();
    }
  });

  const getLogIcon = (logType: LogEntry['type']) => {
    switch (logType) {
      case 'balls':
        return <Star className="w-4 h-4 text-amber-400" />;
      case 'vigs':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      case 'warns':
        return <Award className="w-4 h-4 text-orange-400" />;
      case 'ban':
        return <Ban className="w-4 h-4 text-red-500" />;
      case 'unban':
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case 'role_change':
        return <Trophy className="w-4 h-4 text-violet-400" />;
      case 'position_change':
        return <Settings className="w-4 h-4 text-blue-400" />;
      case 'purchase':
        return <ShoppingBag className="w-4 h-4 text-cyan-400" />;
      case 'ticket':
        return <Ticket className="w-4 h-4 text-pink-400" />;
      case 'group':
        return <MessageSquare className="w-4 h-4 text-emerald-400" />;
      case 'message':
        return <MessageSquare className="w-4 h-4 text-blue-400" />;
      default:
        return <Info className="w-4 h-4 text-slate-400" />;
    }
  };

  const getLogTypeLabel = (logType: LogEntry['type']): string => {
    const labels: Record<LogEntry['type'], string> = {
      balls: 'Баллы',
      vigs: 'Выговоры',
      warns: 'Предупреждения',
      login: 'Вход',
      register: 'Регистрация',
      ban: 'Бан',
      unban: 'Разбан',
      role_change: 'Изменение роли',
      position_change: 'Изменение должности',
      purchase: 'Покупка',
      ticket: 'Тикет',
      group: 'Группа',
      message: 'Сообщение',
      other: 'Другое',
    };
    return labels[logType] || 'Другое';
  };

  const getLogTypeColor = (logType: LogEntry['type']): string => {
    const colors: Record<LogEntry['type'], string> = {
      balls: 'bg-amber-500/20 text-amber-400',
      vigs: 'bg-red-500/20 text-red-400',
      warns: 'bg-orange-500/20 text-orange-400',
      login: 'bg-emerald-500/20 text-emerald-400',
      register: 'bg-blue-500/20 text-blue-400',
      ban: 'bg-red-600/20 text-red-500',
      unban: 'bg-emerald-600/20 text-emerald-500',
      role_change: 'bg-violet-500/20 text-violet-400',
      position_change: 'bg-blue-500/20 text-blue-400',
      purchase: 'bg-cyan-500/20 text-cyan-400',
      ticket: 'bg-pink-500/20 text-pink-400',
      group: 'bg-emerald-500/20 text-emerald-400',
      message: 'bg-blue-500/20 text-blue-400',
      other: 'bg-slate-500/20 text-slate-400',
    };
    return colors[logType] || 'bg-slate-500/20 text-slate-400';
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <Input
            placeholder="Поиск по действию..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-slate-800/50 border-slate-700 text-white"
          />
        </div>
        <div className="relative flex-1">
          <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <Input
            placeholder="Поиск по пользователю..."
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="pl-10 bg-slate-800/50 border-slate-700 text-white"
          />
        </div>
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as LogEntry['type'] | 'all')}>
          <SelectTrigger className="w-full md:w-48 bg-slate-800/50 border-slate-700 text-white">
            <SelectValue placeholder="Тип действия" />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-700">
            <SelectItem value="all">Все типы</SelectItem>
            <SelectItem value="balls">Баллы</SelectItem>
            <SelectItem value="vigs">Выговоры</SelectItem>
            <SelectItem value="warns">Предупреждения</SelectItem>
            <SelectItem value="ban">Бан</SelectItem>
            <SelectItem value="unban">Разбан</SelectItem>
            <SelectItem value="role_change">Изменение роли</SelectItem>
            <SelectItem value="position_change">Изменение должности</SelectItem>
            <SelectItem value="purchase">Покупка</SelectItem>
            <SelectItem value="ticket">Тикет</SelectItem>
            <SelectItem value="group">Группа</SelectItem>
            <SelectItem value="message">Сообщение</SelectItem>
            <SelectItem value="other">Другое</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Logs List */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <ScrollText className="w-5 h-5 text-violet-400" />
            <h3 className="text-lg font-semibold text-white">Журнал действий</h3>
            <Badge variant="secondary" className="ml-auto">
              {logs.length} записей
            </Badge>
          </div>

          <ScrollArea className="h-[calc(100vh-300px)]">
            <div className="space-y-2">
              {logs.length === 0 ? (
                <div className="text-center py-8">
                  <ScrollText className="w-12 h-12 mx-auto text-slate-600 mb-4" />
                  <p className="text-slate-500">Нет записей</p>
                </div>
              ) : (
                logs.map((log, index) => {
                  const user = getUserById(log.user_id);
                  const targetUser = log.target_id ? getUserById(log.target_id) : null;

                  return (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.02 }}
                      className="p-4 rounded-xl bg-slate-800 hover:bg-slate-700/50 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${getLogTypeColor(log.type)}`}>
                          {getLogIcon(log.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="secondary" className={getLogTypeColor(log.type)}>
                              {getLogTypeLabel(log.type)}
                            </Badge>
                            <span className="text-slate-500 text-sm">
                              {new Date(log.created_at).toLocaleString('ru-RU')}
                            </span>
                          </div>

                          <div className="mt-2">
                            <span className={`font-medium ${getUsernameColor(user?.lvl || 0)}`}>
                              {user?.nickname || 'Неизвестно'}
                            </span>
                            <span className="text-slate-400 mx-2">
                              {log.action === 'add' && 'получил(a)'}
                              {log.action === 'remove' && 'потерял(a)'}
                              {log.action === 'ban' && 'заблокировал(a)'}
                              {log.action === 'unban' && 'разблокировал(a)'}
                              {log.action === 'level_change' && 'изменил(а) уровень'}
                              {log.action === 'position_change' && 'изменил(а) должность'}
                              {log.action === 'rating_reward' && 'получил(а) награду'}
                              {!['add', 'remove', 'ban', 'unban', 'level_change', 'position_change', 'rating_reward'].includes(log.action) && log.action}
                            </span>
                            {targetUser && (
                              <span className={`font-medium ${getUsernameColor(targetUser?.lvl || 0)}`}>
                                {targetUser?.nickname}
                              </span>
                            )}
                          </div>

                          {log.details && (
                            <p className="text-slate-400 text-sm mt-1">{log.details}</p>
                          )}

                          {(log.old_value !== undefined || log.new_value !== undefined) && (
                            <div className="flex items-center gap-2 mt-2 text-sm">
                              {log.old_value !== undefined && (
                                <span className="text-slate-500 line-through">{log.old_value}</span>
                              )}
                              {log.old_value !== undefined && log.new_value !== undefined && (
                                <span className="text-slate-600">→</span>
                              )}
                              {log.new_value !== undefined && (
                                <span className="text-emerald-400">{log.new_value}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
