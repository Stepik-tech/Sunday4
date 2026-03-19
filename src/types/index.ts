// ==================== USER TYPES ====================

export interface User {
  id: number;
  vk_id: number;
  username: string;
  password_hash: string;
  nickname: string;
  avatar?: string;
  banner?: string;
  lvl: number;
  balls: number;
  vigs: number;
  warns: number;
  role: string;
  is_online: boolean;
  last_seen: string;
  created_at: string;
  permissions: Permission[];
  position?: string;
  is_banned: boolean;
  ban_reason?: string;
  ban_until?: string;
  ghost_mode: boolean;
  pm_closed: boolean;
}

export interface Permission {
  id: string;
  name: string;
  description: string;
}

export const ALL_PERMISSIONS: Permission[] = [
  { id: 'users_view', name: 'Просмотр пользователей', description: 'Может просматривать список пользователей' },
  { id: 'users_edit', name: 'Редактирование пользователей', description: 'Может редактировать профили пользователей' },
  { id: 'tickets_view', name: 'Просмотр тикетов', description: 'Может просматривать тикеты' },
  { id: 'tickets_reply', name: 'Ответ на тикеты', description: 'Может отвечать на тикеты (уровень 3+)' },
  { id: 'tickets_close', name: 'Закрытие тикетов', description: 'Может закрывать тикеты (уровень 3+)' },
  { id: 'groups_manage', name: 'Управление группами', description: 'Может управлять группами' },
  { id: 'logs_view', name: 'Просмотр логов', description: 'Может просматривать логи' },
  { id: 'control_panel', name: 'Панель управления', description: 'Доступ к панели управления' },
  { id: 'rating_manage', name: 'Управление рейтингом', description: 'Может управлять рейтингом' },
  { id: 'shop_manage', name: 'Управление магазином', description: 'Может управлять магазином' },
  { id: 'owner_panel', name: 'Панель владельца', description: 'Полный доступ к панели владельца' },
  { id: 'ban_users', name: 'Бан пользователей', description: 'Может банить пользователей' },
  { id: 'give_balls', name: 'Выдача баллов', description: 'Может выдавать/снимать баллы' },
  { id: 'give_vigs', name: 'Выдача выговоров', description: 'Может выдавать/снимать выговоры' },
  { id: 'give_warns', name: 'Выдача предупреждений', description: 'Может выдавать/снимать предупреждения' },
];

// ==================== LEVEL SYSTEM ====================

export const LEVEL_COLORS: Record<number, string> = {
  0: 'text-gray-400',
  1: 'text-blue-400',
  2: 'text-green-400',
  3: 'text-yellow-400',
  4: 'text-orange-400',
  5: 'text-red-400',
  6: 'text-purple-400',
  7: 'text-pink-400',
  8: 'text-cyan-400',
  9: 'text-amber-400',
  10: 'text-emerald-400',
};

export const LEVEL_BADGES: Record<number, string> = {
  0: 'Пользователь',
  1: 'Модератор',
  2: 'Ст. Модератор',
  3: 'Администратор',
  4: 'Ст. Администратор',
  5: 'Куратор',
  6: 'Ст. Куратор',
  7: 'Зам. Управляющего',
  8: 'Управляющий',
  9: 'Зам. Владельца',
  10: 'Владелец',
};

export const getRankName = (lvl: number): string => {
  return LEVEL_BADGES[lvl] || 'Пользователь';
};

export const getUsernameColor = (lvl: number): string => {
  return LEVEL_COLORS[lvl] || 'text-gray-400';
};

export const canAccess = (userLvl: number, requiredLvl: number): boolean => {
  return userLvl >= requiredLvl;
};

// ==================== TICKET TYPES ====================

export interface Ticket {
  id: number;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'closed';
  priority: 'low' | 'medium' | 'high';
  created_by: number;
  created_at: string;
  updated_at: string;
  closed_by?: number;
  closed_at?: string;
  close_reason?: string;
  replies: TicketReply[];
}

export interface TicketReply {
  id: number;
  ticket_id: number;
  user_id: number;
  message: string;
  created_at: string;
}

// ==================== GROUP TYPES ====================

export interface Group {
  id: number;
  name: string;
  description?: string;
  avatar?: string;
  created_by: number;
  created_at: string;
  invite_link: string;
  pinned_message?: GroupMessage;
}

export interface GroupMember {
  id: number;
  group_id: number;
  user_id: number;
  role: 'member' | 'admin' | 'owner';
  joined_at: string;
}

export interface GroupMessage {
  id: number;
  group_id: number;
  user_id: number;
  message: string;
  attachments?: string[];
  reply_to?: number;
  edited_at?: string;
  created_at: string;
  deleted?: boolean;
  deleted_for_all?: boolean;
}

// ==================== PRIVATE MESSAGE TYPES ====================

export interface PrivateConversation {
  id: number;
  user1_id: number;
  user2_id: number;
  created_at: string;
  last_message_at?: string;
}

export interface PrivateMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  message: string;
  attachments?: string[];
  reply_to?: number;
  edited_at?: string;
  created_at: string;
  read: boolean;
  deleted?: boolean;
  deleted_for_all?: boolean;
}

// ==================== LOG TYPES ====================

export interface LogEntry {
  id: number;
  type: 'balls' | 'vigs' | 'warns' | 'login' | 'register' | 'ban' | 'unban' | 'role_change' | 'position_change' | 'purchase' | 'ticket' | 'group' | 'message' | 'other';
  user_id: number;
  target_id?: number;
  action: string;
  details?: string;
  old_value?: string;
  new_value?: string;
  created_at: string;
  created_by: number;
}

// ==================== NOTIFICATION TYPES ====================

export interface Notification {
  id: number;
  user_id: number;
  type: 'ticket' | 'message' | 'group' | 'system' | 'purchase';
  title: string;
  message: string;
  read: boolean;
  created_at: string;
  link?: string;
}

// ==================== RATING TYPES ====================

export interface RatingEntry {
  id: number;
  user_id: number;
  week_start: string;
  points: number;
  position: number;
}

export const RATING_REWARDS = {
  1: 40,
  2: 25,
  3: 15,
};

// ==================== SHOP TYPES ====================

export interface ShopItem {
  id: number;
  name: string;
  description: string;
  price: number;
  image?: string;
  type: 'item' | 'service';
  effect?: 'remove_vig' | 'remove_warn';
  created_by: number;
  created_at: string;
  active: boolean;
}

export interface Purchase {
  id: number;
  item_id: number;
  user_id: number;
  price: number;
  created_at: string;
  status: 'pending' | 'completed' | 'cancelled';
}

export const DEFAULT_SHOP_ITEMS: ShopItem[] = [
  {
    id: 1,
    name: 'Снятие выговора',
    description: 'Снимает один выговор с вашего аккаунта',
    price: 60,
    type: 'service',
    effect: 'remove_vig',
    created_by: 0,
    created_at: new Date().toISOString(),
    active: true,
  },
  {
    id: 2,
    name: 'Снятие предупреждения',
    description: 'Снимает одно предупреждение с вашего аккаунта',
    price: 40,
    type: 'service',
    effect: 'remove_warn',
    created_by: 0,
    created_at: new Date().toISOString(),
    active: true,
  },
];

// ==================== SESSION TYPES ====================

export interface Session {
  id: string;
  user_id: number;
  device_info: string;
  created_at: string;
  expires_at: string;
}

// ==================== CONSTANTS ====================

export const OWNER_VK_IDS = [1080373719, 692821767];

export const MAX_WARNS = 3;
export const MAX_VIGS = 3;

export const WARN_TO_VIG_CONVERSION = 3;

export const RATING_POINTS = {
  ball: 1,
  vig: -30,
  warn: -15,
};

// ==================== UTILITY FUNCTIONS ====================

export const convertVigsToWarn = (warns: number): { vigs: number; remainingWarns: number } => {
  const vigs = Math.floor(warns / MAX_WARNS);
  const remainingWarns = warns % MAX_WARNS;
  return { vigs, remainingWarns };
};

export const formatDate = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatRelativeTime = (date: string | Date): string => {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'только что';
  if (minutes < 60) return `${minutes} мин. назад`;
  if (hours < 24) return `${hours} ч. назад`;
  if (days < 7) return `${days} дн. назад`;
  
  return formatDate(date);
};

export const getMoscowTime = (): Date => {
  const now = new Date();
  const moscowOffset = 3 * 60 * 60 * 1000;
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  return new Date(utc + moscowOffset);
};
