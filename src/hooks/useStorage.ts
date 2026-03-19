import { useState, useEffect } from 'react';
import type {
  User,
  Ticket,
  TicketReply,
  Group,
  GroupMessage,
  GroupMember,
  LogEntry,
  Notification,
  RatingEntry,
  Session,
  ShopItem,
  Purchase,
  PrivateConversation,
  PrivateMessage,
} from '@/types';
import {
  MAX_WARNS,
  MAX_VIGS,
  DEFAULT_SHOP_ITEMS,
  RATING_REWARDS,
  OWNER_VK_IDS,
  ALL_PERMISSIONS,
} from '@/types';

// ==================== STORAGE KEYS ====================

const STORAGE_KEYS = {
  USERS: 'sunday_app_users',
  TICKETS: 'sunday_app_tickets',
  GROUPS: 'sunday_app_groups',
  GROUP_MESSAGES: 'sunday_app_group_messages',
  GROUP_MEMBERS: 'sunday_app_group_members',
  LOGS: 'sunday_app_logs',
  NOTIFICATIONS: 'sunday_app_notifications',
  RATING: 'sunday_app_rating',
  SESSIONS: 'sunday_app_sessions',
  CURRENT_SESSION: 'sunday_app_current_session',
  WEEK_START: 'sunday_app_week_start',
  SHOP_ITEMS: 'sunday_app_shop_items',
  PURCHASES: 'sunday_app_purchases',
  PM_CONVERSATIONS: 'sunday_app_pm_conversations',
  PM_MESSAGES: 'sunday_app_pm_messages',
  SOUND_ENABLED: 'sunday_app_sound_enabled',
};

// ==================== BROADCAST CHANNEL ====================

let broadcastChannel: BroadcastChannel | null = null;

if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  broadcastChannel = new BroadcastChannel('sunday_app_sync');
}

export const broadcastSync = (type: string, data?: any) => {
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type, data, timestamp: Date.now() });
  }
  window.dispatchEvent(new CustomEvent('sunday:sync', { detail: { type, data } }));
};

// ==================== PASSWORD HASH ====================

export const hashPassword = (password: string): string => {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36).padStart(10, '0');
};

// ==================== ID GENERATORS ====================

export const generateId = (): number => Date.now() + Math.floor(Math.random() * 1000);

export const generateInviteLink = (): string => {
  return 'invite_' + Math.random().toString(36).substring(2, 15);
};

export const generateSessionId = (): string => {
  return 'session_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
};

// ==================== DEVICE INFO ====================

const getDeviceInfo = (): string => {
  const userAgent = navigator.userAgent;
  let deviceInfo = 'Unknown';
  if (userAgent.match(/Windows/i)) deviceInfo = 'Windows';
  else if (userAgent.match(/Mac/i)) deviceInfo = 'MacOS';
  else if (userAgent.match(/Linux/i)) deviceInfo = 'Linux';
  else if (userAgent.match(/Android/i)) deviceInfo = 'Android';
  else if (userAgent.match(/iPhone|iPad|iPod/i)) deviceInfo = 'iOS';
  return deviceInfo;
};

// ==================== LOCAL STORAGE HELPERS ====================

const getItem = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
};

const setItem = <T>(key: string, value: T): void => {
  localStorage.setItem(key, JSON.stringify(value));
};

// ==================== INITIALIZATION ====================

export const initDatabase = (): void => {
  // Initialize shop items if not exists
  const existingItems = getItem<ShopItem[]>(STORAGE_KEYS.SHOP_ITEMS, []);
  if (existingItems.length === 0) {
    setItem(STORAGE_KEYS.SHOP_ITEMS, DEFAULT_SHOP_ITEMS);
  }

  // Initialize week start if not exists
  if (!localStorage.getItem(STORAGE_KEYS.WEEK_START)) {
    setItem(STORAGE_KEYS.WEEK_START, new Date().toISOString());
  }

  // Create owner users if they don't exist
  const users = getUsers();
  OWNER_VK_IDS.forEach(vkId => {
    const existingOwner = users.find(u => u.vk_id === vkId);
    if (!existingOwner) {
      const ownerUser: User = {
        id: generateId(),
        vk_id: vkId,
        username: `owner_${vkId}`,
        password_hash: hashPassword('owner123'),
        nickname: 'Владелец',
        lvl: 10,
        balls: 9999,
        vigs: 0,
        warns: 0,
        role: 'Владелец',
        is_online: false,
        last_seen: new Date().toISOString(),
        created_at: new Date().toISOString(),
        permissions: ALL_PERMISSIONS,
        is_banned: false,
        ghost_mode: false,
        pm_closed: false,
      };
      users.push(ownerUser);
    }
  });
  setItem(STORAGE_KEYS.USERS, users);

  // Check and reset rating if needed
  checkAndResetWeeklyRating();
};

// ==================== USERS ====================

export const getUsers = (): User[] => {
  return getItem<User[]>(STORAGE_KEYS.USERS, []);
};

export const getUserById = (id: number): User | null => {
  const users = getUsers();
  return users.find(u => u.id === id) || null;
};

export const getUserByVkId = (vkId: number): User | null => {
  const users = getUsers();
  return users.find(u => u.vk_id === vkId) || null;
};

export const getUserByUsername = (username: string): User | null => {
  const users = getUsers();
  return users.find(u => u.username.toLowerCase() === username.toLowerCase()) || null;
};

export const saveUser = (user: User): void => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === user.id);
  if (index >= 0) {
    users[index] = user;
  } else {
    users.push(user);
  }
  setItem(STORAGE_KEYS.USERS, users);
  broadcastSync('users_updated');
};

export const deleteUser = (userId: number): void => {
  const users = getUsers().filter(u => u.id !== userId);
  setItem(STORAGE_KEYS.USERS, users);
  broadcastSync('users_updated');
};

export const validateVkId = async (vkId: number): Promise<boolean> => {
  try {
    const response = await fetch(`https://api.vk.com/method/users.get?user_ids=${vkId}&v=5.131`);
    const data = await response.json();
    return data.response && data.response.length > 0;
  } catch {
    // If API fails, allow registration (for testing)
    return true;
  }
};

export const validateVkIdLogin = async (vkId: number): Promise<boolean> => {
  return validateVkId(vkId);
};

// ==================== SESSIONS ====================

export const createSession = (userId: number): Session => {
  const session: Session = {
    id: generateSessionId(),
    user_id: userId,
    device_info: getDeviceInfo(),
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  };
  
  const sessions = getItem<Session[]>(STORAGE_KEYS.SESSIONS, []);
  sessions.push(session);
  setItem(STORAGE_KEYS.SESSIONS, sessions);
  setItem(STORAGE_KEYS.CURRENT_SESSION, session);
  
  // Update user online status
  const user = getUserById(userId);
  if (user) {
    user.is_online = true;
    user.last_seen = new Date().toISOString();
    saveUser(user);
  }
  
  broadcastSync('session_created', { userId });
  return session;
};

export const getCurrentSession = (): Session | null => {
  return getItem<Session | null>(STORAGE_KEYS.CURRENT_SESSION, null);
};

export const clearSession = (): void => {
  const session = getCurrentSession();
  if (session) {
    const user = getUserById(session.user_id);
    if (user) {
      user.is_online = false;
      user.last_seen = new Date().toISOString();
      saveUser(user);
    }
    
    const sessions = getItem<Session[]>(STORAGE_KEYS.SESSIONS, []);
    const updatedSessions = sessions.filter(s => s.id !== session.id);
    setItem(STORAGE_KEYS.SESSIONS, updatedSessions);
  }
  localStorage.removeItem(STORAGE_KEYS.CURRENT_SESSION);
  broadcastSync('session_cleared');
};

export const useCurrentUser = (): User | null => {
  const [user, setUser] = useState<User | null>(null);
  
  useEffect(() => {
    const session = getCurrentSession();
    if (session) {
      const currentUser = getUserById(session.user_id);
      setUser(currentUser);
    }
    
    const handleSync = (e: CustomEvent) => {
      if (e.detail?.type === 'users_updated') {
        const session = getCurrentSession();
        if (session) {
          setUser(getUserById(session.user_id));
        }
      }
    };
    
    window.addEventListener('sunday:sync', handleSync as EventListener);
    return () => window.removeEventListener('sunday:sync', handleSync as EventListener);
  }, []);
  
  return user;
};

// ==================== TICKETS ====================

export const getTickets = (): Ticket[] => {
  return getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
};

export const getTicketById = (id: number): Ticket | null => {
  const tickets = getTickets();
  return tickets.find(t => t.id === id) || null;
};

export const createTicket = (ticket: Omit<Ticket, 'id' | 'created_at' | 'updated_at' | 'replies'>): Ticket => {
  const newTicket: Ticket = {
    ...ticket,
    id: generateId(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    replies: [],
  };
  
  const tickets = getTickets();
  tickets.push(newTicket);
  setItem(STORAGE_KEYS.TICKETS, tickets);
  
  // Create notification for admins
  const users = getUsers().filter(u => u.lvl >= 3);
  users.forEach(admin => {
    createNotification({
      user_id: admin.id,
      type: 'ticket',
      title: 'Новый тикет',
      message: `Создан новый тикет: ${ticket.title}`,
      link: `/tickets/${newTicket.id}`,
    });
  });
  
  broadcastSync('tickets_updated', { ticketId: newTicket.id });
  return newTicket;
};

export const updateTicket = (ticket: Ticket): void => {
  const tickets = getTickets();
  const index = tickets.findIndex(t => t.id === ticket.id);
  if (index >= 0) {
    tickets[index] = { ...ticket, updated_at: new Date().toISOString() };
    setItem(STORAGE_KEYS.TICKETS, tickets);
    broadcastSync('tickets_updated', { ticketId: ticket.id });
  }
};

export const addTicketReply = (ticketId: number, reply: Omit<TicketReply, 'id' | 'ticket_id' | 'created_at'>): void => {
  const tickets = getTickets();
  const ticket = tickets.find(t => t.id === ticketId);
  if (ticket) {
    const newReply: TicketReply = {
      ...reply,
      id: generateId(),
      ticket_id: ticketId,
      created_at: new Date().toISOString(),
    };
    ticket.replies.push(newReply);
    ticket.updated_at = new Date().toISOString();
    setItem(STORAGE_KEYS.TICKETS, tickets);
    
    // Notify ticket creator
    createNotification({
      user_id: ticket.created_by,
      type: 'ticket',
      title: 'Ответ на тикет',
      message: `Получен ответ на тикет: ${ticket.title}`,
      link: `/tickets/${ticketId}`,
    });
    
    broadcastSync('ticket_reply_added', { ticketId, replyId: newReply.id });
  }
};

export const closeTicket = (ticketId: number, closedBy: number, reason: string): void => {
  const tickets = getTickets();
  const ticket = tickets.find(t => t.id === ticketId);
  if (ticket) {
    ticket.status = 'closed';
    ticket.closed_by = closedBy;
    ticket.closed_at = new Date().toISOString();
    ticket.close_reason = reason;
    ticket.updated_at = new Date().toISOString();
    setItem(STORAGE_KEYS.TICKETS, tickets);
    
    createNotification({
      user_id: ticket.created_by,
      type: 'ticket',
      title: 'Тикет закрыт',
      message: `Ваш тикет "${ticket.title}" был закрыт`,
    });
    
    broadcastSync('ticket_closed', { ticketId });
  }
};

export const deleteTicket = (ticketId: number, reason: string): void => {
  const tickets = getTickets();
  const ticket = tickets.find(t => t.id === ticketId);
  if (ticket) {
    const updatedTickets = tickets.filter(t => t.id !== ticketId);
    setItem(STORAGE_KEYS.TICKETS, updatedTickets);
    
    createNotification({
      user_id: ticket.created_by,
      type: 'ticket',
      title: 'Тикет удален',
      message: `Ваш тикет "${ticket.title}" был удален. Причина: ${reason}`,
    });
    
    broadcastSync('tickets_updated');
  }
};

// ==================== GROUPS ====================

export const getGroups = (): Group[] => {
  return getItem<Group[]>(STORAGE_KEYS.GROUPS, []);
};

export const getGroupById = (id: number): Group | null => {
  const groups = getGroups();
  return groups.find(g => g.id === id) || null;
};

export const getUserGroups = (userId: number): Group[] => {
  const members = getGroupMembers();
  const userGroupIds = members.filter(m => m.user_id === userId).map(m => m.group_id);
  return getGroups().filter(g => userGroupIds.includes(g.id));
};

export const createGroup = (group: Omit<Group, 'id' | 'created_at' | 'invite_link'>): Group => {
  const newGroup: Group = {
    ...group,
    id: generateId(),
    created_at: new Date().toISOString(),
    invite_link: generateInviteLink(),
  };
  
  const groups = getGroups();
  groups.push(newGroup);
  setItem(STORAGE_KEYS.GROUPS, groups);
  
  // Add creator as owner
  addGroupMember({
    group_id: newGroup.id,
    user_id: group.created_by,
    role: 'owner',
    joined_at: new Date().toISOString(),
  });
  
  broadcastSync('groups_updated', { groupId: newGroup.id });
  return newGroup;
};

export const updateGroup = (group: Group): void => {
  const groups = getGroups();
  const index = groups.findIndex(g => g.id === group.id);
  if (index >= 0) {
    groups[index] = group;
    setItem(STORAGE_KEYS.GROUPS, groups);
    broadcastSync('groups_updated', { groupId: group.id });
  }
};

export const deleteGroup = (groupId: number): void => {
  const groups = getGroups().filter(g => g.id !== groupId);
  setItem(STORAGE_KEYS.GROUPS, groups);
  
  // Clean up related data
  const members = getGroupMembers().filter(m => m.group_id !== groupId);
  setItem(STORAGE_KEYS.GROUP_MEMBERS, members);
  
  const messages = getGroupMessages().filter(m => m.group_id !== groupId);
  setItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
  
  broadcastSync('groups_updated');
};

// ==================== GROUP MEMBERS ====================

export const getGroupMembers = (): GroupMember[] => {
  return getItem<GroupMember[]>(STORAGE_KEYS.GROUP_MEMBERS, []);
};

export const getGroupMembersByGroupId = (groupId: number): GroupMember[] => {
  const members = getGroupMembers();
  return members.filter(m => m.group_id === groupId);
};

export const addGroupMember = (member: Omit<GroupMember, 'id'>): GroupMember => {
  const newMember: GroupMember = {
    ...member,
    id: generateId(),
  };
  
  const members = getGroupMembers();
  members.push(newMember);
  setItem(STORAGE_KEYS.GROUP_MEMBERS, members);
  
  broadcastSync('group_members_updated', { groupId: member.group_id });
  return newMember;
};

export const removeGroupMember = (groupId: number, userId: number): void => {
  const members = getGroupMembers().filter(m => !(m.group_id === groupId && m.user_id === userId));
  setItem(STORAGE_KEYS.GROUP_MEMBERS, members);
  broadcastSync('group_members_updated', { groupId });
};

export const updateGroupMemberRole = (groupId: number, userId: number, role: 'member' | 'admin' | 'owner'): void => {
  const members = getGroupMembers();
  const member = members.find(m => m.group_id === groupId && m.user_id === userId);
  if (member) {
    member.role = role;
    setItem(STORAGE_KEYS.GROUP_MEMBERS, members);
    broadcastSync('group_members_updated', { groupId });
  }
};

// ==================== GROUP MESSAGES ====================

export const getGroupMessages = (): GroupMessage[] => {
  return getItem<GroupMessage[]>(STORAGE_KEYS.GROUP_MESSAGES, []);
};

export const getGroupMessagesByGroupId = (groupId: number): GroupMessage[] => {
  const messages = getGroupMessages();
  return messages
    .filter(m => m.group_id === groupId && !m.deleted_for_all)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
};

export const createGroupMessage = (message: Omit<GroupMessage, 'id' | 'created_at'>): GroupMessage => {
  const newMessage: GroupMessage = {
    ...message,
    id: generateId(),
    created_at: new Date().toISOString(),
  };
  
  const messages = getGroupMessages();
  messages.push(newMessage);
  setItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
  
  // Notify group members
  const members = getGroupMembersByGroupId(message.group_id);
  members.forEach(member => {
    if (member.user_id !== message.user_id) {
      createNotification({
        user_id: member.user_id,
        type: 'group',
        title: 'Новое сообщение в группе',
        message: 'Получено новое сообщение',
        link: `/groups/${message.group_id}`,
      });
    }
  });
  
  broadcastSync('group_messages_updated', { groupId: message.group_id, messageId: newMessage.id });
  return newMessage;
};

export const editGroupMessage = (messageId: number, newMessage: string): void => {
  const messages = getGroupMessages();
  const message = messages.find(m => m.id === messageId);
  if (message) {
    message.message = newMessage;
    message.edited_at = new Date().toISOString();
    setItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
    broadcastSync('group_messages_updated', { groupId: message.group_id, messageId });
  }
};

export const deleteGroupMessage = (messageId: number, forAll: boolean = false): void => {
  const messages = getGroupMessages();
  const message = messages.find(m => m.id === messageId);
  if (message) {
    if (forAll) {
      message.deleted_for_all = true;
    } else {
      message.deleted = true;
    }
    setItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
    broadcastSync('group_messages_updated', { groupId: message.group_id, messageId });
  }
};

// ==================== PRIVATE MESSAGES ====================

export const getPrivateConversations = (): PrivateConversation[] => {
  return getItem<PrivateConversation[]>(STORAGE_KEYS.PM_CONVERSATIONS, []);
};

export const getOrCreateConversation = (user1Id: number, user2Id: number): PrivateConversation => {
  const conversations = getPrivateConversations();
  let conversation = conversations.find(
    c => (c.user1_id === user1Id && c.user2_id === user2Id) ||
         (c.user1_id === user2Id && c.user2_id === user1Id)
  );
  
  if (!conversation) {
    conversation = {
      id: generateId(),
      user1_id: user1Id,
      user2_id: user2Id,
      created_at: new Date().toISOString(),
    };
    conversations.push(conversation);
    setItem(STORAGE_KEYS.PM_CONVERSATIONS, conversations);
  }
  
  return conversation;
};

export const getPrivateMessages = (): PrivateMessage[] => {
  return getItem<PrivateMessage[]>(STORAGE_KEYS.PM_MESSAGES, []);
};

export const getPrivateMessagesByConversation = (conversationId: number): PrivateMessage[] => {
  const messages = getPrivateMessages();
  return messages
    .filter(m => m.conversation_id === conversationId && !m.deleted_for_all)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
};

export const createPrivateMessage = (message: Omit<PrivateMessage, 'id' | 'created_at' | 'read'>): PrivateMessage => {
  const newMessage: PrivateMessage = {
    ...message,
    id: generateId(),
    created_at: new Date().toISOString(),
    read: false,
  };
  
  const messages = getPrivateMessages();
  messages.push(newMessage);
  setItem(STORAGE_KEYS.PM_MESSAGES, messages);
  
  // Update conversation last message time
  const conversations = getPrivateConversations();
  const conversation = conversations.find(c => c.id === message.conversation_id);
  if (conversation) {
    conversation.last_message_at = new Date().toISOString();
    setItem(STORAGE_KEYS.PM_CONVERSATIONS, conversations);
  }
  
  // Notify recipient
  const recipientId = conversation?.user1_id === message.sender_id 
    ? conversation.user2_id 
    : conversation?.user1_id;
  
  if (recipientId) {
    const sender = getUserById(message.sender_id);
    createNotification({
      user_id: recipientId,
      type: 'message',
      title: 'Новое сообщение',
      message: `Сообщение от ${sender?.nickname || 'пользователя'}`,
      link: `/messages/${message.conversation_id}`,
    });
  }
  
  broadcastSync('private_messages_updated', { conversationId: message.conversation_id, messageId: newMessage.id });
  return newMessage;
};

export const editPrivateMessage = (messageId: number, newMessage: string): void => {
  const messages = getPrivateMessages();
  const message = messages.find(m => m.id === messageId);
  if (message) {
    message.message = newMessage;
    message.edited_at = new Date().toISOString();
    setItem(STORAGE_KEYS.PM_MESSAGES, messages);
    broadcastSync('private_messages_updated', { conversationId: message.conversation_id, messageId });
  }
};

export const deletePrivateMessage = (messageId: number, forAll: boolean = false): void => {
  const messages = getPrivateMessages();
  const message = messages.find(m => m.id === messageId);
  if (message) {
    if (forAll) {
      message.deleted_for_all = true;
    } else {
      message.deleted = true;
    }
    setItem(STORAGE_KEYS.PM_MESSAGES, messages);
    broadcastSync('private_messages_updated', { conversationId: message.conversation_id, messageId });
  }
};

export const markMessagesAsRead = (conversationId: number, userId: number): void => {
  const messages = getPrivateMessages();
  let updated = false;
  messages.forEach(m => {
    if (m.conversation_id === conversationId && m.sender_id !== userId && !m.read) {
      m.read = true;
      updated = true;
    }
  });
  if (updated) {
    setItem(STORAGE_KEYS.PM_MESSAGES, messages);
    broadcastSync('private_messages_updated', { conversationId });
  }
};

// ==================== LOGS ====================

export const getLogs = (): LogEntry[] => {
  return getItem<LogEntry[]>(STORAGE_KEYS.LOGS, []);
};

export const createLog = (log: Omit<LogEntry, 'id' | 'created_at'>): LogEntry => {
  const newLog: LogEntry = {
    ...log,
    id: generateId(),
    created_at: new Date().toISOString(),
  };
  
  const logs = getLogs();
  logs.push(newLog);
  setItem(STORAGE_KEYS.LOGS, logs);
  broadcastSync('logs_updated');
  return newLog;
};

export const getLogsByUserId = (userId: number): LogEntry[] => {
  const logs = getLogs();
  return logs.filter(l => l.user_id === userId || l.target_id === userId);
};

export const getLogsByType = (type: LogEntry['type']): LogEntry[] => {
  const logs = getLogs();
  return logs.filter(l => l.type === type);
};

// ==================== NOTIFICATIONS ====================

export const getNotifications = (): Notification[] => {
  return getItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
};

export const getUserNotifications = (userId: number): Notification[] => {
  const notifications = getNotifications();
  return notifications
    .filter(n => n.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
};

export const getUnreadNotificationsCount = (userId: number): number => {
  const notifications = getNotifications();
  return notifications.filter(n => n.user_id === userId && !n.read).length;
};

export const createNotification = (notification: Omit<Notification, 'id' | 'created_at' | 'read'>): Notification => {
  const newNotification: Notification = {
    ...notification,
    id: generateId(),
    created_at: new Date().toISOString(),
    read: false,
  };
  
  const notifications = getNotifications();
  notifications.push(newNotification);
  setItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
  broadcastSync('notifications_updated', { userId: notification.user_id });
  return newNotification;
};

export const markNotificationAsRead = (notificationId: number): void => {
  const notifications = getNotifications();
  const notification = notifications.find(n => n.id === notificationId);
  if (notification) {
    notification.read = true;
    setItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
    broadcastSync('notifications_updated', { userId: notification.user_id });
  }
};

export const markAllNotificationsAsRead = (userId: number): void => {
  const notifications = getNotifications();
  notifications.forEach(n => {
    if (n.user_id === userId) {
      n.read = true;
    }
  });
  setItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
  broadcastSync('notifications_updated', { userId });
};

// ==================== RATING ====================

export const getRating = (): RatingEntry[] => {
  return getItem<RatingEntry[]>(STORAGE_KEYS.RATING, []);
};

export const getWeeklyRating = (): RatingEntry[] => {
  const weekStart = getItem<string>(STORAGE_KEYS.WEEK_START, new Date().toISOString());
  const rating = getRating();
  return rating
    .filter(r => r.week_start === weekStart)
    .sort((a, b) => b.points - a.points);
};

export const addRatingPoints = (userId: number, points: number): void => {
  const weekStart = getItem<string>(STORAGE_KEYS.WEEK_START, new Date().toISOString());
  const rating = getRating();
  
  let entry = rating.find(r => r.user_id === userId && r.week_start === weekStart);
  if (!entry) {
    entry = {
      id: generateId(),
      user_id: userId,
      week_start: weekStart,
      points: 0,
      position: 0,
    };
    rating.push(entry);
  }
  
  entry.points += points;
  setItem(STORAGE_KEYS.RATING, rating);
  broadcastSync('rating_updated');
};

export const checkAndResetWeeklyRating = (): void => {
  const weekStart = getItem<string>(STORAGE_KEYS.WEEK_START, new Date().toISOString());
  const now = new Date();
  const start = new Date(weekStart);
  const diffDays = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays >= 7) {
    // Award winners
    const weeklyRating = getWeeklyRating();
    weeklyRating.slice(0, 3).forEach((entry, index) => {
      const reward = RATING_REWARDS[(index + 1) as 1 | 2 | 3];
      if (reward) {
        const user = getUserById(entry.user_id);
        if (user) {
          user.balls += reward;
          saveUser(user);
          
          createLog({
            type: 'other',
            user_id: entry.user_id,
            action: 'rating_reward',
            details: `Награда за ${index + 1} место в рейтинге: +${reward} баллов`,
            created_by: 0,
          });
        }
      }
    });
    
    // Reset week
    setItem(STORAGE_KEYS.WEEK_START, now.toISOString());
    broadcastSync('rating_updated');
  }
};

// ==================== SHOP ====================

export const getShopItems = (): ShopItem[] => {
  return getItem<ShopItem[]>(STORAGE_KEYS.SHOP_ITEMS, DEFAULT_SHOP_ITEMS);
};

export const createShopItem = (item: Omit<ShopItem, 'id' | 'created_at'>): ShopItem => {
  const newItem: ShopItem = {
    ...item,
    id: generateId(),
    created_at: new Date().toISOString(),
  };
  
  const items = getShopItems();
  items.push(newItem);
  setItem(STORAGE_KEYS.SHOP_ITEMS, items);
  broadcastSync('shop_updated');
  return newItem;
};

export const updateShopItem = (item: ShopItem): void => {
  const items = getShopItems();
  const index = items.findIndex(i => i.id === item.id);
  if (index >= 0) {
    items[index] = item;
    setItem(STORAGE_KEYS.SHOP_ITEMS, items);
    broadcastSync('shop_updated');
  }
};

export const deleteShopItem = (itemId: number): void => {
  const items = getShopItems().filter(i => i.id !== itemId);
  setItem(STORAGE_KEYS.SHOP_ITEMS, items);
  broadcastSync('shop_updated');
};

// ==================== PURCHASES ====================

export const getPurchases = (): Purchase[] => {
  return getItem<Purchase[]>(STORAGE_KEYS.PURCHASES, []);
};

export const createPurchase = (purchase: Omit<Purchase, 'id' | 'created_at' | 'status'>): Purchase => {
  const newPurchase: Purchase = {
    ...purchase,
    id: generateId(),
    created_at: new Date().toISOString(),
    status: 'pending',
  };
  
  const purchases = getPurchases();
  purchases.push(newPurchase);
  setItem(STORAGE_KEYS.PURCHASES, purchases);
  
  // Notify owner
  OWNER_VK_IDS.forEach(vkId => {
    const owner = getUserByVkId(vkId);
    if (owner) {
      const user = getUserById(purchase.user_id);
      const item = getShopItems().find(i => i.id === purchase.item_id);
      createNotification({
        user_id: owner.id,
        type: 'purchase',
        title: 'Новая покупка',
        message: `${user?.nickname || 'Пользователь'} купил "${item?.name || 'товар'}"`,
        link: `/shop/purchases`,
      });
    }
  });
  
  broadcastSync('purchases_updated');
  return newPurchase;
};

export const completePurchase = (purchaseId: number): void => {
  const purchases = getPurchases();
  const purchase = purchases.find(p => p.id === purchaseId);
  if (purchase) {
    purchase.status = 'completed';
    setItem(STORAGE_KEYS.PURCHASES, purchases);
    
    // Apply item effect
    const item = getShopItems().find(i => i.id === purchase.item_id);
    const user = getUserById(purchase.user_id);
    
    if (item && user) {
      if (item.effect === 'remove_vig' && user.vigs > 0) {
        user.vigs--;
        saveUser(user);
        createLog({
          type: 'vigs',
          user_id: user.id,
          action: 'remove',
          details: 'Снятие выговора через магазин',
          old_value: String(user.vigs + 1),
          new_value: String(user.vigs),
          created_by: 0,
        });
      } else if (item.effect === 'remove_warn' && user.warns > 0) {
        user.warns--;
        saveUser(user);
        createLog({
          type: 'warns',
          user_id: user.id,
          action: 'remove',
          details: 'Снятие предупреждения через магазин',
          old_value: String(user.warns + 1),
          new_value: String(user.warns),
          created_by: 0,
        });
      }
    }
    
    broadcastSync('purchases_updated');
  }
};

// ==================== USER ACTIONS ====================

export const giveBalls = (userId: number, amount: number, reason: string, givenBy: number): void => {
  const user = getUserById(userId);
  if (user) {
    const oldValue = user.balls;
    user.balls += amount;
    saveUser(user);
    
    createLog({
      type: 'balls',
      user_id: userId,
      target_id: givenBy,
      action: amount >= 0 ? 'add' : 'remove',
      details: reason,
      old_value: String(oldValue),
      new_value: String(user.balls),
      created_by: givenBy,
    });
    
    if (amount > 0) {
      addRatingPoints(userId, amount);
    }
  }
};

export const giveVigs = (userId: number, reason: string, givenBy: number): void => {
  const user = getUserById(userId);
  if (user) {
    const oldValue = user.vigs;
    user.vigs++;
    saveUser(user);
    
    createLog({
      type: 'vigs',
      user_id: userId,
      target_id: givenBy,
      action: 'add',
      details: reason,
      old_value: String(oldValue),
      new_value: String(user.vigs),
      created_by: givenBy,
    });
    
    addRatingPoints(userId, -30);
    
    createNotification({
      user_id: userId,
      type: 'system',
      title: 'Получен выговор',
      message: `Вы получили выговор. Причина: ${reason}`,
    });
    
    // Check for ban
    if (user.vigs >= MAX_VIGS) {
      banUser(userId, 'Превышено количество выговоров', 30, givenBy);
    }
  }
};

export const removeVigs = (userId: number, reason: string, removedBy: number): void => {
  const user = getUserById(userId);
  if (user && user.vigs > 0) {
    const oldValue = user.vigs;
    user.vigs--;
    saveUser(user);
    
    createLog({
      type: 'vigs',
      user_id: userId,
      target_id: removedBy,
      action: 'remove',
      details: reason,
      old_value: String(oldValue),
      new_value: String(user.vigs),
      created_by: removedBy,
    });
  }
};

export const giveWarns = (userId: number, reason: string, givenBy: number): void => {
  const user = getUserById(userId);
  if (user) {
    const oldValue = user.warns;
    user.warns++;
    saveUser(user);
    
    createLog({
      type: 'warns',
      user_id: userId,
      target_id: givenBy,
      action: 'add',
      details: reason,
      old_value: String(oldValue),
      new_value: String(user.warns),
      created_by: givenBy,
    });
    
    addRatingPoints(userId, -15);
    
    createNotification({
      user_id: userId,
      type: 'system',
      title: 'Получено предупреждение',
      message: `Вы получили предупреждение. Причина: ${reason}`,
    });
    
    // Check for conversion to vig
    if (user.warns >= MAX_WARNS) {
      user.warns = 0;
      user.vigs++;
      saveUser(user);
      
      createLog({
        type: 'vigs',
        user_id: userId,
        action: 'add',
        details: 'Конвертация 3 предупреждений в выговор',
        old_value: String(user.vigs - 1),
        new_value: String(user.vigs),
        created_by: 0,
      });
      
      createNotification({
        user_id: userId,
        type: 'system',
        title: 'Предупреждения конвертированы',
        message: '3 предупреждения были конвертированы в 1 выговор',
      });
    }
  }
};

export const removeWarns = (userId: number, reason: string, removedBy: number): void => {
  const user = getUserById(userId);
  if (user && user.warns > 0) {
    const oldValue = user.warns;
    user.warns--;
    saveUser(user);
    
    createLog({
      type: 'warns',
      user_id: userId,
      target_id: removedBy,
      action: 'remove',
      details: reason,
      old_value: String(oldValue),
      new_value: String(user.warns),
      created_by: removedBy,
    });
  }
};

export const banUser = (userId: number, reason: string, days: number, bannedBy: number): void => {
  const user = getUserById(userId);
  if (user) {
    user.is_banned = true;
    user.ban_reason = reason;
    user.ban_until = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    saveUser(user);
    
    createLog({
      type: 'ban',
      user_id: userId,
      target_id: bannedBy,
      action: 'ban',
      details: reason,
      new_value: `${days} дней`,
      created_by: bannedBy,
    });
    
    createNotification({
      user_id: userId,
      type: 'system',
      title: 'Аккаунт заблокирован',
      message: `Ваш аккаунт заблокирован на ${days} дней. Причина: ${reason}`,
    });
  }
};

export const unbanUser = (userId: number, unbannedBy: number): void => {
  const user = getUserById(userId);
  if (user) {
    user.is_banned = false;
    user.ban_reason = undefined;
    user.ban_until = undefined;
    
    // Reset all stats
    user.balls = 0;
    user.vigs = 0;
    user.warns = 0;
    user.lvl = 0;
    user.position = undefined;
    user.permissions = [];
    
    saveUser(user);
    
    createLog({
      type: 'unban',
      user_id: userId,
      target_id: unbannedBy,
      action: 'unban',
      details: 'Аккаунт разблокирован и обнулен',
      created_by: unbannedBy,
    });
    
    createNotification({
      user_id: userId,
      type: 'system',
      title: 'Аккаунт разблокирован',
      message: 'Ваш аккаунт разблокирован. Все данные обнулены.',
    });
  }
};

export const changeUserLevel = (userId: number, newLevel: number, changedBy: number): void => {
  const user = getUserById(userId);
  if (user) {
    const oldLevel = user.lvl;
    user.lvl = newLevel;
    saveUser(user);
    
    createLog({
      type: 'role_change',
      user_id: userId,
      target_id: changedBy,
      action: 'level_change',
      details: `Изменение уровня доступа`,
      old_value: String(oldLevel),
      new_value: String(newLevel),
      created_by: changedBy,
    });
  }
};

export const changeUserPosition = (userId: number, position: string | undefined, changedBy: number): void => {
  const user = getUserById(userId);
  if (user) {
    const oldPosition = user.position;
    user.position = position;
    saveUser(user);
    
    createLog({
      type: 'position_change',
      user_id: userId,
      target_id: changedBy,
      action: 'position_change',
      details: `Изменение должности`,
      old_value: oldPosition || 'нет',
      new_value: position || 'нет',
      created_by: changedBy,
    });
  }
};

// ==================== SOUND SETTINGS ====================

export const getSoundEnabled = (): boolean => {
  return getItem<boolean>(STORAGE_KEYS.SOUND_ENABLED, true);
};

export const setSoundEnabled = (enabled: boolean): void => {
  setItem(STORAGE_KEYS.SOUND_ENABLED, enabled);
};

// ==================== REALTIME SYNC HOOK ====================

export const useRealtimeSync = (onSync?: (type: string, data?: any) => void) => {
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key && Object.values(STORAGE_KEYS).includes(e.key)) {
        const type = e.key.replace('sunday_app_', '') + '_updated';
        if (onSync) {
          onSync(type);
        }
      }
    };
    
    const handleCustomSync = (e: CustomEvent) => {
      if (onSync && e.detail) {
        onSync(e.detail.type, e.detail.data);
      }
    };
    
    window.addEventListener('storage', handleStorage);
    window.addEventListener('sunday:sync', handleCustomSync as EventListener);
    
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('sunday:sync', handleCustomSync as EventListener);
    };
  }, [onSync]);
};
