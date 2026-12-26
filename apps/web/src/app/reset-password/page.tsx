'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { auth } from '@/lib/api';
import { Button, buttonVariants } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, ArrowLeft } from 'lucide-react';
import { APP_LOGO_LETTER } from '@/lib/config';
import type { ApiErrorShape } from '@/lib/types';

type LinkCheck = 'checking' | 'valid' | 'invalid' | 'expired' | 'used' | 'unavailable';

const LINK_PROBLEMS: Record<
  Exclude<LinkCheck, 'checking' | 'valid'>,
  { title: string; description: string }
> = {
  invalid: {
    title: 'Link invalid',
    description: 'Deschide din nou linkul din email sau cere unul nou.',
  },
  expired: {
    title: 'Link expirat',
    description: 'Linkul a fost valabil o oră. Cere unul nou ca să îți resetezi parola.',
  },
  used: {
    title: 'Link deja folosit',
    description: 'Dacă ți-ai schimbat deja parola, intră în cont. Altfel, cere un link nou.',
  },
  unavailable: {
    title: 'Nu am putut verifica linkul',
    description: 'Așteaptă puțin, apoi deschide din nou linkul din email.',
  },
};

export default function ResetPasswordPage() {
  // The token arrives in the URL fragment, which is never sent to a server.
  const [token, setToken] = useState('');
  const [linkCheck, setLinkCheck] = useState<LinkCheck>('checking');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let ignore = false;
    const fromLink = new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
    const check: Promise<LinkCheck> = fromLink
      ? auth
          .resetStatus(fromLink)
          .then((status) => (status.valid ? 'valid' : (status.reason ?? 'invalid')))
          .catch(() => 'unavailable')
      : Promise.resolve('invalid');
    check.then((result) => {
      if (ignore) return;
      // Drop the token from the address bar, history and analytics URLs.
      window.history.replaceState(null, '', window.location.pathname);
      setToken(fromLink);
      setLinkCheck(result);
    });
    return () => {
      ignore = true;
    };
  }, []);

  if (linkCheck === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (linkCheck !== 'valid') {
    return <StatusCard {...LINK_PROBLEMS[linkCheck]} />;
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-2xl">Parola a fost schimbată</CardTitle>
            <CardDescription>Te ducem la pagina de autentificare...</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Parola trebuie să aibă cel puțin 8 caractere.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Parolele nu coincid.');
      return;
    }

    setLoading(true);
    try {
      await auth.resetPassword(token, password);
      setSuccess(true);
      setTimeout(() => {
        window.location.href = '/login';
      }, 1500);
    } catch (err: unknown) {
      const { status, message } = err as Partial<ApiErrorShape>;
      setError(
        (status === 400 || status === 429) && message
          ? message
          : 'Nu am putut schimba parola. Încearcă din nou.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-2xl font-bold text-primary-foreground">
            {APP_LOGO_LETTER}
          </div>
          <CardTitle className="text-2xl">Alege o parolă nouă</CardTitle>
          <CardDescription>
            După schimbare vei fi deconectat de pe toate dispozitivele.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="password">Parolă nouă</Label>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                placeholder="Cel puțin 8 caractere"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Repetă parola nouă</Label>
              <PasswordInput
                id="confirmPassword"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Schimbă parola
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function StatusCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Link href="/forgot-password" className={buttonVariants({ className: 'w-full' })}>
            Cere un link nou
          </Link>
          <Link
            href="/login"
            className={buttonVariants({ variant: 'outline', className: 'w-full' })}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Înapoi la autentificare
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
