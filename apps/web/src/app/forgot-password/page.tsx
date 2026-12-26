'use client';

import { useState } from 'react';
import Link from 'next/link';
import { auth } from '@/lib/api';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, MailCheck, ArrowLeft } from 'lucide-react';
import { APP_LOGO_LETTER } from '@/lib/config';
import type { ApiErrorShape } from '@/lib/types';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await auth.forgotPassword(email);
      // Same answer whether or not the account exists.
      setSent(true);
    } catch (err: unknown) {
      setError(
        (err as Partial<ApiErrorShape>).status === 429
          ? 'Prea multe încercări. Așteaptă puțin și încearcă din nou.'
          : 'Nu am putut trimite cererea. Încearcă din nou.',
      );
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <MailCheck className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-2xl">Verifică-ți emailul</CardTitle>
            <CardDescription>
              Dacă există un cont pentru{' '}
              <span className="font-medium text-foreground">{email}</span>, vei primi un link de
              resetare a parolei. Linkul este valabil o oră.
            </CardDescription>
          </CardHeader>
          <CardContent>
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

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-2xl font-bold text-primary-foreground">
            {APP_LOGO_LETTER}
          </div>
          <CardTitle className="text-2xl">Resetează parola</CardTitle>
          <CardDescription>
            Scrie-ți emailul și îți trimitem un link ca să alegi o parolă nouă.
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
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nume@exemplu.ro"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Trimite linkul
            </Button>
            <Link
              href="/login"
              className={buttonVariants({ variant: 'ghost', className: 'w-full' })}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Înapoi la autentificare
            </Link>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
