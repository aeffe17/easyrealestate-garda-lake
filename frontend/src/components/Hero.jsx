import { ArrowRight, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';

const Hero = () => {
  const paymentLinks = {
    basic: 'https://buy.stripe.com/aFa3co0111xTgQOeAE7g408',
    match: 'https://buy.stripe.com/8x214g7tt1xTeIGeAE7g407',
    publish: 'https://buy.stripe.com/00weV64hhb8tbwubos7g405',
  };

  const openPaymentLink = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const benefits = [
    'Zero commissioni di intermediazione',
    'Servizi a tariffa fissa trasparente',
    'Connessione diretta tra acquirenti e venditori',
  ];

  return (
    <section
      id="home"
      className="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-600 via-purple-600 to-blue-800"
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-20 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-white text-sm font-medium mb-6 animate-in fade-in slide-in-from-top-4 duration-700">
            <CheckCircle className="w-4 h-4" />
            Piattaforma P2P Immobiliare
          </div>

          {/* Main Heading */}
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
            Compra e vendi sul Garda{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-orange-300">
              senza agenzia
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-blue-100 mb-8 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
            Zero commissioni di intermediazione. Servizi a tariffa fissa.
          </p>

          {/* Benefits List */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 mb-10 text-white animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-300 flex-shrink-0" />
                <span className="text-sm md:text-base">{benefit}</span>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-400">
            <Button
              size="lg"
              onClick={() => openPaymentLink(paymentLinks.basic)}
              className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-8 py-6 text-lg shadow-xl hover:shadow-2xl transition-all hover:scale-105 group"
            >
              Abbonati 5€/mese
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>

            <Button
              size="lg"
              onClick={() => openPaymentLink(paymentLinks.publish)}
              variant="outline"
              className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-blue-600 font-semibold px-8 py-6 text-lg transition-all hover:scale-105"
            >
              Pubblica Annuncio 50€
            </Button>
          </div>

          {/* Payment Options Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500">
            <button
              onClick={() => openPaymentLink(paymentLinks.basic)}
              className="p-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 hover:bg-white/20 transition-all hover:scale-105 text-left group"
            >
              <div className="text-2xl font-bold text-white mb-1">5€/mese</div>
              <div className="text-sm text-blue-100">Abbonamento Basic</div>
            </button>

            <button
              onClick={() => openPaymentLink(paymentLinks.match)}
              className="p-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 hover:bg-white/20 transition-all hover:scale-105 text-left group"
            >
              <div className="text-2xl font-bold text-white mb-1">30€</div>
              <div className="text-sm text-blue-100">Sblocca Contatto</div>
            </button>

            <button
              onClick={() => openPaymentLink(paymentLinks.publish)}
              className="p-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 hover:bg-white/20 transition-all hover:scale-105 text-left group"
            >
              <div className="text-2xl font-bold text-white mb-1">50€</div>
              <div className="text-sm text-blue-100">Pubblica Annuncio</div>
            </button>
          </div>

          {/* Trust Indicator */}
          <div className="mt-12 text-blue-100 text-sm animate-in fade-in duration-700 delay-600">
            <p>✓ Pagamenti sicuri con Stripe • ✓ Nessun costo nascosto • ✓ Cancellazione in qualsiasi momento</p>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-white/50 rounded-full flex items-start justify-center p-2">
          <div className="w-1 h-3 bg-white/50 rounded-full animate-pulse" />
        </div>
      </div>
    </section>
  );
};

export default Hero;

