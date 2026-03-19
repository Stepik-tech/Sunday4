import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  Send,
  MoreVertical,
  Edit,
  Trash2,
  Reply,
  X,
  UserPlus,
  Check,
  CheckCheck,
  Smile,
  Paperclip,
} from 'lucide-react';
import {
  getPrivateConversations,
  getPrivateMessagesByConversation,
  getOrCreateConversation,
  getUserById,
  createPrivateMessage,
  editPrivateMessage,
  deletePrivateMessage,
  markMessagesAsRead,
  useRealtimeSync,
} from '@/hooks/useStorage';
import type { PrivateConversation, PrivateMessage, User } from '@/types';

interface MessagesPanelProps {
  currentUser: User | null;
}

export default function MessagesPanel({ currentUser }: MessagesPanelProps) {
  const [conversations, setConversations] = useState<PrivateConversation[]>([]);
  const [search, setSearch] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<PrivateConversation | null>(null);
  const [messages, setMessages] = useState<PrivateMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [replyingTo, setReplyingTo] = useState<PrivateMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<PrivateMessage | null>(null);
  const [editText, setEditText] = useState('');
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newMessageUsername, setNewMessageUsername] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadConversations = () => {
    if (currentUser) {
      const allConversations = getPrivateConversations();
      const userConversations = allConversations.filter(
        (c) => c.user1_id === currentUser.id || c.user2_id === currentUser.id
      );
      // Sort by last message time
      userConversations.sort((a, b) => {
        const timeA = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
        const timeB = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
        return timeB - timeA;
      });
      setConversations(userConversations);
    }
  };

  const loadMessages = () => {
    if (selectedConversation) {
      const msgs = getPrivateMessagesByConversation(selectedConversation.id);
      setMessages(msgs);
      // Mark messages as read
      if (currentUser) {
        markMessagesAsRead(selectedConversation.id, currentUser.id);
      }
    }
  };

  useEffect(() => {
    loadConversations();
  }, [currentUser]);

  useEffect(() => {
    loadMessages();
  }, [selectedConversation]);

  useRealtimeSync((type, data) => {
    if (type === 'private_messages_updated') {
      loadConversations();
      if (data?.conversationId === selectedConversation?.id) {
        loadMessages();
      }
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Listen for navigation event
  useEffect(() => {
    const handleNavigate = (e: CustomEvent) => {
      if (e.detail?.tab === 'messages' && e.detail?.conversationId) {
        const conv = getPrivateConversations().find((c) => c.id === e.detail.conversationId);
        if (conv) {
          setSelectedConversation(conv);
        }
      }
    };
    window.addEventListener('navigateToTab', handleNavigate as EventListener);
    return () => window.removeEventListener('navigateToTab', handleNavigate as EventListener);
  }, []);

  const handleSendMessage = () => {
    if (!messageText.trim() || !selectedConversation || !currentUser) return;

    createPrivateMessage({
      conversation_id: selectedConversation.id,
      sender_id: currentUser.id,
      message: messageText,
      reply_to: replyingTo?.id,
    });

    setMessageText('');
    setReplyingTo(null);
    loadMessages();
    loadConversations();
  };

  const handleEditMessage = () => {
    if (!editText.trim() || !editingMessage) return;

    editPrivateMessage(editingMessage.id, editText);
    setEditingMessage(null);
    setEditText('');
    loadMessages();
  };

  const handleDeleteMessage = (messageId: number, forAll: boolean = false) => {
    deletePrivateMessage(messageId, forAll);
    loadMessages();
  };

  const handleStartNewConversation = () => {
    if (!newMessageUsername.trim() || !currentUser) return;

    const users = JSON.parse(localStorage.getItem('sunday_app_users') || '[]');
    const foundUser = users.find((u: User) => 
      u.username.toLowerCase() === newMessageUsername.toLowerCase() ||
      u.nickname.toLowerCase() === newMessageUsername.toLowerCase()
    );
    
    if (foundUser) {
      const conversation = getOrCreateConversation(currentUser.id, foundUser.id);
      setSelectedConversation(conversation);
      setShowNewDialog(false);
      setNewMessageUsername('');
      loadConversations();
    }
  };

  const getOtherUser = (conversation: PrivateConversation): User | null => {
    if (!currentUser) return null;
    const otherUserId = conversation.user1_id === currentUser.id ? conversation.user2_id : conversation.user1_id;
    return getUserById(otherUserId);
  };

  const getUnreadCount = (conversation: PrivateConversation): number => {
    if (!currentUser) return 0;
    const msgs = getPrivateMessagesByConversation(conversation.id);
    return msgs.filter((m) => m.sender_id !== currentUser.id && !m.read).length;
  };

  const getLastMessage = (conversation: PrivateConversation): PrivateMessage | null => {
    const msgs = getPrivateMessagesByConversation(conversation.id);
    return msgs.length > 0 ? msgs[msgs.length - 1] : null;
  };

  const filteredConversations = conversations.filter((c) => {
    const otherUser = getOtherUser(c);
    return (
      otherUser?.nickname.toLowerCase().includes(search.toLowerCase()) ||
      otherUser?.username.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Group messages by date
  const groupMessagesByDate = (msgs: PrivateMessage[]) => {
    const groups: { date: string; messages: PrivateMessage[] }[] = [];
    let currentGroup: { date: string; messages: PrivateMessage[] } | null = null;

    msgs.forEach((msg) => {
      const msgDate = new Date(msg.created_at).toLocaleDateString('ru-RU');
      if (!currentGroup || currentGroup.date !== msgDate) {
        currentGroup = { date: msgDate, messages: [] };
        groups.push(currentGroup);
      }
      currentGroup.messages.push(msg);
    });

    return groups;
  };

  if (selectedConversation) {
    const otherUser = getOtherUser(selectedConversation);
    const isOtherUserOnline = otherUser?.is_online;
    const messageGroups = groupMessagesByDate(messages);

    return (
      <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {/* Header - Telegram Style */}
        <div className="flex items-center gap-3 p-3 bg-white border-b border-slate-100">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setSelectedConversation(null)}
            className="text-slate-500 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </Button>
          
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
            {otherUser?.avatar ? (
              <img
                src={otherUser.avatar}
                alt={otherUser.nickname}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-white font-medium">{otherUser?.nickname[0]?.toUpperCase()}</span>
            )}
          </div>
          
          <div className="flex-1">
            <h3 className="font-semibold text-slate-900">{otherUser?.nickname}</h3>
            <p className="text-xs text-slate-500">
              {isOtherUserOnline ? 'онлайн' : 'был(а) недавно'}
            </p>
          </div>
        </div>

        {/* Messages - Telegram Style */}
        <ScrollArea className="flex-1 p-4 bg-slate-50">
          <div className="space-y-1">
            {messageGroups.map((group, groupIndex) => (
              <div key={groupIndex}>
                {/* Date separator */}
                <div className="flex justify-center my-4">
                  <span className="px-3 py-1 bg-slate-200/70 rounded-full text-xs text-slate-600">
                    {group.date}
                  </span>
                </div>
                
                {group.messages.map((message, msgIndex) => {
                  const isCurrentUser = message.sender_id === currentUser?.id;
                  const canEdit = isCurrentUser && !message.deleted;
                  const canDelete = isCurrentUser && !message.deleted;
                  const showAvatar = !isCurrentUser && (msgIndex === 0 || group.messages[msgIndex - 1]?.sender_id !== message.sender_id);

                  if (message.deleted && !isCurrentUser) return null;

                  return (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-1`}
                    >
                      <div className={`flex items-end gap-2 max-w-[75%] ${isCurrentUser ? 'flex-row-reverse' : ''}`}>
                        {/* Avatar for received messages */}
                        {!isCurrentUser && showAvatar && (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center flex-shrink-0">
                            {otherUser?.avatar ? (
                              <img src={otherUser.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                            ) : (
                              <span className="text-white text-xs">{otherUser?.nickname[0]?.toUpperCase()}</span>
                            )}
                          </div>
                        )}
                        {!isCurrentUser && !showAvatar && <div className="w-8" />}
                        
                        {/* Message bubble */}
                        <div
                          className={`relative group px-3 py-2 rounded-2xl text-sm ${
                            isCurrentUser
                              ? 'bg-[#e3f2fd] text-slate-800 rounded-br-md'
                              : 'bg-white text-slate-800 rounded-bl-md shadow-sm border border-slate-100'
                          }`}
                        >
                          {message.reply_to && (
                            <div className="text-xs text-slate-500 mb-1 pb-1 border-b border-slate-200/50">
                              Ответ на сообщение
                            </div>
                          )}
                          
                          {message.deleted ? (
                            <span className="italic text-slate-400">Сообщение удалено</span>
                          ) : (
                            <p className="break-words">{message.message}</p>
                          )}
                          
                          {message.edited_at && (
                            <span className="text-[10px] text-slate-400 ml-1">(изм.)</span>
                          )}
                          
                          {/* Time and status */}
                          <div className={`flex items-center gap-1 mt-1 ${isCurrentUser ? 'justify-end' : ''}`}>
                            <span className="text-[10px] text-slate-400">
                              {new Date(message.created_at).toLocaleTimeString('ru-RU', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isCurrentUser && (
                              <span className="text-[10px]">
                                {message.read ? (
                                  <CheckCheck className="w-3 h-3 text-blue-500" />
                                ) : (
                                  <Check className="w-3 h-3 text-slate-400" />
                                )}
                              </span>
                            )}
                          </div>

                          {/* Message Actions */}
                          {!message.deleted && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button className="absolute -top-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-white rounded-full shadow-md border border-slate-100">
                                  <MoreVertical className="w-3 h-3 text-slate-500" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="bg-white border-slate-200">
                                <DropdownMenuItem onClick={() => setReplyingTo(message)} className="cursor-pointer">
                                  <Reply className="w-4 h-4 mr-2" />
                                  Ответить
                                </DropdownMenuItem>
                                {canEdit && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setEditingMessage(message);
                                      setEditText(message.message);
                                    }}
                                    className="cursor-pointer"
                                  >
                                    <Edit className="w-4 h-4 mr-2" />
                                    Изменить
                                  </DropdownMenuItem>
                                )}
                                {canDelete && (
                                  <>
                                    <DropdownMenuItem onClick={() => handleDeleteMessage(message.id, false)} className="cursor-pointer">
                                      <Trash2 className="w-4 h-4 mr-2" />
                                      Удалить у себя
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDeleteMessage(message.id, true)} className="cursor-pointer text-red-600">
                                      <Trash2 className="w-4 h-4 mr-2" />
                                      Удалить у всех
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input - Telegram Style */}
        <div className="p-3 bg-white border-t border-slate-100">
          {replyingTo && (
            <div className="flex items-center gap-2 mb-2 p-2 bg-slate-100 rounded-lg">
              <Reply className="w-4 h-4 text-slate-400" />
              <span className="text-sm text-slate-600 truncate flex-1">
                {replyingTo.message}
              </span>
              <button 
                onClick={() => setReplyingTo(null)}
                className="p-1 hover:bg-slate-200 rounded"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          )}
          
          <div className="flex items-center gap-2">
            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
              <Paperclip className="w-5 h-5" />
            </button>
            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
              <Smile className="w-5 h-5" />
            </button>
            
            <Input
              ref={inputRef}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Напишите сообщение..."
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              className="flex-1 bg-slate-100 border-0 rounded-full px-4 py-2 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-violet-500/20"
            />
            
            <button
              onClick={handleSendMessage}
              disabled={!messageText.trim()}
              className={`p-3 rounded-full transition-all ${
                messageText.trim() 
                  ? 'bg-violet-500 text-white hover:bg-violet-600' 
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Edit Message Dialog */}
        <Dialog open={!!editingMessage} onOpenChange={() => setEditingMessage(null)}>
          <DialogContent className="bg-white border-slate-200">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Изменить сообщение</DialogTitle>
            </DialogHeader>
            <Input
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="bg-white border-slate-200 text-slate-900"
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingMessage(null)} className="border-slate-200">
                Отмена
              </Button>
              <Button 
                onClick={handleEditMessage} 
                disabled={!editText.trim()}
                className="bg-violet-500 hover:bg-violet-600"
              >
                Сохранить
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Conversations List - Telegram Style
  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-100">
        <h2 className="text-lg font-semibold text-slate-900">Сообщения</h2>
        <Button 
          onClick={() => setShowNewDialog(true)}
          className="bg-violet-500 hover:bg-violet-600"
          size="sm"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Новый чат
        </Button>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-slate-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Поиск..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-slate-100 border-0 rounded-full text-slate-900 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1">
        <div className="divide-y divide-slate-50">
          {filteredConversations.map((conversation) => {
            const otherUser = getOtherUser(conversation);
            const unreadCount = getUnreadCount(conversation);
            const lastMessage = getLastMessage(conversation);

            return (
              <motion.div
                key={conversation.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => setSelectedConversation(conversation)}
                className="flex items-center gap-3 p-3 hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                    {otherUser?.avatar ? (
                      <img
                        src={otherUser.avatar}
                        alt={otherUser.nickname}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-white font-medium">{otherUser?.nickname[0]?.toUpperCase()}</span>
                    )}
                  </div>
                  {otherUser?.is_online && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-slate-900 truncate">{otherUser?.nickname}</h3>
                    {lastMessage && (
                      <span className="text-xs text-slate-400">
                        {new Date(lastMessage.created_at).toLocaleTimeString('ru-RU', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <p className={`text-sm truncate ${unreadCount > 0 ? 'text-slate-700 font-medium' : 'text-slate-500'}`}>
                      {lastMessage ? (
                        lastMessage.sender_id === currentUser?.id ? (
                          <>Вы: {lastMessage.message}</>
                        ) : (
                          lastMessage.message
                        )
                      ) : (
                        'Нет сообщений'
                      )}
                    </p>
                    {unreadCount > 0 && (
                      <span className="ml-2 px-2 py-0.5 bg-violet-500 text-white text-xs font-medium rounded-full">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </ScrollArea>

      {/* New Conversation Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="bg-white border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-slate-900">Новый диалог</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-600">Имя пользователя или никнейм</label>
              <Input
                value={newMessageUsername}
                onChange={(e) => setNewMessageUsername(e.target.value)}
                placeholder="Введите @username или никнейм"
                className="bg-white border-slate-200 text-slate-900"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewDialog(false)} className="border-slate-200">
              Отмена
            </Button>
            <Button 
              onClick={handleStartNewConversation} 
              disabled={!newMessageUsername.trim()}
              className="bg-violet-500 hover:bg-violet-600"
            >
              Начать диалог
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
