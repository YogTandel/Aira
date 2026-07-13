import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';

/** Captures `#token=` from Discord OAuth redirect and stores the session. */
export function AuthCallbackPage() {
  const { acceptToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const token = params.get('token');
    if (!token) {
      navigate('/dashboard?error=missing_token', { replace: true });
      return;
    }

    void (async () => {
      await acceptToken(token);
      navigate('/dashboard', { replace: true });
    })();
  }, [acceptToken, navigate]);

  return (
    <div className='flex min-h-svh items-center justify-center gap-2 text-muted-foreground'>
      <Loader2 className='size-5 animate-spin text-primary' />
      Signing you in…
    </div>
  );
}
