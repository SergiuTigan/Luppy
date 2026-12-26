'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { APP_LOGO_LETTER } from '@/lib/config';
import type { ApiErrorShape } from '@/lib/types';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Scrie-ți numele.');
      return;
    }
    setLoading(true);
    try {
      await register({ name, email, password });
      router.push('/');
    } catch (err: unknown) {
      const { status } = err as Partial<ApiErrorShape>;
      if (status === 409) {
        setError('Există deja un cont cu acest email. Intră în cont sau resetează-ți parola.');
      } else if (status === 429) {
        setError('Prea multe încercări. Așteaptă puțin și încearcă din nou.');
      } else if (status === 400) {
        setError('Verifică emailul și parola, apoi încearcă din nou.');
      } else {
        setError('Nu am putut crea contul. Încearcă din nou.');
      }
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
          <CardTitle className="text-2xl">Creează un cont</CardTitle>
          <CardDescription>Ține fișa medicală a animalului tău într-un singur loc.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="name">Nume</Label>
              <Input
                id="name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={100}
                autoFocus
              />
            </div>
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
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Parolă</Label>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                placeholder="Cel puțin 8 caractere"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Creează contul
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Ai deja cont?{' '}
              <Link href="/login" className="text-foreground underline underline-offset-4">
                Intră în cont
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
