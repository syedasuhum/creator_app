import { useState } from 'react';
import { AppProvider, useApp } from '@/lib/AppContext';
import { LandingPage } from '@/pages/LandingPage';
import { AuthModal } from '@/components/AuthModal';
import { Dashboard } from '@/components/Dashboard';

function AppInner() {
  const { creatorName, signOut } = useApp();
  const [authOpen, setAuthOpen] = useState(false);

  if (creatorName) {
    return <Dashboard onLogout={signOut} />;
  }

  return (
    <>
      <LandingPage onAuthClick={() => setAuthOpen(true)} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
