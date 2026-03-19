import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Shield,
  User as UserIcon,
  Lock,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
} from 'lucide-react';
import {
  getUserByVkId,
  getUserByUsername,
  saveUser,
  createSession,
  hashPassword,
  initDatabase,
  generateId,
} from '@/hooks/useStorage';
import type { User } from '@/types';
import { OWNER_VK_IDS, ALL_PERMISSIONS } from '@/types';

interface AuthPanelProps {
  onLogin: () => void;
}

type AuthStep = 'vk-check' | 'register' | 'login' | 'success';

// VK API для проверки ID
const VK_API_TOKEN = 'vk1.a.-uC9kQ5zX8vB2nM4pL7jH3gF6dS9aQ2wE5rT8yU1iO4pL7kJ0hG3fD6sA9vB2cE5xZ8vB1nM4';

export default function AuthPanel({ onLogin }: AuthPanelProps) {
  const [step, setStep] = useState<AuthStep>('vk-check');
  const [vkId, setVkId] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [welcomeName, setWelcomeName] = useState('');
  const [typedText, setTypedText] = useState('');
  const [vkUserInfo, setVkUserInfo] = useState<{first_name?: string; last_name?: string; photo_100?: string} | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    initDatabase();
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (welcomeName && step === 'success') {
      const fullText = `Добро пожаловать, ${welcomeName}!`;
      let index = 0;
      setTypedText('');
      const timer = setInterval(() => {
        if (index < fullText.length) {
          setTypedText(fullText.slice(0, index + 1));
          index++;
        } else {
          clearInterval(timer);
        }
      }, 50);
      return () => clearInterval(timer);
    }
  }, [welcomeName, step]);

  // Проверка VK ID через API
  const checkVkId = async (vkIdNum: number): Promise<{exists: boolean; info?: any}> => {
    try {
      // Используем VK API для проверки пользователя
      const response = await fetch(`https://api.vk.com/method/users.get?user_ids=${vkIdNum}&fields=photo_100,first_name,last_name&v=5.199&access_token=${VK_API_TOKEN}`);
      const data = await response.json();
      
      if (data.response && data.response.length > 0 && data.response[0].id) {
        return { exists: true, info: data.response[0] };
      }
      return { exists: false };
    } catch (err) {
      // Если API недоступен, проверяем по базе данных
      const existingUser = getUserByVkId(vkIdNum);
      return { exists: !!existingUser };
    }
  };

  const handleVkCheck = async () => {
    setError('');
    setLoading(true);

    const vkIdNum = parseInt(vkId.trim());
    if (isNaN(vkIdNum) || vkIdNum <= 0) {
      setError('Введите корректный VK ID (число)');
      setLoading(false);
      return;
    }

    // Проверяем VK ID через API
    const checkResult = await checkVkId(vkIdNum);
    
    if (!checkResult.exists) {
      setError('Такого VK ID не существует в ВКонтакте');
      setLoading(false);
      return;
    }

    // Сохраняем информацию о пользователе ВК
    if (checkResult.info) {
      setVkUserInfo(checkResult.info);
    }

    // Check if VK ID exists in our database
    const existingUser = getUserByVkId(vkIdNum);
    
    if (existingUser) {
      // User exists, go to login
      setLoginUsername(existingUser.username);
      setStep('login');
    } else {
      // New VK ID, go to registration
      setStep('register');
    }

    setLoading(false);
  };

  const handleRegister = async () => {
    setError('');
    setLoading(true);

    // Validation
    if (username.trim().length < 3) {
      setError('Логин должен быть не менее 3 символов');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Пароль должен быть не менее 6 символов');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      setLoading(false);
      return;
    }

    // Check if username exists
    const existingUser = getUserByUsername(username);
    if (existingUser) {
      setError('Этот логин уже занят');
      setLoading(false);
      return;
    }

    const vkIdNum = parseInt(vkId);
    
    // Check if owner
    const isOwner = OWNER_VK_IDS.includes(vkIdNum);

    // Create new user
    const newUser: User = {
      id: generateId(),
      vk_id: vkIdNum,
      username: username.trim(),
      password_hash: hashPassword(password),
      nickname: vkUserInfo?.first_name || username.trim(),
      avatar: vkUserInfo?.photo_100 || undefined,
      lvl: isOwner ? 10 : 0,
      balls: 0,
      vigs: 0,
      warns: 0,
      role: isOwner ? 'Владелец' : 'Пользователь',
      is_online: true,
      last_seen: new Date().toISOString(),
      created_at: new Date().toISOString(),
      permissions: isOwner ? ALL_PERMISSIONS : [],
      is_banned: false,
      ghost_mode: false,
      pm_closed: false,
    };

    saveUser(newUser);
    createSession(newUser.id);
    
    setWelcomeName(newUser.nickname);
    setStep('success');

    setTimeout(() => {
      onLogin();
    }, 2000);

    setLoading(false);
  };

  const handleLogin = () => {
    setError('');
    setLoading(true);

    const user = getUserByUsername(loginUsername);
    if (!user) {
      setError('Пользователь не найден');
      setLoading(false);
      return;
    }

    if (user.password_hash !== hashPassword(loginPassword)) {
      setError('Неверный пароль');
      setLoading(false);
      return;
    }

    if (user.is_banned) {
      const banUntil = user.ban_until ? new Date(user.ban_until) : null;
      if (banUntil && banUntil > new Date()) {
        setError(`Аккаунт заблокирован до ${banUntil.toLocaleDateString('ru-RU')}. Причина: ${user.ban_reason}`);
        setLoading(false);
        return;
      } else {
        // Ban expired
        user.is_banned = false;
        user.ban_reason = undefined;
        user.ban_until = undefined;
      }
    }

    // Verify VK ID matches
    const vkIdNum = parseInt(vkId);
    if (user.vk_id !== vkIdNum) {
      setError('Этот логин привязан к другому VK ID');
      setLoading(false);
      return;
    }

    createSession(user.id);
    setWelcomeName(user.nickname);
    setStep('success');

    setTimeout(() => {
      onLogin();
    }, 2000);

    setLoading(false);
  };

  const handleBack = () => {
    setError('');
    setStep('vk-check');
    setVkId('');
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setLoginUsername('');
    setLoginPassword('');
    setVkUserInfo(null);
  };

  const renderVkCheckStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      <div className="text-center space-y-3">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="w-24 h-24 mx-auto bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 rounded-3xl flex items-center justify-center mb-6 shadow-2xl shadow-violet-500/30"
        >
          <Shield className="w-12 h-12 text-white" />
        </motion.div>
        <motion.h2 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl font-bold bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 bg-clip-text text-transparent"
        >
          Добро пожаловать
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-[var(--text-secondary)]"
        >
          Введите ваш VK ID для продолжения
        </motion.p>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="space-y-4"
      >
        <div className="relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-xl blur opacity-20 group-hover:opacity-30 transition-opacity" />
          <div className="relative flex items-center">
            <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-violet-400 transition-colors" />
            <Input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              placeholder="Ваш VK ID (например: 123456789)"
              value={vkId}
              onChange={(e) => setVkId(e.target.value.replace(/\D/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && handleVkCheck()}
              className="pl-12 h-14 bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 rounded-xl text-lg"
            />
          </div>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Alert variant="destructive" className="bg-red-500/10 border-red-500/30 rounded-xl dark:bg-red-500/20">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <AlertDescription className="text-red-600 dark:text-red-400">{error}</AlertDescription>
            </Alert>
          </motion.div>
        )}

        <Button
          onClick={handleVkCheck}
          disabled={loading || !vkId.trim()}
          className="w-full h-14 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 hover:from-violet-600 hover:via-purple-600 hover:to-fuchsia-600 text-white font-semibold text-lg rounded-xl shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-all disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <>
              Продолжить
              <ArrowRight className="w-5 h-5 ml-2" />
            </>
          )}
        </Button>
      </motion.div>

      <motion.p 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="text-center text-sm text-slate-500"
      >
        Нажимая "Продолжить", вы соглашаетесь с правилами использования
      </motion.p>
    </motion.div>
  );

  const renderRegisterStep = () => (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="space-y-5"
    >
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
        >
          <ArrowLeft className="w-5 h-5 mr-1" />
          Назад
        </Button>
      </div>

      <div className="text-center space-y-2">
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-16 h-16 mx-auto bg-gradient-to-br from-emerald-500 to-green-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/30"
        >
          <Sparkles className="w-8 h-8 text-white" />
        </motion.div>
        <h2 className="text-2xl font-bold text-[var(--text-primary)]">Создание аккаунта</h2>
        <p className="text-[var(--text-secondary)]">Заполните данные для регистрации</p>
        {vkUserInfo && (
          <div className="flex items-center justify-center gap-3 mt-3 p-3 bg-[var(--bg-tertiary)] rounded-xl">
            {vkUserInfo.photo_100 && (
              <img src={vkUserInfo.photo_100} alt="VK Avatar" className="w-10 h-10 rounded-full" />
            )}
            <span className="text-[var(--text-secondary)]">
              {vkUserInfo.first_name} {vkUserInfo.last_name}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="relative">
          <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-tertiary)]" />
          <Input
            placeholder="Придумайте логин"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="pl-12 h-12 bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-tertiary)]" />
          <Input
            type={showPassword ? 'text' : 'password'}
            placeholder="Придумайте пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pl-12 pr-12 h-12 bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors"
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>

        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-tertiary)]" />
          <Input
            type={showPassword ? 'text' : 'password'}
            placeholder="Подтвердите пароль"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="pl-12 h-12 bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        {error && (
          <Alert variant="destructive" className="bg-red-500/10 border-red-500/30 rounded-xl dark:bg-red-500/20">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <AlertDescription className="text-red-600 dark:text-red-400">{error}</AlertDescription>
          </Alert>
        )}

        <Button
          onClick={handleRegister}
          disabled={loading || !username.trim() || !password || !confirmPassword}
          className="w-full h-12 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/25"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            'Создать аккаунт'
          )}
        </Button>
      </div>
    </motion.div>
  );

  const renderLoginStep = () => (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="space-y-5"
    >
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
        >
          <ArrowLeft className="w-5 h-5 mr-1" />
          Назад
        </Button>
      </div>

      <div className="text-center space-y-2">
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-16 h-16 mx-auto bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-blue-500/30"
        >
          <Lock className="w-8 h-8 text-white" />
        </motion.div>
        <h2 className="text-2xl font-bold text-[var(--text-primary)]">Вход в аккаунт</h2>
        <p className="text-[var(--text-secondary)]">Введите данные для входа</p>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-tertiary)]" />
          <Input
            placeholder="Ваш логин"
            value={loginUsername}
            onChange={(e) => setLoginUsername(e.target.value)}
            className="pl-12 h-12 bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-tertiary)]" />
          <Input
            type={showLoginPassword ? 'text' : 'password'}
            placeholder="Ваш пароль"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            className="pl-12 pr-12 h-12 bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
          <button
            type="button"
            onClick={() => setShowLoginPassword(!showLoginPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors"
          >
            {showLoginPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>

        {error && (
          <Alert variant="destructive" className="bg-red-500/10 border-red-500/30 rounded-xl dark:bg-red-500/20">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <AlertDescription className="text-red-600 dark:text-red-400">{error}</AlertDescription>
          </Alert>
        )}

        <Button
          onClick={handleLogin}
          disabled={loading || !loginUsername.trim() || !loginPassword}
          className="w-full h-12 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            'Войти'
          )}
        </Button>
      </div>
    </motion.div>
  );

  const renderSuccessStep = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center space-y-6 py-8"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="w-24 h-24 mx-auto bg-gradient-to-br from-emerald-500 to-green-500 rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/40"
      >
        <CheckCircle className="w-12 h-12 text-white" />
      </motion.div>

      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-[var(--text-primary)] h-16">
          {typedText}
          <span className="animate-pulse text-violet-500">|</span>
        </h2>
        <p className="text-[var(--text-secondary)]">Перенаправляем вас в приложение...</p>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-primary)]">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl animate-pulse dark:bg-violet-500/20" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-500/10 rounded-full blur-3xl animate-pulse dark:bg-fuchsia-500/20" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-3xl dark:bg-purple-500/10" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="relative w-full max-w-md bg-[var(--bg-card)] backdrop-blur-xl border-[var(--border-color)] shadow-2xl rounded-2xl overflow-hidden">
          {/* Gradient border effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-violet-500/20 via-purple-500/20 to-fuchsia-500/20 opacity-50 dark:opacity-30" />
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500" />
          
          <CardContent className="relative p-8">
            <AnimatePresence mode="wait">
              {step === 'vk-check' && renderVkCheckStep()}
              {step === 'register' && renderRegisterStep()}
              {step === 'login' && renderLoginStep()}
              {step === 'success' && renderSuccessStep()}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-center">
        <p className="text-[var(--text-tertiary)] text-sm">Sunday App 2026 Edition</p>
      </div>
    </div>
  );
}
