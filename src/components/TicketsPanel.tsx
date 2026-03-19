import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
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
  Plus,
  Search,
  MessageSquare,
  Clock,
  Send,
  Trash2,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import {
  getTickets,
  getUserById,
  createTicket,
  addTicketReply,
  closeTicket,
  deleteTicket,
  useRealtimeSync,
} from '@/hooks/useStorage';
import type { Ticket, User } from '@/types';

interface TicketsPanelProps {
  currentUser: User | null;
}

export default function TicketsPanel({ currentUser }: TicketsPanelProps) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [search, setSearch] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [newTicketTitle, setNewTicketTitle] = useState('');
  const [newTicketDescription, setNewTicketDescription] = useState('');
  const [newTicketPriority, setNewTicketPriority] = useState<Ticket['priority']>('medium');
  const [replyMessage, setReplyMessage] = useState('');
  const [closeReason, setCloseReason] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadTickets = () => {
    const allTickets = getTickets();
    // Filter tickets based on user level
    if (currentUser && currentUser.lvl >= 3) {
      setTickets(allTickets);
    } else {
      setTickets(allTickets.filter((t) => t.created_by === currentUser?.id));
    }
  };

  useEffect(() => {
    loadTickets();
  }, [currentUser]);

  useRealtimeSync((type) => {
    if (type.includes('ticket')) {
      loadTickets();
      if (selectedTicket) {
        const updated = getTickets().find((t) => t.id === selectedTicket.id);
        if (updated) setSelectedTicket(updated);
      }
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedTicket?.replies]);

  const filteredTickets = tickets.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateTicket = () => {
    if (!newTicketTitle.trim() || !newTicketDescription.trim() || !currentUser) return;

    createTicket({
      title: newTicketTitle,
      description: newTicketDescription,
      status: 'open',
      priority: newTicketPriority,
      created_by: currentUser.id,
    });

    setNewTicketTitle('');
    setNewTicketDescription('');
    setNewTicketPriority('medium');
    setShowCreateDialog(false);
    loadTickets();
  };

  const handleReply = () => {
    if (!replyMessage.trim() || !selectedTicket || !currentUser) return;

    addTicketReply(selectedTicket.id, {
      user_id: currentUser.id,
      message: replyMessage,
    });

    setReplyMessage('');
    loadTickets();
    const updated = getTickets().find((t) => t.id === selectedTicket.id);
    if (updated) setSelectedTicket(updated);
  };

  const handleCloseTicket = () => {
    if (!closeReason.trim() || !selectedTicket || !currentUser) return;

    closeTicket(selectedTicket.id, currentUser.id, closeReason);
    setCloseReason('');
    setShowCloseDialog(false);
    loadTickets();
    setSelectedTicket(null);
  };

  const handleDeleteTicket = () => {
    if (!deleteReason.trim() || !selectedTicket) return;

    deleteTicket(selectedTicket.id, deleteReason);
    setDeleteReason('');
    setShowDeleteDialog(false);
    loadTickets();
    setSelectedTicket(null);
  };

  const getStatusBadge = (status: Ticket['status']) => {
    switch (status) {
      case 'open':
        return (
          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-0">
            Открыт
          </Badge>
        );
      case 'in_progress':
        return (
          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 border-0">
            В работе
          </Badge>
        );
      case 'closed':
        return (
          <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-200 border-0">
            Закрыт
          </Badge>
        );
    }
  };

  const getPriorityBadge = (priority: Ticket['priority']) => {
    switch (priority) {
      case 'high':
        return (
          <Badge className="bg-red-100 text-red-700 hover:bg-red-200 border-0 text-xs">
            Высокий
          </Badge>
        );
      case 'medium':
        return (
          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 border-0 text-xs">
            Средний
          </Badge>
        );
      case 'low':
        return (
          <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-200 border-0 text-xs">
            Низкий
          </Badge>
        );
    }
  };

  if (selectedTicket) {
    const creator = getUserById(selectedTicket.created_by);
    const canReply = currentUser && (currentUser.lvl >= 3 || currentUser.id === selectedTicket.created_by);
    const canClose = currentUser && (currentUser.lvl >= 3 || currentUser.id === selectedTicket.created_by);
    const canDelete = currentUser && (currentUser.lvl >= 5 || currentUser.id === selectedTicket.created_by);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button 
            variant="ghost" 
            onClick={() => setSelectedTicket(null)} 
            className="text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Назад к списку
          </Button>
          <div className="flex gap-2">
            {canClose && selectedTicket.status !== 'closed' && (
              <Button 
                variant="outline" 
                onClick={() => setShowCloseDialog(true)}
                className="border-slate-200 hover:bg-slate-50"
              >
                <Lock className="w-4 h-4 mr-2" />
                Закрыть
              </Button>
            )}
            {canDelete && (
              <Button 
                variant="destructive" 
                onClick={() => setShowDeleteDialog(true)}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Удалить
              </Button>
            )}
          </div>
        </div>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedTicket.title}</h2>
                <div className="flex items-center gap-2 mt-2">
                  {getStatusBadge(selectedTicket.status)}
                  {getPriorityBadge(selectedTicket.priority)}
                </div>
              </div>
              <div className="text-right text-sm text-slate-500">
                <div>Создан: {new Date(selectedTicket.created_at).toLocaleString('ru-RU')}</div>
                <div>Создатель: {creator?.nickname || 'Неизвестно'}</div>
              </div>
            </div>
            <p className="text-slate-700 whitespace-pre-wrap bg-slate-50 p-4 rounded-xl">{selectedTicket.description}</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Переписка</h3>
            <ScrollArea className="h-64 mb-4">
              <div className="space-y-4">
                {selectedTicket.replies.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">Нет ответов</p>
                ) : (
                  selectedTicket.replies.map((reply) => {
                    const replyUser = getUserById(reply.user_id);
                    const isCurrentUser = reply.user_id === currentUser?.id;
                    return (
                      <div
                        key={reply.id}
                        className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] p-4 rounded-2xl ${
                            isCurrentUser
                              ? 'bg-violet-100 text-slate-800 rounded-br-md'
                              : 'bg-slate-100 text-slate-800 rounded-bl-md'
                          }`}
                        >
                          <div className="text-xs text-slate-500 mb-1">
                            {replyUser?.nickname || 'Неизвестно'} •{' '}
                            {new Date(reply.created_at).toLocaleString('ru-RU')}
                          </div>
                          <p className="text-sm">{reply.message}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {canReply && selectedTicket.status !== 'closed' && (
              <div className="flex gap-2">
                <Input
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Напишите ответ..."
                  onKeyDown={(e) => e.key === 'Enter' && handleReply()}
                  className="bg-slate-100 border-0 rounded-full px-4"
                />
                <Button 
                  onClick={handleReply} 
                  disabled={!replyMessage.trim()}
                  className="bg-violet-500 hover:bg-violet-600 rounded-full px-4"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Close Dialog */}
        <Dialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
          <DialogContent className="bg-white border-slate-200">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Закрытие тикета</DialogTitle>
              <DialogDescription className="text-slate-500">
                Укажите причину закрытия
              </DialogDescription>
            </DialogHeader>
            <Textarea
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
              placeholder="Введите причину закрытия..."
              className="bg-white border-slate-200 text-slate-900"
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCloseDialog(false)} className="border-slate-200">
                Отмена
              </Button>
              <Button 
                onClick={handleCloseTicket} 
                disabled={!closeReason.trim()}
                className="bg-violet-500 hover:bg-violet-600"
              >
                Закрыть тикет
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent className="bg-white border-slate-200">
            <DialogHeader>
              <DialogTitle className="text-red-600">Удаление тикета</DialogTitle>
              <DialogDescription className="text-slate-500">
                Укажите причину удаления. Это действие нельзя отменить.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Введите причину удаления..."
              className="bg-white border-slate-200 text-slate-900"
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDeleteDialog(false)} className="border-slate-200">
                Отмена
              </Button>
              <Button variant="destructive" onClick={handleDeleteTicket} disabled={!deleteReason.trim()}>
                Удалить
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
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Поиск тикетов..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-white border-slate-200 text-slate-900"
          />
        </div>
        <Button 
          onClick={() => setShowCreateDialog(true)}
          className="bg-violet-500 hover:bg-violet-600"
        >
          <Plus className="w-4 h-4 mr-2" />
          Создать тикет
        </Button>
      </div>

      <div className="grid gap-3">
        {filteredTickets.map((ticket) => {
          const creator = getUserById(ticket.created_by);
          return (
            <motion.div
              key={ticket.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              onClick={() => setSelectedTicket(ticket)}
              className="p-4 rounded-xl bg-white border border-slate-200 hover:border-violet-300 cursor-pointer transition-all hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-slate-900">{ticket.title}</h3>
                    {getStatusBadge(ticket.status)}
                    {getPriorityBadge(ticket.priority)}
                  </div>
                  <p className="text-sm text-slate-600 line-clamp-2">{ticket.description}</p>
                  <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(ticket.created_at).toLocaleDateString('ru-RU')}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      {ticket.replies.length} ответов
                    </span>
                    <span>Создатель: {creator?.nickname || 'Неизвестно'}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="bg-white border-slate-200 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-slate-900">Создание тикета</DialogTitle>
            <DialogDescription className="text-slate-500">
              Опишите вашу проблему
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-600 font-medium">Заголовок</label>
              <Input
                value={newTicketTitle}
                onChange={(e) => setNewTicketTitle(e.target.value)}
                placeholder="Краткое описание проблемы"
                className="bg-white border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="text-sm text-slate-600 font-medium">Приоритет</label>
              <div className="flex gap-2 mt-1">
                {(['low', 'medium', 'high'] as const).map((p) => (
                  <Button
                    key={p}
                    variant={newTicketPriority === p ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setNewTicketPriority(p)}
                    className={newTicketPriority === p ? 'bg-violet-500 hover:bg-violet-600' : 'border-slate-200'}
                  >
                    {p === 'low' && 'Низкий'}
                    {p === 'medium' && 'Средний'}
                    {p === 'high' && 'Высокий'}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm text-slate-600 font-medium">Описание</label>
              <Textarea
                value={newTicketDescription}
                onChange={(e) => setNewTicketDescription(e.target.value)}
                placeholder="Подробно опишите вашу проблему..."
                rows={4}
                className="bg-white border-slate-200 text-slate-900"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)} className="border-slate-200">
              Отмена
            </Button>
            <Button
              onClick={handleCreateTicket}
              disabled={!newTicketTitle.trim() || !newTicketDescription.trim()}
              className="bg-violet-500 hover:bg-violet-600"
            >
              Создать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
