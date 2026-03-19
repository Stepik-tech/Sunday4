import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Settings,
  Users,
  Search,
  Trophy,
  Star,
  AlertTriangle,
  Award,
  Shield,
  UserPlus,
  UserMinus,
} from 'lucide-react';
import {
  getUsers,
  giveBalls,
  giveVigs,
  removeVigs,
  giveWarns,
  removeWarns,
  changeUserLevel,
  changeUserPosition,
  useRealtimeSync,
} from '@/hooks/useStorage';
import type { User } from '@/types';
import { getRankName, getUsernameColor, LEVEL_BADGES } from '@/types';

interface ControlPanelProps {
  currentUser: User | null;
}

export default function ControlPanel({ currentUser }: ControlPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<number | 'all'>('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [actionType, setActionType] = useState<'balls' | 'vigs' | 'warns' | 'level' | 'position'>('balls');
  const [actionValue, setActionValue] = useState('');
  const [actionReason, setActionReason] = useState('');

  const loadUsers = () => {
    setUsers(getUsers());
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useRealtimeSync((type) => {
    if (type === 'users_updated') {
      loadUsers();
    }
  });

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.nickname.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase());
    const matchesLevel = levelFilter === 'all' || u.lvl === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const handleAction = () => {
    if (!selectedUser || !actionReason.trim()) return;

    switch (actionType) {
      case 'balls':
        giveBalls(selectedUser.id, parseInt(actionValue) || 0, actionReason, currentUser?.id || 0);
        break;
      case 'vigs':
        if (parseInt(actionValue) > 0) {
          giveVigs(selectedUser.id, actionReason, currentUser?.id || 0);
        } else {
          removeVigs(selectedUser.id, actionReason, currentUser?.id || 0);
        }
        break;
      case 'warns':
        if (parseInt(actionValue) > 0) {
          giveWarns(selectedUser.id, actionReason, currentUser?.id || 0);
        } else {
          removeWarns(selectedUser.id, actionReason, currentUser?.id || 0);
        }
        break;
      case 'level':
        changeUserLevel(selectedUser.id, parseInt(actionValue) || 0, currentUser?.id || 0);
        break;
      case 'position':
        changeUserPosition(selectedUser.id, actionValue || undefined, currentUser?.id || 0);
        break;
    }

    setShowActionDialog(false);
    setSelectedUser(null);
    setActionValue('');
    setActionReason('');
    loadUsers();
  };

  const openActionDialog = (user: User, type: typeof actionType) => {
    setSelectedUser(user);
    setActionType(type);
    setActionValue('');
    setActionReason('');
    setShowActionDialog(true);
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <Input
            placeholder="Поиск пользователей..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-slate-800/50 border-slate-700 text-white"
          />
        </div>
        <Select
          value={levelFilter.toString()}
          onValueChange={(v) => setLevelFilter(v === 'all' ? 'all' : parseInt(v))}
        >
          <SelectTrigger className="w-full md:w-48 bg-slate-800/50 border-slate-700 text-white">
            <SelectValue placeholder="Уровень доступа" />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-700">
            <SelectItem value="all">Все уровни</SelectItem>
            {Object.entries(LEVEL_BADGES).map(([level, name]) => (
              <SelectItem key={level} value={level}>
                {name} (ур. {level})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <Users className="w-6 h-6 mx-auto text-violet-400 mb-2" />
            <div className="text-2xl font-bold text-white">{users.length}</div>
            <div className="text-xs text-slate-500">Всего пользователей</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <Trophy className="w-6 h-6 mx-auto text-amber-400 mb-2" />
            <div className="text-2xl font-bold text-white">
              {users.filter((u) => u.lvl >= 1).length}
            </div>
            <div className="text-xs text-slate-500">Администраторов</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <AlertTriangle className="w-6 h-6 mx-auto text-red-400 mb-2" />
            <div className="text-2xl font-bold text-white">
              {users.filter((u) => u.vigs > 0).length}
            </div>
            <div className="text-xs text-slate-500">С выговорами</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <Award className="w-6 h-6 mx-auto text-orange-400 mb-2" />
            <div className="text-2xl font-bold text-white">
              {users.filter((u) => u.warns > 0).length}
            </div>
            <div className="text-xs text-slate-500">С предупреждениями</div>
          </CardContent>
        </Card>
      </div>

      {/* Users List */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <Settings className="w-5 h-5 text-violet-400" />
            <h3 className="text-lg font-semibold text-white">Управление пользователями</h3>
            <Badge variant="secondary" className="ml-auto">
              {filteredUsers.length}
            </Badge>
          </div>

          <ScrollArea className="h-[calc(100vh-450px)]">
            <div className="space-y-2">
              {filteredUsers.map((user) => (
                <motion.div
                  key={user.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-4 rounded-xl bg-slate-800 hover:bg-slate-700/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center flex-shrink-0">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.nickname}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-white font-medium text-lg">
                          {user.nickname[0]?.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold ${getUsernameColor(user.lvl)}`}>
                          {user.nickname}
                        </span>
                        <Badge variant="secondary" className="text-xs">
                          {getRankName(user.lvl)}
                        </Badge>
                        {user.is_banned && (
                          <Badge variant="destructive" className="text-xs">
                            Заблокирован
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-slate-500">@{user.username}</div>
                      <div className="flex items-center gap-4 mt-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-amber-400" />
                          {user.balls}
                        </span>
                        <span className="flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-red-400" />
                          {user.vigs}
                        </span>
                        <span className="flex items-center gap-1">
                          <Award className="w-3 h-3 text-orange-400" />
                          {user.warns}
                        </span>
                        {user.position && (
                          <span className="text-emerald-400">{user.position}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openActionDialog(user, 'balls')}
                      >
                        <Star className="w-3 h-3 mr-1" />
                        Баллы
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openActionDialog(user, 'vigs')}
                      >
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Выговор
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openActionDialog(user, 'warns')}
                      >
                        <Award className="w-3 h-3 mr-1" />
                        Предупр.
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openActionDialog(user, 'level')}
                      >
                        <Trophy className="w-3 h-3 mr-1" />
                        Уровень
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openActionDialog(user, 'position')}
                      >
                        <Shield className="w-3 h-3 mr-1" />
                        Должность
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Action Dialog */}
      <Dialog open={showActionDialog} onOpenChange={setShowActionDialog}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">
              {actionType === 'balls' && 'Выдача/снятие баллов'}
              {actionType === 'vigs' && 'Выдача/снятие выговоров'}
              {actionType === 'warns' && 'Выдача/снятие предупреждений'}
              {actionType === 'level' && 'Изменение уровня'}
              {actionType === 'position' && 'Изменение должности'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Пользователь</label>
              <div className="text-white font-medium">{selectedUser?.nickname}</div>
            </div>

            {actionType === 'balls' && (
              <div>
                <label className="text-sm text-slate-400">
                  Количество (отрицательное для снятия)
                </label>
                <Input
                  type="number"
                  value={actionValue}
                  onChange={(e) => setActionValue(e.target.value)}
                  placeholder="Например: 10 или -10"
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
            )}

            {actionType === 'vigs' && (
              <div>
                <label className="text-sm text-slate-400">Действие</label>
                <div className="flex gap-2 mt-1">
                  <Button
                    variant={actionValue === '1' ? 'default' : 'outline'}
                    onClick={() => setActionValue('1')}
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Выдать
                  </Button>
                  <Button
                    variant={actionValue === '-1' ? 'default' : 'outline'}
                    onClick={() => setActionValue('-1')}
                  >
                    <UserMinus className="w-4 h-4 mr-2" />
                    Снять
                  </Button>
                </div>
              </div>
            )}

            {actionType === 'warns' && (
              <div>
                <label className="text-sm text-slate-400">Действие</label>
                <div className="flex gap-2 mt-1">
                  <Button
                    variant={actionValue === '1' ? 'default' : 'outline'}
                    onClick={() => setActionValue('1')}
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Выдать
                  </Button>
                  <Button
                    variant={actionValue === '-1' ? 'default' : 'outline'}
                    onClick={() => setActionValue('-1')}
                  >
                    <UserMinus className="w-4 h-4 mr-2" />
                    Снять
                  </Button>
                </div>
              </div>
            )}

            {actionType === 'level' && (
              <div>
                <label className="text-sm text-slate-400">Новый уровень (0-10)</label>
                <Select value={actionValue} onValueChange={setActionValue}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue placeholder="Выберите уровень" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {Object.entries(LEVEL_BADGES).map(([level, name]) => (
                      <SelectItem key={level} value={level}>
                        {name} (ур. {level})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {actionType === 'position' && (
              <div>
                <label className="text-sm text-slate-400">Новая должность</label>
                <Input
                  value={actionValue}
                  onChange={(e) => setActionValue(e.target.value)}
                  placeholder="Например: Модератор чата"
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
            )}

            <div>
              <label className="text-sm text-slate-400">Причина</label>
              <Input
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Введите причину..."
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowActionDialog(false)}>
              Отмена
            </Button>
            <Button onClick={handleAction} disabled={!actionReason.trim()}>
              Применить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
