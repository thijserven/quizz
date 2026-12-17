import { Zap } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppAlert } from '@/components/AppAlert';
import { AppLogo, AuthCard, PageCenter, Subtitle } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { Input } from '../../components/Input';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export default function UserRegister() {
  const { t } = useI18n();
  const { registerUser } = useAuth();
  const { appName, allowedDomain, configStatus } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const domainHint = allowedDomain ? `@${allowedDomain}` : t('configured domain');
  // Only call registration "disabled" once the server has actually said so. While the
  // config is loading (or couldn't load) the form stays usable: the server checks the domain.
  const disabled = configStatus === 'ready' && !allowedDomain;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const err = await registerUser(email, password, username);
    setLoading(false);
    if (err) setError(t(err));
    else navigate('/u');
  }

  return (
    <PageCenter>
      <AuthCard>
        <div className="text-center mb-6">
          <AppLogo>
            {appName || (
              <span className="inline-flex items-center gap-1.5">
                <Zap className="size-4" /> Quizz
              </span>
            )}
          </AppLogo>
          <Subtitle className="mt-2">{t('Create your quiz creator account')}</Subtitle>
          {allowedDomain && (
            <p className="text-muted-foreground text-sm mt-2">
              {t('Use an email ending in {domain}', { domain: domainHint })}
            </p>
          )}
        </div>

        {error && <AppAlert variant="error">{error}</AppAlert>}

        {disabled && (
          <AppAlert variant="error" className="mb-4">
            {t('Registration is currently disabled (no allowed domain configured).')}
          </AppAlert>
        )}

        <form onSubmit={handleSubmit}>
          <Input
            id="email"
            label={t('Email')}
            type="email"
            autoComplete="email"
            placeholder={allowedDomain ? `you@${allowedDomain}` : 'you@company.com'}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={disabled}
          />
          <Input
            id="username"
            label={t('Display name')}
            type="text"
            autoComplete="username"
            placeholder={t('Your name')}
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={disabled}
          />
          <Input
            id="password"
            label={t('Password')}
            type="password"
            autoComplete="new-password"
            placeholder={t('At least 6 characters')}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={disabled}
          />
          <Button
            type="submit"
            disabled={loading || disabled}
            variant="default"
            size="lg"
            className="mt-2 w-full"
          >
            {loading ? t('Creating account…') : t('Create account')}
          </Button>
        </form>

        <p className="text-center text-muted-foreground text-sm mt-4">
          {t('Already have an account?')} <Link to="/login">{t('Sign in')}</Link>
        </p>
        <p className="text-center text-muted-foreground text-sm mt-2">
          <Link to="/play">{t('Join a game')}</Link> · <Link to="/">{t('Home')}</Link>
        </p>
      </AuthCard>
    </PageCenter>
  );
}
