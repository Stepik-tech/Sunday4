import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  Plus,
  Search,
  Users,
  Settings,
  MoreVertical,
  Send,
  Edit,
  Trash2,
  Pin,
  X,
  Reply,
  Copy,
} from 'lucide-react';
import {
  getUserGroups,
  getGroupMembersByGroupId,
  getGroupMessagesByGroupId,
  getUserById,
  createGroup,
  updateGroup,
  deleteGroup,
  removeGroupMember,
  updateGroupMemberRole,
  createGroupMessage,
  editGroupMessage,
  deleteGroupMessage,
  useRealtimeSync,
} from '@/hooks/useStorage';
import type { Group, GroupMessage, User, GroupMember } from '@/types';

interface GroupsPanelProps {
  currentUser: User | null;
}

export default function GroupsPanel({ currentUser }: GroupsPanelProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [messageText, setMessageText] = useState('');
  const [replyingTo, setReplyingTo] = useState<GroupMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<GroupMessage | null>(null);
  const [editText, setEditText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadGroups = () => {
    if (currentUser) {
      setGroups(getUserGroups(currentUser.id));
    }
  };

  const loadGroupData = () => {
    if (selectedGroup) {
      setMessages(getGroupMessagesByGroupId(selectedGroup.id));
      setMembers(getGroupMembersByGroupId(selectedGroup.id));
    }
  };

  useEffect(() => {
    loadGroups();
  }, [currentUser]);

  useEffect(() => {
    loadGroupData();
  }, [selectedGroup]);

  useRealtimeSync((type, data) => {
    if (type === 'groups_updated') {
      loadGroups();
    }
    if (type === 'group_messages_updated' && data?.groupId === selectedGroup?.id) {
      loadGroupData();
    }
    if (type === 'group_members_updated' && data?.groupId === selectedGroup?.id) {
      loadGroupData();
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleCreateGroup = () => {
    if (!newGroupName.trim() || !currentUser) return;

    createGroup({
      name: newGroupName,
      description: newGroupDescription || undefined,
      created_by: currentUser.id,
    });

    setNewGroupName('');
    setNewGroupDescription('');
    setShowCreateDialog(false);
    loadGroups();
  };

  const handleSendMessage = () => {
    if (!messageText.trim() || !selectedGroup || !currentUser) return;

    createGroupMessage({
      group_id: selectedGroup.id,
      user_id: currentUser.id,
      message: messageText,
      reply_to: replyingTo?.id,
    });

    setMessageText('');
    setReplyingTo(null);
    loadGroupData();
  };

  const handleEditMessage = () => {
    if (!editText.trim() || !editingMessage) return;

    editGroupMessage(editingMessage.id, editText);
    setEditingMessage(null);
    setEditText('');
    loadGroupData();
  };

  const handleDeleteMessage = (messageId: number, forAll: boolean = false) => {
    deleteGroupMessage(messageId, forAll);
    loadGroupData();
  };

  const handleDeleteGroup = () => {
    if (!selectedGroup) return;
    deleteGroup(selectedGroup.id);
    setSelectedGroup(null);
    loadGroups();
  };

  const handlePinMessage = (message: GroupMessage) => {
    if (!selectedGroup) return;
    updateGroup({
      ...selectedGroup,
      pinned_message: message,
    });
    loadGroupData();
  };

  const handleUnpinMessage = () => {
    if (!selectedGroup) return;
    updateGroup({
      ...selectedGroup,
      pinned_message: undefined,
    });
    loadGroupData();
  };

  const getUserRole = (userId: number): string => {
    const member = members.find((m) => m.user_id === userId);
    if (member?.role === 'owner') return 'Владелец';
    if (member?.role === 'admin') return 'Админ';
    return 'Участник';
  };

  const isOwner = (userId: number): boolean => {
    return members.some((m) => m.user_id === userId && m.role === 'owner');
  };

  const isAdmin = (userId: number): boolean => {
    return members.some((m) => m.user_id === userId && (m.role === 'admin' || m.role === 'owner'));
  };

  const filteredGroups = groups.filter(
    (g) =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      (g.description && g.description.toLowerCase().includes(search.toLowerCase()))
  );

  if (selectedGroup) {
    return (
      <div className="flex flex-col h-[calc(100vh-120px)]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-slate-800/50 border-b border-slate-700 rounded-t-xl">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setSelectedGroup(null)}>
              <X className="w-4 h-4" />
            </Button>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
              {selectedGroup.avatar ? (
                <img src={selectedGroup.avatar} alt={selectedGroup.name} className="w-full h-full rounded-xl object-cover" />
              ) : (
                <span className="text-white font-medium">{selectedGroup.name[0]?.toUpperCase()}</span>
              )}
            </div>
            <div>
              <h3 className="font-semibold text-white">{selectedGroup.name}</h3>
              <p className="text-xs text-slate-500">{members.length} участников</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowMembersDialog(true)}>
              <Users className="w-4 h-4" />
            </Button>
            {isAdmin(currentUser?.id || 0) && (
              <Button variant="ghost" size="sm" onClick={() => setShowSettingsDialog(true)}>
                <Settings className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Pinned Message */}
        {selectedGroup.pinned_message && (
          <div className="p-3 bg-amber-500/10 border-b border-amber-500/20">
            <div className="flex items-start gap-2">
              <Pin className="w-4 h-4 text-amber-400 mt-0.5" />
              <div className="flex-1">
                <div className="text-xs text-amber-400 mb-1">Закрепленное сообщение</div>
                <p className="text-sm text-slate-300">{selectedGroup.pinned_message.message}</p>
              </div>
              {isAdmin(currentUser?.id || 0) && (
                <Button variant="ghost" size="sm" onClick={handleUnpinMessage}>
                  <X className="w-3 h-3" />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Messages */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.map((message) => {
              const sender = getUserById(message.user_id);
              const isCurrentUser = message.user_id === currentUser?.id;
              const canEdit = isCurrentUser && !message.deleted;
              const canDelete = (isCurrentUser || isAdmin(currentUser?.id || 0)) && !message.deleted;
              const canPin = isAdmin(currentUser?.id || 0) && !message.deleted;

              if (message.deleted && !isCurrentUser) return null;

              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%] ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                    {!isCurrentUser && (
                      <div className="text-xs text-slate-500 mb-1">{sender?.nickname}</div>
                    )}
                    <div
                      className={`relative group p-3 rounded-xl ${
                        isCurrentUser
                          ? 'bg-violet-500/20 text-white'
                          : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {message.reply_to && (
                        <div className="text-xs text-slate-500 mb-2 pb-2 border-b border-slate-600">
                          Ответ на сообщение
                        </div>
                      )}
                      {message.deleted ? (
                        <span className="italic text-slate-500">Сообщение удалено</span>
                      ) : (
                        <p>{message.message}</p>
                      )}
                      {message.edited_at && (
                        <span className="text-xs text-slate-500 ml-2">(изменено)</span>
                      )}

                      {/* Message Actions */}
                      {!message.deleted && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <MoreVertical className="w-3 h-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-slate-800 border-slate-700">
                            <DropdownMenuItem onClick={() => setReplyingTo(message)}>
                              <Reply className="w-4 h-4 mr-2" />
                              Ответить
                            </DropdownMenuItem>
                            {canEdit && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setEditingMessage(message);
                                  setEditText(message.message);
                                }}
                              >
                                <Edit className="w-4 h-4 mr-2" />
                                Изменить
                              </DropdownMenuItem>
                            )}
                            {canPin && (
                              <DropdownMenuItem onClick={() => handlePinMessage(message)}>
                                <Pin className="w-4 h-4 mr-2" />
                                Закрепить
                              </DropdownMenuItem>
                            )}
                            {canDelete && (
                              <>
                                <DropdownMenuItem onClick={() => handleDeleteMessage(message.id, false)}>
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Удалить у себя
                                </DropdownMenuItem>
                                {(isCurrentUser || isAdmin(currentUser?.id || 0)) && (
                                  <DropdownMenuItem onClick={() => handleDeleteMessage(message.id, true)}>
                                    <Trash2 className="w-4 h-4 mr-2 text-red-400" />
                                    <span className="text-red-400">Удалить у всех</span>
                                  </DropdownMenuItem>
                                )}
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {new Date(message.created_at).toLocaleTimeString('ru-RU', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </motion.div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="p-4 bg-slate-800/50 border-t border-slate-700 rounded-b-xl">
          {replyingTo && (
            <div className="flex items-center gap-2 mb-2 p-2 bg-slate-700/50 rounded-lg">
              <Reply className="w-4 h-4 text-slate-400" />
              <span className="text-sm text-slate-400 truncate flex-1">
                Ответ: {replyingTo.message}
              </span>
              <Button variant="ghost" size="sm" onClick={() => setReplyingTo(null)}>
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}
          <div className="flex gap-2">
            <Input
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Напишите сообщение..."
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              className="bg-slate-800 border-slate-700 text-white"
            />
            <Button onClick={handleSendMessage} disabled={!messageText.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Settings Dialog */}
        <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
          <DialogContent className="bg-slate-900 border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-white">Настройки группы</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-400">Название</label>
                <Input
                  value={selectedGroup.name}
                  onChange={(e) => updateGroup({ ...selectedGroup, name: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="text-sm text-slate-400">Описание</label>
                <Textarea
                  value={selectedGroup.description || ''}
                  onChange={(e) => updateGroup({ ...selectedGroup, description: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="text-sm text-slate-400">Ссылка для приглашения</label>
                <div className="flex gap-2">
                  <Input
                    value={`${window.location.origin}/groups/join/${selectedGroup.invite_link}`}
                    readOnly
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                  <Button
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/groups/join/${selectedGroup.invite_link}`);
                    }}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSettingsDialog(false)}>
                Закрыть
              </Button>
              {isOwner(currentUser?.id || 0) && (
                <Button variant="destructive" onClick={handleDeleteGroup}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Удалить группу
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Members Dialog */}
        <Dialog open={showMembersDialog} onOpenChange={setShowMembersDialog}>
          <DialogContent className="bg-slate-900 border-slate-800 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-white">Участники группы</DialogTitle>
            </DialogHeader>
            <ScrollArea className="h-64">
              <div className="space-y-2">
                {members.map((member) => {
                  const memberUser = getUserById(member.user_id);
                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-800"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                          <span className="text-white text-sm">{memberUser?.nickname[0]?.toUpperCase()}</span>
                        </div>
                        <div>
                          <div className="text-white text-sm">{memberUser?.nickname}</div>
                          <div className="text-xs text-slate-500">{getUserRole(member.user_id)}</div>
                        </div>
                      </div>
                      {isAdmin(currentUser?.id || 0) && member.user_id !== currentUser?.id && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-slate-800 border-slate-700">
                            {isOwner(currentUser?.id || 0) && member.role !== 'owner' && (
                              <DropdownMenuItem
                                onClick={() =>
                                  updateGroupMemberRole(
                                    selectedGroup.id,
                                    member.user_id,
                                    member.role === 'admin' ? 'member' : 'admin'
                                  )
                                }
                              >
                                {member.role === 'admin' ? 'Снять админа' : 'Сделать админом'}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => removeGroupMember(selectedGroup.id, member.user_id)}
                              className="text-red-400"
                            >
                              Исключить
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Edit Message Dialog */}
        <Dialog open={!!editingMessage} onOpenChange={() => setEditingMessage(null)}>
          <DialogContent className="bg-slate-900 border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-white">Изменить сообщение</DialogTitle>
            </DialogHeader>
            <Textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="bg-slate-800 border-slate-700 text-white"
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingMessage(null)}>
                Отмена
              </Button>
              <Button onClick={handleEditMessage} disabled={!editText.trim()}>
                Сохранить
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <Input
            placeholder="Поиск групп..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-slate-800/50 border-slate-700 text-white"
          />
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Создать группу
        </Button>
      </div>

      <div className="grid gap-3">
        {filteredGroups.map((group) => {
          const memberCount = getGroupMembersByGroupId(group.id).length;
          return (
            <motion.div
              key={group.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              onClick={() => setSelectedGroup(group)}
              className="flex items-center gap-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 hover:border-slate-600 cursor-pointer transition-all"
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center flex-shrink-0">
                {group.avatar ? (
                  <img src={group.avatar} alt={group.name} className="w-full h-full rounded-xl object-cover" />
                ) : (
                  <span className="text-white font-medium text-xl">{group.name[0]?.toUpperCase()}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-white truncate">{group.name}</h3>
                {group.description && (
                  <p className="text-sm text-slate-500 line-clamp-1">{group.description}</p>
                )}
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                  <Users className="w-3 h-3" />
                  {memberCount} участников
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Создание группы</DialogTitle>
            <DialogDescription className="text-slate-400">
              Введите название и описание группы
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Название</label>
              <Input
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Название группы"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400">Описание (необязательно)</label>
              <Textarea
                value={newGroupDescription}
                onChange={(e) => setNewGroupDescription(e.target.value)}
                placeholder="Описание группы"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Отмена
            </Button>
            <Button onClick={handleCreateGroup} disabled={!newGroupName.trim()}>
              Создать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
