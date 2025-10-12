import { FileText, MessageCircle, Crown, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';

const Servizi = () => {
  const paymentLinks = {
    basic: 'https://buy.stripe.com/aFa3co0111xTgQOeAE7g408',
    match: 'https://buy.stripe.com/8x214g7tt1xTeIGeAE7g407',
    publish: 'https://buy.stripe.com/00weV64hhb8tbwubos7g405',
  };

  const servizi = [
    {
      icon: FileText,
      title: 'Pubblicazione Annunci',
      description:
        'Pubblica il tuo annuncio immobiliare con una tariffa fissa di 50€. Nessuna commissione sulla vendita. Visibilità garantita per 60 giorni.',
      price: '50€',
      priceDetail: 'una tantum',
      features: [
        'Pubblicazione per 60 giorni',
        'Fino a 10 foto',
        'Descrizione dettagliata',
        'Visibilità su tutta la piattaforma',
      ],
      cta: 'Pubblica Ora',
      link: paymentLinks.publish,
      color: 'blue',
    },
    {
      icon: MessageCircle,
      title: 'Match Contatti',
      description:
        'Sblocca i contatti degli interessati per soli 30€. Connetti direttamente con acquirenti e venditori senza intermediari.',
      price: '30€',
      priceDetail: 'per contatto',
      features: [
        'Accesso diretto ai contatti',
        'Email e telefono',
        'Nessun intermediario',
        'Risposta immediata',
      ],
      cta: 'Sblocca Contatti',
      link: paymentLinks.match,
      color: 'purple',
    },
    {
      icon: Crown,
      title: 'Abbonamento Basic',
      description:
        'Accesso completo alla piattaforma per 5€ al mese. Ideale per chi cerca casa o per professionisti del settore immobiliare.',
      price: '5€',
      priceDetail: 'al mese',
      features: [
        'Accesso illimitato agli annunci',
        'Notifiche nuovi annunci',
        'Salva preferiti',
        'Acquisti one-off disponibili',
      ],
      cta: 'Abbonati',
      link: paymentLinks.basic,
      color: 'green',
      popular: true,
    },
  ];

  const getColorClasses = (color) => {
    const colors = {
      blue: {
        icon: 'text-blue-600 bg-blue-50',
        badge: 'bg-blue-100 text-blue-700',
        button: 'bg-blue-600 hover:bg-blue-700',
        border: 'hover:border-blue-200',
      },
      purple: {
        icon: 'text-purple-600 bg-purple-50',
        badge: 'bg-purple-100 text-purple-700',
        button: 'bg-purple-600 hover:bg-purple-700',
        border: 'hover:border-purple-200',
      },
      green: {
        icon: 'text-green-600 bg-green-50',
        badge: 'bg-green-100 text-green-700',
        button: 'bg-green-600 hover:bg-green-700',
        border: 'hover:border-green-200',
      },
    };
    return colors[color] || colors.blue;
  };

  const openPaymentLink = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="servizi" className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            I Nostri Servizi
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Scegli il servizio più adatto alle tue esigenze. Prezzi trasparenti,
            nessun costo nascosto.
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {servizi.map((servizio, index) => {
            const Icon = servizio.icon;
            const colorClasses = getColorClasses(servizio.color);

            return (
              <div
                key={index}
                className={`relative bg-white rounded-2xl p-8 shadow-lg border-2 border-gray-100 ${colorClasses.border} transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 animate-in fade-in slide-in-from-bottom-4 duration-700`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                {/* Popular Badge */}
                {servizio.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="px-4 py-1 bg-gradient-to-r from-yellow-400 to-orange-400 text-white text-sm font-semibold rounded-full shadow-md">
                      ⭐ Più Popolare
                    </span>
                  </div>
                )}

                {/* Icon */}
                <div
                  className={`w-16 h-16 ${colorClasses.icon} rounded-2xl flex items-center justify-center mb-6`}
                >
                  <Icon className="w-8 h-8" />
                </div>

                {/* Title */}
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  {servizio.title}
                </h3>

                {/* Description */}
                <p className="text-gray-600 mb-6 leading-relaxed">
                  {servizio.description}
                </p>

                {/* Price */}
                <div className="mb-6">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-gray-900">
                      {servizio.price}
                    </span>
                    <span className="text-gray-500">{servizio.priceDetail}</span>
                  </div>
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-8">
                  {servizio.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <svg
                        className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      <span className="text-sm text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <Button
                  onClick={() => openPaymentLink(servizio.link)}
                  className={`w-full ${colorClasses.button} text-white font-semibold py-6 text-lg group`}
                >
                  {servizio.cta}
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
            );
          })}
        </div>

        {/* Premium Plan Teaser */}
        <div className="mt-16 max-w-4xl mx-auto bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl p-8 md:p-12 text-white text-center shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
          <Crown className="w-16 h-16 mx-auto mb-4 text-yellow-300" />
          <h3 className="text-3xl font-bold mb-4">
            Abbonamento Premium - 100€/mese
          </h3>
          <p className="text-xl text-blue-100 mb-6">
            Pubblicazioni e chat illimitate. Ideale per agenzie e professionisti.
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-sm mb-6">
            <span className="px-4 py-2 bg-white/20 rounded-full">
              ✓ Annunci illimitati
            </span>
            <span className="px-4 py-2 bg-white/20 rounded-full">
              ✓ Contatti illimitati
            </span>
            <span className="px-4 py-2 bg-white/20 rounded-full">
              ✓ Supporto prioritario
            </span>
            <span className="px-4 py-2 bg-white/20 rounded-full">
              ✓ Badge Premium
            </span>
          </div>
          <Button
            size="lg"
            className="bg-white text-purple-600 hover:bg-blue-50 font-semibold px-8 py-6 text-lg shadow-xl hover:scale-105 transition-all"
          >
            Scopri Premium
          </Button>
        </div>
      </div>
    </section>
  );
};

export default Servizi;

