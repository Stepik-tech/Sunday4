import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  Camera,
  Shield,
  Trophy,
  AlertTriangle,
  Ban,
  Star,
  Award,
  Settings,
  Mail,
  Check,
  X,
  Upload,
} from 'lucide-react';
import {
  saveUser,
  giveBalls,
  giveVigs,
  removeVigs,
  giveWarns,
  removeWarns,
  banUser,
  unbanUser,
  changeUserLevel,
  changeUserPosition,
  getOrCreateConversation,
  broadcastSync,
} from '@/hooks/useStorage';
import type { User } from '@/types';
import {
  getRankName,
  getUsernameColor,
  ALL_PERMISSIONS,
  OWNER_VK_IDS,
} from '@/types';

interface UserProfileProps {
  user: User;
  currentUser: User | null;
  onBack: () => void;
}

export default function UserProfile({ user, currentUser, onBack }: UserProfileProps) {
  const [activeTab, setActiveTab] = useState('info');
  const [isEditing, setIsEditing] = useState(false);
  const [editedNickname, setEditedNickname] = useState(user.nickname);
  const [avatarUrl, setAvatarUrl] = useState(user.avatar || '');
  const [bannerUrl, setBannerUrl] = useState(user.banner || '');
  const [showBanDialog, setShowBanDialog] = useState(false);
  const [banReason, setBanReason] = useState('');
  const [banDays, setBanDays] = useState(7);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [actionType, setActionType] = useState<'balls' | 'vigs' | 'warns'>('balls');
  const [actionAmount, setActionAmount] = useState(0);
  const [actionReason, setActionReason] = useState('');
  const [showLevelDialog, setShowLevelDialog] = useState(false);
  const [newLevel, setNewLevel] = useState(user.lvl);
  const [newPosition, setNewPosition] = useState(user.position || '');
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const isOwner = OWNER_VK_IDS.includes(currentUser?.vk_id || 0);
  const canManage = (currentUser?.lvl || 0) >= 3 || isOwner;
  const isCurrentUser = currentUser?.id === user.id;

  const handleSaveProfile = () => {
    const updatedUser = { ...user };
    if (isCurrentUser || isOwner) {
      updatedUser.nickname = editedNickname;
      updatedUser.avatar = avatarUrl || undefined;
      updatedUser.banner = bannerUrl || undefined;
    }
    saveUser(updatedUser);
    
    // Broadcast update to refresh all components
    broadcastSync('users_updated');
    
    setIsEditing(false);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleWriteMessage = () => {
    if (currentUser && user.id !== currentUser.id) {
      const conversation = getOrCreateConversation(currentUser.id, user.id);
      // Navigate to messages with this conversation
      window.dispatchEvent(new CustomEvent('navigateToTab', { detail: { tab: 'messages', conversationId: conversation.id } }));
      setShowMessageDialog(true);
    }
  };

  const handleAction = () => {
    if (!actionReason.trim()) return;

    switch (actionType) {
      case 'balls':
        giveBalls(user.id, actionAmount, actionReason, currentUser?.id || 0);
        break;
      case 'vigs':
        if (actionAmount > 0) {
          giveVigs(user.id, actionReason, currentUser?.id || 0);
        } else {
          removeVigs(user.id, actionReason, currentUser?.id || 0);
        }
        break;
      case 'warns':
        if (actionAmount > 0) {
          giveWarns(user.id, actionReason, currentUser?.id || 0);
        } else {
          removeWarns(user.id, actionReason, currentUser?.id || 0);
        }
        break;
    }
    setShowActionDialog(false);
    setActionReason('');
    setActionAmount(0);
  };

  const handleBan = () => {
    if (!banReason.trim()) return;
    banUser(user.id, banReason, banDays, currentUser?.id || 0);
    setShowBanDialog(false);
    setBanReason('');
    setBanDays(7);
  };

  const handleUnban = () => {
    unbanUser(user.id, currentUser?.id || 0);
  };

  const handleLevelChange = () => {
    changeUserLevel(user.id, newLevel, currentUser?.id || 0);
    if (newPosition !== user.position) {
      changeUserPosition(user.id, newPosition || undefined, currentUser?.id || 0);
    }
    setShowLevelDialog(false);
  };

  const getUserPermissions = () => {
    return ALL_PERMISSIONS.filter((p) => user.permissions?.some((up: any) => up.id === p.id || up === p.id));
  };

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button variant="ghost" onClick={onBack} className="text-slate-600 hover:text-slate-900 hover:bg-slate-100">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Назад
      </Button>

      {/* Banner */}
      <div className="relative h-48 rounded-2xl overflow-hidden bg-gradient-to-br from-violet-100 to-fuchsia-100">
        {bannerUrl || user.banner ? (
          <img src={bannerUrl || user.banner} alt="Banner" className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-violet-200/50 to-fuchsia-200/50" />
        )}
        {isEditing && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <div className="flex gap-2">
              <input
                type="file"
                ref={bannerInputRef}
                onChange={handleBannerChange}
                accept="image/*"
                className="hidden"
              />
              <Button
                variant="secondary"
                onClick={() => bannerInputRef.current?.click()}
                className="bg-white/90 hover:bg-white"
              >
                <Upload className="w-4 h-4 mr-2" />
                Загрузить баннер
              </Button>
              {(bannerUrl || user.banner) && (
                <Button
                  variant="destructive"
                  onClick={() => setBannerUrl('')}
                >
                  <X className="w-4 h-4 mr-2" />
                  Удалить
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Profile Header */}
      <div className="relative px-6 -mt-16">
        <div className="flex flex-col md:flex-row items-start md:items-end gap-4">
          {/* Avatar */}
          <div className="relative">
            <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 p-1">
              <div className="w-full h-full rounded-xl bg-white flex items-center justify-center overflow-hidden">
                {avatarUrl || user.avatar ? (
                  <img
                    src={avatarUrl || user.avatar}
                    alt={user.nickname}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl font-bold text-slate-400">{user.nickname[0]?.toUpperCase()}</span>
                )}
              </div>
            </div>
            {isEditing && (
              <>
                <input
                  type="file"
                  ref={avatarInputRef}
                  onChange={handleAvatarChange}
                  accept="image/*"
                  className="hidden"
                />
                <Button
                  size="icon"
                  variant="secondary"
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute -bottom-2 -right-2 rounded-full bg-white shadow-lg"
                >
                  <Camera className="w-4 h-4" />
                </Button>
              </>
            )}
            {user.is_online && (
              <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-emerald-500 border-4 border-white" />
            )}
          </div>

          {/* User Info */}
          <div className="flex-1 pb-2">
            {isEditing ? (
              <Input
                value={editedNickname}
                onChange={(e) => setEditedNickname(e.target.value)}
                className="w-64 bg-white border-slate-200 text-slate-900 text-xl font-bold"
              />
            ) : (
              <h1 className={`text-2xl font-bold ${getUsernameColor(user.lvl)}`}>{user.nickname}</h1>
            )}
            <p className="text-slate-500">@{user.username}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-violet-100 text-violet-700 text-sm font-medium">
                {getRankName(user.lvl)}
              </span>
              {user.position && (
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium">
                  {user.position}
                </span>
              )}
              {user.is_banned && (
                <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 text-sm font-medium flex items-center gap-1">
                  <Ban className="w-3 h-3" />
                  Заблокирован
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pb-2 flex-wrap">
            {isCurrentUser && !isEditing && (
              <Button 
                variant="outline" 
                onClick={() => setIsEditing(true)}
                className="border-slate-200 hover:bg-slate-50"
              >
                <Settings className="w-4 h-4 mr-2" />
                Редактировать
              </Button>
            )}
            {isEditing && (
              <>
                <Button 
                  variant="outline" 
                  onClick={() => setIsEditing(false)}
                  className="border-slate-200 hover:bg-slate-50"
                >
                  <X className="w-4 h-4 mr-2" />
                  Отмена
                </Button>
                <Button 
                  onClick={handleSaveProfile}
                  className="bg-violet-500 hover:bg-violet-600"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Сохранить
                </Button>
              </>
            )}
            {!isCurrentUser && (
              <Button 
                onClick={handleWriteMessage}
                className="bg-violet-500 hover:bg-violet-600"
              >
                <Mail className="w-4 h-4 mr-2" />
                Написать
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border border-slate-200">
          <TabsTrigger value="info" className="data-[state=active]:bg-violet-100 data-[state=active]:text-violet-700">Информация</TabsTrigger>
          <TabsTrigger value="stats" className="data-[state=active]:bg-violet-100 data-[state=active]:text-violet-700">Статистика</TabsTrigger>
          {(canManage || isOwner) && <TabsTrigger value="permissions" className="data-[state=active]:bg-violet-100 data-[state=active]:text-violet-700">Разрешения</TabsTrigger>}
          {(canManage || isOwner) && <TabsTrigger value="manage" className="data-[state=active]:bg-violet-100 data-[state=active]:text-violet-700">Управление</TabsTrigger>}
        </TabsList>

        <TabsContent value="info" className="space-y-4">
          <Card className="bg-white border-slate-200">
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 rounded-xl bg-slate-50">
                  <Trophy className="w-6 h-6 mx-auto mb-2 text-amber-500" />
                  <div className="text-2xl font-bold text-slate-900">{user.lvl}</div>
                  <div className="text-xs text-slate-500">Уровень</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-slate-50">
                  <Star className="w-6 h-6 mx-auto mb-2 text-cyan-500" />
                  <div className="text-2xl font-bold text-slate-900">{user.balls}</div>
                  <div className="text-xs text-slate-500">Баллы</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-slate-50">
                  <AlertTriangle className="w-6 h-6 mx-auto mb-2 text-red-500" />
                  <div className="text-2xl font-bold text-slate-900">{user.vigs}</div>
                  <div className="text-xs text-slate-500">Выговоры</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-slate-50">
                  <Award className="w-6 h-6 mx-auto mb-2 text-orange-500" />
                  <div className="text-2xl font-bold text-slate-900">{user.warns}</div>
                  <div className="text-xs text-slate-500">Предупреждения</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardContent className="p-6 space-y-4">
              <div>
                <Label className="text-slate-500">VK ID</Label>
                <div className="text-slate-900">{user.vk_id}</div>
              </div>
              <div>
                <Label className="text-slate-500">Дата регистрации</Label>
                <div className="text-slate-900">
                  {new Date(user.created_at).toLocaleDateString('ru-RU')}
                </div>
              </div>
              <div>
                <Label className="text-slate-500">Последний вход</Label>
                <div className="text-slate-900">
                  {new Date(user.last_seen).toLocaleString('ru-RU')}
                </div>
              </div>
              {user.is_banned && (
                <div>
                  <Label className="text-red-500">Блокировка</Label>
                  <div className="text-red-600">
                    До: {user.ban_until ? new Date(user.ban_until).toLocaleDateString('ru-RU') : 'Навсегда'}
                  </div>
                  <div className="text-red-600">Причина: {user.ban_reason}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats">
          <Card className="bg-white border-slate-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Статистика активности</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 rounded-lg bg-slate-50">
                  <span className="text-slate-600">Статус</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${user.is_online ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {user.is_online ? 'Онлайн' : 'Офлайн'}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-lg bg-slate-50">
                  <span className="text-slate-600">Роль</span>
                  <span className="text-slate-900 font-medium">{user.role}</span>
                </div>
                {user.position && (
                  <div className="flex justify-between items-center p-3 rounded-lg bg-slate-50">
                    <span className="text-slate-600">Должность</span>
                    <span className="text-slate-900 font-medium">{user.position}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {(canManage || isOwner) && (
          <TabsContent value="permissions">
            <Card className="bg-white border-slate-200">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Разрешения пользователя</h3>
                <div className="space-y-2">
                  {getUserPermissions().length === 0 ? (
                    <p className="text-slate-500">У пользователя нет специальных разрешений</p>
                  ) : (
                    getUserPermissions().map((permission) => (
                      <div
                        key={permission.id}
                        className="flex items-center gap-3 p-3 rounded-lg bg-slate-50"
                      >
                        <Shield className="w-5 h-5 text-violet-500" />
                        <div>
                          <div className="text-slate-900 font-medium">{permission.name}</div>
                          <div className="text-sm text-slate-500">{permission.description}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {(canManage || isOwner) && (
          <TabsContent value="manage" className="space-y-4">
            <Card className="bg-white border-slate-200">
              <CardContent className="p-6 space-y-4">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Управление пользователем</h3>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setActionType('balls');
                      setShowActionDialog(true);
                    }}
                    className="border-slate-200 hover:bg-violet-50 hover:border-violet-300"
                  >
                    <Star className="w-4 h-4 mr-2 text-amber-500" />
                    Баллы
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setActionType('vigs');
                      setShowActionDialog(true);
                    }}
                    className="border-slate-200 hover:bg-red-50 hover:border-red-300"
                  >
                    <AlertTriangle className="w-4 h-4 mr-2 text-red-500" />
                    Выговоры
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setActionType('warns');
                      setShowActionDialog(true);
                    }}
                    className="border-slate-200 hover:bg-orange-50 hover:border-orange-300"
                  >
                    <Award className="w-4 h-4 mr-2 text-orange-500" />
                    Предупреждения
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowLevelDialog(true)}
                    className="border-slate-200 hover:bg-violet-50 hover:border-violet-300"
                  >
                    <Trophy className="w-4 h-4 mr-2 text-violet-500" />
                    Уровень
                  </Button>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  {!user.is_banned ? (
                    <Button
                      variant="destructive"
                      className="w-full"
                      onClick={() => setShowBanDialog(true)}
                    >
                      <Ban className="w-4 h-4 mr-2" />
                      Заблокировать
                    </Button>
                  ) : (
                    <Button 
                      variant="outline" 
                      className="w-full border-emerald-300 text-emerald-700 hover:bg-emerald-50" 
                      onClick={handleUnban}
                    >
                      <Check className="w-4 h-4 mr-2" />
                      Разблокировать
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Action Dialog */}
      <Dialog open={showActionDialog} onOpenChange={setShowActionDialog}>
        <DialogContent className="bg-white border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-slate-900">
              {actionType === 'balls' && 'Выдача/снятие баллов'}
              {actionType === 'vigs' && 'Выдача/снятие выговоров'}
              {actionType === 'warns' && 'Выдача/снятие предупреждений'}
            </DialogTitle>
            <DialogDescription className="text-slate-500">
              Укажите причину и количество
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {actionType === 'balls' && (
              <div>
                <Label className="text-slate-600">Количество (отрицательное для снятия)</Label>
                <Input
                  type="number"
                  value={actionAmount}
                  onChange={(e) => setActionAmount(parseInt(e.target.value) || 0)}
                  className="bg-white border-slate-200 text-slate-900"
                />
              </div>
            )}
            <div>
              <Label className="text-slate-600">Причина</Label>
              <Input
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Введите причину..."
                className="bg-white border-slate-200 text-slate-900"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowActionDialog(false)} className="border-slate-200">
              Отмена
            </Button>
            <Button 
              onClick={handleAction} 
              disabled={!actionReason.trim()}
              className="bg-violet-500 hover:bg-violet-600"
            >
              Применить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ban Dialog */}
      <Dialog open={showBanDialog} onOpenChange={setShowBanDialog}>
        <DialogContent className="bg-white border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-red-600">Блокировка пользователя</DialogTitle>
            <DialogDescription className="text-slate-500">
              Укажите причину и срок блокировки
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-600">Причина</Label>
              <Input
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Введите причину блокировки..."
                className="bg-white border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <Label className="text-slate-600">Срок (дней)</Label>
              <Input
                type="number"
                value={banDays}
                onChange={(e) => setBanDays(parseInt(e.target.value) || 0)}
                min={1}
                className="bg-white border-slate-200 text-slate-900"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBanDialog(false)} className="border-slate-200">
              Отмена
            </Button>
            <Button variant="destructive" onClick={handleBan} disabled={!banReason.trim()}>
              Заблокировать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Level Dialog */}
      <Dialog open={showLevelDialog} onOpenChange={setShowLevelDialog}>
        <DialogContent className="bg-white border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-slate-900">Изменение уровня и должности</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-600">Уровень доступа (0-10)</Label>
              <Input
                type="number"
                value={newLevel}
                onChange={(e) => setNewLevel(Math.min(10, Math.max(0, parseInt(e.target.value) || 0)))}
                min={0}
                max={10}
                className="bg-white border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <Label className="text-slate-600">Должность (необязательно)</Label>
              <Input
                value={newPosition}
                onChange={(e) => setNewPosition(e.target.value)}
                placeholder="Например: Модератор чата"
                className="bg-white border-slate-200 text-slate-900"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLevelDialog(false)} className="border-slate-200">
              Отмена
            </Button>
            <Button 
              onClick={handleLevelChange}
              className="bg-violet-500 hover:bg-violet-600"
            >
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog open={showMessageDialog} onOpenChange={setShowMessageDialog}>
        <DialogContent className="bg-white border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-slate-900">Сообщение отправлено</DialogTitle>
            <DialogDescription className="text-slate-500">
              Перейдите во вкладку "Сообщения" чтобы продолжить диалог
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setShowMessageDialog(false)} className="bg-violet-500 hover:bg-violet-600">
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
