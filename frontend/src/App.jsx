import { useEffect } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Servizi from './components/Servizi';
import { Proprieta, ChiSiamo, Consulenze, FAQ, Contatti } from './components/Sections';
import Footer from './components/Footer';
import './App.css';

function App() {
  useEffect(() => {
    // Smooth scroll behavior
    document.documentElement.style.scrollBehavior = 'smooth';

    // Handle hash navigation on page load
    if (window.location.hash) {
      const id = window.location.hash.replace('#', '');
      setTimeout(() => {
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }

    return () => {
      document.documentElement.style.scrollBehavior = 'auto';
    };
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Skip to main content link for accessibility */}
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg"
      >
        Vai al contenuto principale
      </a>

      {/* Header */}
      <Header />

      {/* Main Content */}
      <main>
        {/* Hero Section */}
        <Hero />

        {/* Services Section */}
        <Servizi />

        {/* Properties Section */}
        <Proprieta />

        {/* About Section */}
        <ChiSiamo />

        {/* Consulting/Partners Section */}
        <Consulenze />

        {/* FAQ Section */}
        <FAQ />

        {/* Contact Section */}
        <Contatti />
      </main>

      {/* Footer */}
      <Footer />

      {/* Cookie Banner (Simple version) */}
      <CookieBanner />
    </div>
  );
}

// Simple Cookie Banner Component
const CookieBanner = () => {
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    const cookieConsent = localStorage.getItem('cookieConsent');
    if (!cookieConsent) {
      setIsVisible(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('cookieConsent', 'accepted');
    setIsVisible(false);
  };

  const handleReject = () => {
    localStorage.setItem('cookieConsent', 'rejected');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900 text-white p-4 md:p-6 z-50 shadow-2xl animate-in slide-in-from-bottom-4 duration-500">
      <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex-1">
          <p className="text-sm md:text-base">
            Questo sito utilizza cookie e raccoglie dati per migliorare l'esperienza utente.{' '}
            <a href="#privacy" className="underline hover:text-blue-300">
              Leggi la Privacy Policy
            </a>
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleReject}
            className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
          >
            Rifiuta
          </button>
          <button
            onClick={handleAccept}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Accetta
          </button>
        </div>
      </div>
    </div>
  );
};

// Import React for CookieBanner
import React from 'react';

export default App;

