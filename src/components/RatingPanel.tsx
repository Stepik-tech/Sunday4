import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trophy, Medal, Award, Star, Crown, TrendingUp } from 'lucide-react';
import { getWeeklyRating, getUserById, useRealtimeSync } from '@/hooks/useStorage';
import type { RatingEntry, User } from '@/types';
import { getUsernameColor } from '@/types';

interface RatingPanelProps {
  currentUser: User | null;
}

export default function RatingPanel({ currentUser }: RatingPanelProps) {
  const [rating, setRating] = useState<RatingEntry[]>([]);

  const loadRating = () => {
    setRating(getWeeklyRating());
  };

  useEffect(() => {
    loadRating();
  }, []);

  useRealtimeSync((type) => {
    if (type === 'rating_updated') {
      loadRating();
    }
  });

  const getPositionIcon = (position: number) => {
    switch (position) {
      case 1:
        return <Crown className="w-6 h-6 text-amber-400" />;
      case 2:
        return <Medal className="w-6 h-6 text-slate-400" />;
      case 3:
        return <Award className="w-6 h-6 text-amber-600" />;
      default:
        return <span className="w-6 h-6 flex items-center justify-center text-slate-500 font-bold">{position}</span>;
    }
  };

  const getPositionColor = (position: number): string => {
    switch (position) {
      case 1:
        return 'from-amber-500/20 to-yellow-500/20 border-amber-500/30';
      case 2:
        return 'from-slate-400/20 to-slate-500/20 border-slate-400/30';
      case 3:
        return 'from-amber-600/20 to-orange-600/20 border-amber-600/30';
      default:
        return 'from-slate-800/50 to-slate-700/50 border-slate-700/50';
    }
  };

  const getReward = (position: number): number => {
    switch (position) {
      case 1:
        return 40;
      case 2:
        return 25;
      case 3:
        return 15;
      default:
        return 0;
    }
  };

  const topThree = rating.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
          <Trophy className="w-8 h-8 text-amber-400" />
          Таблица рейтинга
        </h2>
        <p className="text-slate-400 mt-2">Еженедельное соревнование активности</p>
      </div>

      {/* Rewards Info */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-amber-500/20 to-yellow-500/20 border-amber-500/30">
          <CardContent className="p-4 text-center">
            <Crown className="w-8 h-8 mx-auto text-amber-400 mb-2" />
            <div className="text-2xl font-bold text-white">1 место</div>
            <div className="text-amber-400 font-medium">+40 баллов</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-slate-400/20 to-slate-500/20 border-slate-400/30">
          <CardContent className="p-4 text-center">
            <Medal className="w-8 h-8 mx-auto text-slate-400 mb-2" />
            <div className="text-2xl font-bold text-white">2 место</div>
            <div className="text-slate-400 font-medium">+25 баллов</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-600/20 to-orange-600/20 border-amber-600/30">
          <CardContent className="p-4 text-center">
            <Award className="w-8 h-8 mx-auto text-amber-600 mb-2" />
            <div className="text-2xl font-bold text-white">3 место</div>
            <div className="text-amber-600 font-medium">+15 баллов</div>
          </CardContent>
        </Card>
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <div className="flex justify-center items-end gap-4 py-8">
          {/* 2nd Place */}
          {topThree[1] && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center"
            >
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-slate-400 to-slate-500 p-1 mb-2">
                <div className="w-full h-full rounded-full bg-slate-800 flex items-center justify-center">
                  {(() => {
                    const user = getUserById(topThree[1].user_id);
                    return user?.avatar ? (
                      <img src={user.avatar} alt={user.nickname} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-slate-400">2</span>
                    );
                  })()}
                </div>
              </div>
              <div className="text-white font-medium">
                {getUserById(topThree[1].user_id)?.nickname}
              </div>
              <div className="text-slate-400 text-sm">{topThree[1].points} очков</div>
              <div className="w-24 h-24 mt-2 bg-gradient-to-t from-slate-500/30 to-slate-400/30 rounded-t-lg" />
            </motion.div>
          )}

          {/* 1st Place */}
          {topThree[0] && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center -mt-8"
            >
              <Crown className="w-8 h-8 text-amber-400 mb-2" />
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 p-1 mb-2">
                <div className="w-full h-full rounded-full bg-slate-800 flex items-center justify-center">
                  {(() => {
                    const user = getUserById(topThree[0].user_id);
                    return user?.avatar ? (
                      <img src={user.avatar} alt={user.nickname} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <span className="text-3xl font-bold text-amber-400">1</span>
                    );
                  })()}
                </div>
              </div>
              <div className="text-white font-bold text-lg">
                {getUserById(topThree[0].user_id)?.nickname}
              </div>
              <div className="text-amber-400 font-medium">{topThree[0].points} очков</div>
              <div className="w-28 h-32 mt-2 bg-gradient-to-t from-amber-500/30 to-amber-400/30 rounded-t-lg" />
            </motion.div>
          )}

          {/* 3rd Place */}
          {topThree[2] && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center"
            >
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-600 to-orange-600 p-1 mb-2">
                <div className="w-full h-full rounded-full bg-slate-800 flex items-center justify-center">
                  {(() => {
                    const user = getUserById(topThree[2].user_id);
                    return user?.avatar ? (
                      <img src={user.avatar} alt={user.nickname} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-amber-600">3</span>
                    );
                  })()}
                </div>
              </div>
              <div className="text-white font-medium">
                {getUserById(topThree[2].user_id)?.nickname}
              </div>
              <div className="text-amber-600 text-sm">{topThree[2].points} очков</div>
              <div className="w-24 h-16 mt-2 bg-gradient-to-t from-orange-600/30 to-amber-600/30 rounded-t-lg" />
            </motion.div>
          )}
        </div>
      )}

      {/* Full Rating List */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-4">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-violet-400" />
            Полный рейтинг
          </h3>
          <ScrollArea className="h-64">
            <div className="space-y-2">
              {rating.length === 0 ? (
                <p className="text-slate-500 text-center py-8">Пока нет данных</p>
              ) : (
                rating.map((entry, index) => {
                  const user = getUserById(entry.user_id);
                  const position = index + 1;
                  const isCurrentUser = user?.id === currentUser?.id;

                  return (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`flex items-center gap-4 p-3 rounded-xl bg-gradient-to-r ${getPositionColor(
                        position
                      )} ${isCurrentUser ? 'ring-2 ring-violet-500' : ''}`}
                    >
                      <div className="flex-shrink-0">{getPositionIcon(position)}</div>
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center flex-shrink-0">
                        {user?.avatar ? (
                          <img src={user.avatar} alt={user.nickname} className="w-full h-full rounded-full object-cover" />
                        ) : (
                          <span className="text-white font-medium">{user?.nickname[0]?.toUpperCase()}</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className={`font-medium ${getUsernameColor(user?.lvl || 0)}`}>
                          {user?.nickname}
                          {isCurrentUser && (
                            <Badge variant="secondary" className="ml-2 bg-violet-500/20 text-violet-400">
                              Вы
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">@{user?.username}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-white">{entry.points}</div>
                        <div className="text-xs text-slate-500">очков</div>
                      </div>
                      {getReward(position) > 0 && (
                        <div className="flex items-center gap-1 text-amber-400">
                          <Star className="w-4 h-4" />
                          <span className="text-sm font-medium">+{getReward(position)}</span>
                        </div>
                      )}
                    </motion.div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Info */}
      <div className="text-center text-sm text-slate-500">
        <p>Рейтинг обновляется еженедельно</p>
        <p className="mt-1">За каждый полученный балл: +1 очко рейтинга</p>
        <p>За выговор: -30 очков | За предупреждение: -15 очков</p>
      </div>
    </div>
  );
}
