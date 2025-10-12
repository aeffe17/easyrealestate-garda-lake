import { useState, useEffect } from 'react';
import { Menu, X, Users } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import logo from '@/assets/logo.jpeg';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [visitorCount, setVisitorCount] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    // Scroll effect for header
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    // Fetch visitor count (simulated for now)
    const fetchVisitorCount = async () => {
      try {
        // In production, this would call: /api/metrics/visitors
        // For now, simulate with localStorage
        const today = new Date().toDateString();
        const storageKey = `visitors_${today}`;
        const stored = localStorage.getItem(storageKey);
        
        if (stored) {
          setVisitorCount(parseInt(stored));
        } else {
          // Simulate initial count
          const initialCount = Math.floor(Math.random() * 50) + 10;
          localStorage.setItem(storageKey, initialCount.toString());
          setVisitorCount(initialCount);
        }

        // Track this visit
        const visitorKey = `visitor_tracked_${today}`;
        if (!sessionStorage.getItem(visitorKey)) {
          sessionStorage.setItem(visitorKey, 'true');
          const newCount = (parseInt(localStorage.getItem(storageKey)) || 0) + 1;
          localStorage.setItem(storageKey, newCount.toString());
          setVisitorCount(newCount);
        }
      } catch (error) {
        console.error('Error fetching visitor count:', error);
      }
    };

    fetchVisitorCount();
  }, []);

  const navItems = [
    { label: 'Home', href: '#home' },
    { label: 'Proprietà', href: '#proprieta' },
    { label: 'Chi Siamo', href: '#chi-siamo' },
    { label: 'Consulenze', href: '#consulenze' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Contatti', href: '#contatti' },
  ];

  const scrollToSection = (href) => {
    const sectionId = href.replace('#', '');
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setIsMenuOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-md'
          : 'bg-white'
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('#home');
            }}
            className="flex items-center gap-3 transition-transform hover:scale-105"
            aria-label="EasyRealEstate Garda Lake - Home"
          >
            <img
              src={logo}
              alt="EasyRealEstate Garda Lake"
              className="h-12 w-12 rounded-full object-cover shadow-sm"
            />
            <span className="text-xl font-bold text-blue-600 hidden sm:inline">
              EasyReal
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.href);
                }}
                className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors relative group"
              >
                {item.label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-600 transition-all group-hover:w-full" />
              </a>
            ))}
          </nav>

          {/* Right Section: Visitor Counter + CTA */}
          <div className="flex items-center gap-4">
            {/* Visitor Counter */}
            <div
              className="hidden md:flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-full"
              aria-label={`${visitorCount} visitatori oggi`}
            >
              <Users className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-semibold text-blue-600">
                {visitorCount}
              </span>
              <span className="text-xs text-gray-600 hidden xl:inline">
                visitatori oggi
              </span>
            </div>

            {/* CTA Button */}
            <Button
              onClick={() => scrollToSection('#servizi')}
              className="hidden md:inline-flex bg-blue-600 hover:bg-blue-700 text-white"
            >
              Abbonati 5€/mese
            </Button>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Toggle menu"
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? (
                <X className="w-6 h-6 text-gray-700" />
              ) : (
                <Menu className="w-6 h-6 text-gray-700" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <nav className="lg:hidden py-4 border-t animate-in slide-in-from-top-2 duration-300">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.href);
                  }}
                  className="px-4 py-3 text-sm font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                >
                  {item.label}
                </a>
              ))}
              
              {/* Visitor Counter in Mobile Menu */}
              <div className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-50 rounded-lg mt-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-semibold text-blue-600">
                  {visitorCount} visitatori oggi
                </span>
              </div>

              {/* CTA in Mobile Menu */}
              <Button
                onClick={() => scrollToSection('#servizi')}
                className="mt-2 bg-blue-600 hover:bg-blue-700 text-white w-full"
              >
                Abbonati 5€/mese
              </Button>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;

