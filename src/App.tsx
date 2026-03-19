import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  MessageCircle,
  Ticket,
  ScrollText,
  Trophy,
  Shield,
  LogOut,
  Menu,
  Sparkles,
  Search,
  ShoppingBag,
  Mail,
  Settings,
  Crown,
  ChevronDown,
  User as UserIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import AuthPanel from '@/components/AuthPanel';
import UserProfile from '@/components/UserProfile';
import NotificationBell from '@/components/NotificationBell';
import OwnerPanel from '@/components/OwnerPanel';
import TicketsPanel from '@/components/TicketsPanel';
import GroupsPanel from '@/components/GroupsPanel';
import RatingPanel from '@/components/RatingPanel';
import LogsPanel from '@/components/LogsPanel';
import ControlPanel from '@/components/ControlPanel';
import ShopPanel from '@/components/ShopPanel';
import MessagesPanel from '@/components/MessagesPanel';
import ThemeToggle from '@/components/ThemeToggle';
import type { User } from '@/types';
import { getRankName, canAccess, getUsernameColor } from '@/types';
import { useCurrentUser, getUsers, initDatabase, clearSession } from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useStorage';

import './App.css';

type TabType = 'dashboard' | 'users' | 'groups' | 'tickets' | 'logs' | 'control' | 'rating' | 'owner' | 'shop' | 'messages';

interface NavItem {
  id: TabType;
  label: string;
  icon: React.ElementType;
  minLevel: number;
}

// Dashboard View
function DashboardView({
  users,
  currentUser,
  onNavigate,
}: {
  users: User[];
  currentUser: User | null;
  onNavigate: (tab: TabType) => void;
}) {
  const onlineUsers = users.filter((u) => u.is_online);
  const recentUsers = users.slice(-5).reverse();
  const stats = [
    {
      label: 'Всего',
      value: users.length,
      icon: Users,
      color: 'from-violet-500 to-purple-500',
      onClick: () => onNavigate('users'),
    },
    {
      label: 'Онлайн',
      value: onlineUsers.length,
      icon: Users,
      color: 'from-emerald-500 to-green-500',
      onClick: () => {},
    },
    {
      label: 'Уровень',
      value: currentUser?.lvl || 0,
      icon: Trophy,
      color: 'from-amber-500 to-orange-500',
      onClick: () => onNavigate('rating'),
    },
    {
      label: 'Баллы',
      value: currentUser?.balls || 0,
      icon: Sparkles,
      color: 'from-cyan-500 to-blue-500',
      onClick: () => onNavigate('shop'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500/20 via-purple-500/20 to-fuchsia-500/20 border border-violet-200/30 p-6"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10" />
        <div className="relative">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Добро пожаловать, {currentUser?.nickname}!
          </h1>
          <p className="text-slate-600">
            Ваша роль: <span className={getUsernameColor(currentUser?.lvl || 0)}>{getRankName(currentUser?.lvl || 0)}</span>
          </p>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onClick={stat.onClick}
            className="cursor-pointer group"
          >
            <div className="relative overflow-hidden rounded-xl bg-white border border-slate-200 p-4 hover:border-violet-300 hover:shadow-lg transition-all">
              <div className={`inline-flex p-2 rounded-lg bg-gradient-to-br ${stat.color} mb-3`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <div className="text-2xl font-bold text-slate-900 group-hover:scale-105 transition-transform">
                {stat.value}
              </div>
              <div className="text-sm text-slate-500">{stat.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent Users */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="rounded-xl bg-white border border-slate-200 p-4"
      >
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Новые пользователи</h3>
        <div className="space-y-3">
          {recentUsers.length === 0 ? (
            <p className="text-slate-500 text-center py-4">Пока нет пользователей</p>
          ) : (
            recentUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                  <span className="text-white font-medium">{user.nickname[0]?.toUpperCase()}</span>
                </div>
                <div className="flex-1">
                  <div className={`font-medium ${getUsernameColor(user.lvl)}`}>{user.nickname}</div>
                  <div className="text-xs text-slate-500">{getRankName(user.lvl)}</div>
                </div>
                {user.is_online && (
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                )}
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}

// Users View
function UsersView({ users, onSelectUser }: { users: User[]; onSelectUser: (user: User) => void }) {
  const [search, setSearch] = useState('');

  const filteredUsers = users.filter(
    (u) =>
      u.nickname.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Поиск пользователей..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
          />
        </div>
      </div>

      <div className="grid gap-3">
        {filteredUsers.map((user) => (
          <motion.div
            key={user.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => onSelectUser(user)}
            className="flex items-center gap-4 p-4 rounded-xl bg-white border border-slate-200 hover:border-violet-300 cursor-pointer transition-all hover:shadow-md"
          >
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
              {user.avatar ? (
                <img src={user.avatar} alt={user.nickname} className="w-full h-full rounded-full object-cover" />
              ) : (
                <span className="text-white font-medium text-lg">{user.nickname[0]?.toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1">
              <div className={`font-semibold ${getUsernameColor(user.lvl)}`}>{user.nickname}</div>
              <div className="text-sm text-slate-500">@{user.username}</div>
            </div>
            <div className="text-right">
              <div className="text-sm text-slate-600">{getRankName(user.lvl)}</div>
              <div className="text-xs text-slate-400">{user.balls} баллов</div>
            </div>
            {user.is_online && (
              <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// Main App Component
function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [users, setUsers] = useState<User[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const currentUser = useCurrentUser();

  // Initialize and load data
  useEffect(() => {
    initDatabase();
    setUsers(getUsers());
    
    // Check for existing session
    const session = localStorage.getItem('sunday_app_current_session');
    if (session) {
      setIsAuthenticated(true);
    }
  }, []);

  // Realtime sync
  useRealtimeSync((type) => {
    if (type.includes('users')) {
      setUsers(getUsers());
    }
  });

  const handleLogin = () => {
    setIsAuthenticated(true);
    setUsers(getUsers());
  };

  const handleLogout = () => {
    clearSession();
    setIsAuthenticated(false);
    setActiveTab('dashboard');
  };

  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
  };

  const handleBackFromProfile = () => {
    setSelectedUser(null);
    setUsers(getUsers()); // Refresh users list
  };

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Главная', icon: LayoutDashboard, minLevel: 0 },
    { id: 'users', label: 'Пользователи', icon: Users, minLevel: 0 },
    { id: 'messages', label: 'Сообщения', icon: Mail, minLevel: 0 },
    { id: 'groups', label: 'Группы', icon: MessageCircle, minLevel: 0 },
    { id: 'tickets', label: 'Тикеты', icon: Ticket, minLevel: 0 },
    { id: 'shop', label: 'Магазин', icon: ShoppingBag, minLevel: 0 },
    { id: 'rating', label: 'Рейтинг', icon: Trophy, minLevel: 0 },
    { id: 'logs', label: 'Логи', icon: ScrollText, minLevel: 2 },
    { id: 'control', label: 'Управление', icon: Settings, minLevel: 3 },
    { id: 'owner', label: 'Владелец', icon: Crown, minLevel: 10 },
  ];

  const filteredNavItems = navItems.filter((item) =>
    canAccess(currentUser?.lvl || 0, item.minLevel)
  );

  const renderContent = () => {
    if (selectedUser) {
      return <UserProfile user={selectedUser} currentUser={currentUser} onBack={handleBackFromProfile} />;
    }

    switch (activeTab) {
      case 'dashboard':
        return <DashboardView users={users} currentUser={currentUser} onNavigate={setActiveTab} />;
      case 'users':
        return <UsersView users={users} onSelectUser={handleSelectUser} />;
      case 'groups':
        return <GroupsPanel currentUser={currentUser} />;
      case 'tickets':
        return <TicketsPanel currentUser={currentUser} />;
      case 'messages':
        return <MessagesPanel currentUser={currentUser} />;
      case 'shop':
        return <ShopPanel currentUser={currentUser} />;
      case 'rating':
        return <RatingPanel currentUser={currentUser} />;
      case 'logs':
        return <LogsPanel currentUser={currentUser} />;
      case 'control':
        return <ControlPanel currentUser={currentUser} />;
      case 'owner':
        return <OwnerPanel currentUser={currentUser} />;
      default:
        return <DashboardView users={users} currentUser={currentUser} onNavigate={setActiveTab} />;
    }
  };

  if (!isAuthenticated) {
    return <AuthPanel onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-slate-600">
                <Menu className="w-6 h-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-white border-slate-200 p-0">
              <div className="p-4 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Sunday App</div>
                    <div className="text-xs text-slate-500">2026 Edition</div>
                  </div>
                </div>
              </div>
              <ScrollArea className="h-[calc(100vh-80px)]">
                <div className="p-2 space-y-1">
                  {filteredNavItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                        activeTab === item.id
                          ? 'bg-violet-100 text-violet-600'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="flex-1 text-left">{item.label}</span>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </SheetContent>
          </Sheet>
          <span className="font-bold text-slate-900">Sunday App</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <NotificationBell userId={currentUser?.id || 0} />
        </div>
      </div>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 h-screen bg-white border-r border-slate-200 fixed left-0 top-0">
          <div className="p-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-bold text-slate-900">Sunday App</div>
                <div className="text-xs text-slate-500">2026 Edition</div>
              </div>
            </div>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {filteredNavItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                    activeTab === item.id
                      ? 'bg-violet-100 text-violet-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="flex-1 text-left">{item.label}</span>
                </button>
              ))}
            </div>
          </ScrollArea>

          {/* User Profile Menu */}
          <div className="p-4 border-t border-slate-200">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-slate-100 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center overflow-hidden">
                    {currentUser?.avatar ? (
                      <img
                        src={currentUser.avatar}
                        alt={currentUser.nickname}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-white font-medium">
                        {currentUser?.nickname[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className={`font-medium truncate ${getUsernameColor(currentUser?.lvl || 0)}`}>
                      {currentUser?.nickname}
                    </div>
                    <div className="text-xs text-slate-500">{getRankName(currentUser?.lvl || 0)}</div>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-white border-slate-200">
                <DropdownMenuItem onClick={() => currentUser && handleSelectUser(currentUser)} className="cursor-pointer">
                  <UserIcon className="w-4 h-4 mr-2" />
                  Мой профиль
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setActiveTab('messages')} className="cursor-pointer">
                  <Mail className="w-4 h-4 mr-2" />
                  Сообщения
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600">
                  <LogOut className="w-4 h-4 mr-2" />
                  Выйти
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-64 min-h-screen lg:h-screen overflow-auto">
          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between p-4 bg-white border-b border-slate-200 sticky top-0 z-10">
            <h1 className="text-xl font-bold text-slate-900">
              {navItems.find((item) => item.id === activeTab)?.label}
            </h1>
            <div className="flex items-center gap-4">
              <ThemeToggle />
              <NotificationBell userId={currentUser?.id || 0} />
            </div>
          </div>

          <div className="p-4 lg:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedUser ? `user-${selectedUser.id}` : activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
