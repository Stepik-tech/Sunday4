import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Crown,
  Users,
  Trash2,
  AlertTriangle,
  Settings,
  Ghost,
  MessageSquare,
  Eye,
  EyeOff,
  Shield,
  Database,
  RefreshCw,
} from 'lucide-react';
import {
  getUsers,
  getTickets,
  getGroups,
  getLogs,
  getPurchases,
  deleteUser,
  saveUser,
  useRealtimeSync,
  getSoundEnabled,
  setSoundEnabled,
} from '@/hooks/useStorage';
import type { User } from '@/types';
import { OWNER_VK_IDS, getRankName, getUsernameColor } from '@/types';

interface OwnerPanelProps {
  currentUser: User | null;
}

export default function OwnerPanel({ currentUser }: OwnerPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    onlineUsers: 0,
    totalTickets: 0,
    totalGroups: 0,
    totalLogs: 0,
    totalPurchases: 0,
  });
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [ghostMode, setGhostMode] = useState(currentUser?.ghost_mode || false);
  const [pmClosed, setPmClosed] = useState(currentUser?.pm_closed || false);
  const [soundEnabled, setSoundEnabledState] = useState(getSoundEnabled());
  const [showClearDataDialog, setShowClearDataDialog] = useState(false);

  const isOwner = currentUser && OWNER_VK_IDS.includes(currentUser.vk_id);

  const loadData = () => {
    const allUsers = getUsers();
    setUsers(allUsers);
    setStats({
      totalUsers: allUsers.length,
      onlineUsers: allUsers.filter((u) => u.is_online).length,
      totalTickets: getTickets().length,
      totalGroups: getGroups().length,
      totalLogs: getLogs().length,
      totalPurchases: getPurchases().length,
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  useRealtimeSync(() => {
    loadData();
  });

  const handleDeleteUser = () => {
    if (!selectedUser) return;
    deleteUser(selectedUser.id);
    setShowDeleteDialog(false);
    setSelectedUser(null);
    loadData();
  };

  const handleToggleGhostMode = () => {
    if (!currentUser) return;
    const updated = { ...currentUser, ghost_mode: !ghostMode };
    saveUser(updated);
    setGhostMode(!ghostMode);
  };

  const handleTogglePmClosed = () => {
    if (!currentUser) return;
    const updated = { ...currentUser, pm_closed: !pmClosed };
    saveUser(updated);
    setPmClosed(!pmClosed);
  };

  const handleToggleSound = () => {
    const newValue = !soundEnabled;
    setSoundEnabledState(newValue);
    setSoundEnabled(newValue);
  };

  const handleClearAllData = () => {
    // Clear all localStorage keys related to the app
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('sunday_app_')) {
        localStorage.removeItem(key);
      }
    });
    // Re-initialize
    window.location.reload();
  };

  if (!isOwner) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Shield className="w-16 h-16 text-slate-600 mb-4" />
        <h2 className="text-xl font-bold text-slate-400">Доступ запрещен</h2>
        <p className="text-slate-500">Эта панель доступна только владельцу</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center">
          <Crown className="w-8 h-8 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Панель владельца</h2>
          <p className="text-slate-400">Полный контроль над системой</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <Users className="w-6 h-6 mx-auto text-violet-400 mb-2" />
            <div className="text-2xl font-bold text-white">{stats.totalUsers}</div>
            <div className="text-xs text-slate-500">Пользователей</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <div className="w-6 h-6 mx-auto rounded-full bg-emerald-500 mb-2" />
            <div className="text-2xl font-bold text-white">{stats.onlineUsers}</div>
            <div className="text-xs text-slate-500">Онлайн</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <AlertTriangle className="w-6 h-6 mx-auto text-amber-400 mb-2" />
            <div className="text-2xl font-bold text-white">{stats.totalTickets}</div>
            <div className="text-xs text-slate-500">Тикетов</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <MessageSquare className="w-6 h-6 mx-auto text-emerald-400 mb-2" />
            <div className="text-2xl font-bold text-white">{stats.totalGroups}</div>
            <div className="text-xs text-slate-500">Групп</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <Database className="w-6 h-6 mx-auto text-blue-400 mb-2" />
            <div className="text-2xl font-bold text-white">{stats.totalLogs}</div>
            <div className="text-xs text-slate-500">Логов</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4 text-center">
            <Crown className="w-6 h-6 mx-auto text-amber-400 mb-2" />
            <div className="text-2xl font-bold text-white">{stats.totalPurchases}</div>
            <div className="text-xs text-slate-500">Покупок</div>
          </CardContent>
        </Card>
      </div>

      {/* Owner Settings */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5 text-violet-400" />
            Настройки владельца
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-800">
              <div className="flex items-center gap-3">
                <Ghost className="w-5 h-5 text-slate-400" />
                <div>
                  <div className="text-white font-medium">Режим призрака</div>
                  <div className="text-sm text-slate-500">Скрыть статус онлайн и прочтения</div>
                </div>
              </div>
              <Switch checked={ghostMode} onCheckedChange={handleToggleGhostMode} />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-800">
              <div className="flex items-center gap-3">
                {pmClosed ? (
                  <EyeOff className="w-5 h-5 text-slate-400" />
                ) : (
                  <Eye className="w-5 h-5 text-slate-400" />
                )}
                <div>
                  <div className="text-white font-medium">
                    {pmClosed ? 'Личные сообщения закрыты' : 'Личные сообщения открыты'}
                  </div>
                  <div className="text-sm text-slate-500">
                    {pmClosed ? 'Никто не может писать вам' : 'Пользователи могут писать вам'}
                  </div>
                </div>
              </div>
              <Switch checked={pmClosed} onCheckedChange={handleTogglePmClosed} />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-800">
              <div className="flex items-center gap-3">
                <RefreshCw className="w-5 h-5 text-slate-400" />
                <div>
                  <div className="text-white font-medium">Звуки уведомлений</div>
                  <div className="text-sm text-slate-500">Включить звуковые уведомления</div>
                </div>
              </div>
              <Switch checked={soundEnabled} onCheckedChange={handleToggleSound} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Management */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-violet-400" />
            Управление пользователями
          </h3>
          <ScrollArea className="h-64">
            <div className="space-y-2">
              {users.map((user) => (
                <motion.div
                  key={user.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-800 hover:bg-slate-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.nickname}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-white font-medium">{user.nickname[0]?.toUpperCase()}</span>
                      )}
                    </div>
                    <div>
                      <div className={`font-medium ${getUsernameColor(user.lvl)}`}>{user.nickname}</div>
                      <div className="text-xs text-slate-500">
                        {getRankName(user.lvl)} • @{user.username}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {user.is_banned && (
                      <Badge variant="destructive">Заблокирован</Badge>
                    )}
                    {user.is_online && (
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    )}
                    {!OWNER_VK_IDS.includes(user.vk_id) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedUser(user);
                          setShowDeleteDialog(true);
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="bg-red-500/10 border-red-500/30">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-red-400 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Опасная зона
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-red-500/10">
              <div>
                <div className="text-white font-medium">Очистить все данные</div>
                <div className="text-sm text-slate-500">
                  Удалит всех пользователей, тикеты, группы и другие данные
                </div>
              </div>
              <Button variant="destructive" onClick={() => setShowClearDataDialog(true)}>
                <Trash2 className="w-4 h-4 mr-2" />
                Очистить
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delete User Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-red-400">Удаление пользователя</DialogTitle>
            <DialogDescription className="text-slate-400">
              Вы уверены, что хотите удалить пользователя {selectedUser?.nickname}? Это действие нельзя отменить.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Отмена
            </Button>
            <Button variant="destructive" onClick={handleDeleteUser}>
              <Trash2 className="w-4 h-4 mr-2" />
              Удалить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clear Data Dialog */}
      <Dialog open={showClearDataDialog} onOpenChange={setShowClearDataDialog}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-red-400">Очистка всех данных</DialogTitle>
            <DialogDescription className="text-slate-400">
              Вы уверены, что хотите удалить ВСЕ данные? Это действие нельзя отменить.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClearDataDialog(false)}>
              Отмена
            </Button>
            <Button variant="destructive" onClick={handleClearAllData}>
              <Trash2 className="w-4 h-4 mr-2" />
              Очистить все
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
