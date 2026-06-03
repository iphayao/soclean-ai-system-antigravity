'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div style={{ color: 'var(--text-muted)', padding: '24px' }}>
      Redirecting to SoClean dashboard...
    </div>
  );
}
