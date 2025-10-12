import { Home, Users, Briefcase, HelpCircle, Mail, Building2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';

// Sezione Proprietà
export const Proprieta = () => {
  const properties = [
    {
      title: 'Villa con Vista Lago',
      location: 'Desenzano del Garda',
      price: '850.000€',
      type: 'Villa',
      bedrooms: 4,
      bathrooms: 3,
      sqm: 200,
      image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800&h=600&fit=crop',
    },
    {
      title: 'Appartamento Centro Storico',
      location: 'Sirmione',
      price: '450.000€',
      type: 'Appartamento',
      bedrooms: 2,
      bathrooms: 1,
      sqm: 85,
      image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&h=600&fit=crop',
    },
    {
      title: 'Attico con Terrazza',
      location: 'Peschiera del Garda',
      price: '320.000€',
      type: 'Attico',
      bedrooms: 3,
      bathrooms: 2,
      sqm: 120,
      image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&h=600&fit=crop',
    },
  ];

  return (
    <section id="proprieta" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Proprietà in Evidenza
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Scopri le migliori opportunità immobiliari sul Lago di Garda
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {properties.map((property, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
            >
              <div className="relative h-64 overflow-hidden">
                <img
                  src={property.image}
                  alt={property.title}
                  className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                  loading="lazy"
                />
                <div className="absolute top-4 right-4 bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                  {property.type}
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {property.title}
                </h3>
                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm">{property.location}</span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                  <span>{property.bedrooms} camere</span>
                  <span>•</span>
                  <span>{property.bathrooms} bagni</span>
                  <span>•</span>
                  <span>{property.sqm} m²</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-blue-600">
                    {property.price}
                  </span>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                    Dettagli
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button size="lg" variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
            Vedi Tutti gli Annunci
          </Button>
        </div>
      </div>
    </section>
  );
};

// Sezione Chi Siamo
export const ChiSiamo = () => {
  return (
    <section id="chi-siamo" className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Chi Siamo
            </h2>
            <p className="text-xl text-gray-600">
              La piattaforma P2P che rivoluziona il mercato immobiliare del Lago di Garda
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 md:p-12">
            <div className="prose prose-lg max-w-none">
              <p className="text-gray-700 leading-relaxed mb-6">
                <strong>EasyRealEstate Garda Lake</strong> nasce dall'idea di rendere il mercato immobiliare più accessibile, trasparente ed equo per tutti. Eliminando le commissioni tradizionali delle agenzie, mettiamo in contatto diretto acquirenti e venditori, permettendo loro di risparmiare migliaia di euro.
              </p>
              <p className="text-gray-700 leading-relaxed mb-6">
                La nostra piattaforma si concentra esclusivamente sulla zona del <strong>Lago di Garda</strong>, offrendo un servizio specializzato e attento alle peculiarità di questo territorio unico. Che tu stia cercando una villa con vista lago, un appartamento nel centro storico o un investimento immobiliare, siamo qui per aiutarti.
              </p>
              <p className="text-gray-700 leading-relaxed">
                Con tariffe fisse e trasparenti, nessun costo nascosto e un sistema di pagamento sicuro, garantiamo un'esperienza semplice e affidabile per tutti i nostri utenti.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Trasparenza</h3>
                <p className="text-sm text-gray-600">Prezzi chiari, nessun costo nascosto</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Building2 className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Specializzazione</h3>
                <p className="text-sm text-gray-600">Focus sul Lago di Garda</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Home className="w-8 h-8 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Semplicità</h3>
                <p className="text-sm text-gray-600">Processo facile e veloce</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// Sezione Consulenze
export const Consulenze = () => {
  const partners = [
    {
      name: 'inFORMAZIONE IMPRESA',
      description: 'Consulenza fiscale, societaria e revisione legale per il settore immobiliare.',
      link: 'https://aeffe17.yolasite.com',
      icon: Briefcase,
    },
    {
      name: 'AI Support Manager',
      description: 'Consulenza AI e automazione per ottimizzare i processi immobiliari.',
      link: 'https://aeffe17aisupportmanager.carrd.co',
      icon: Users,
    },
  ];

  return (
    <section id="consulenze" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            I Nostri Partner
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Collaboriamo con i migliori professionisti per offrirti servizi completi
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {partners.map((partner, index) => {
            const Icon = partner.icon;
            return (
              <div
                key={index}
                className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
              >
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-md">
                  <Icon className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  {partner.name}
                </h3>
                <p className="text-gray-700 mb-6 leading-relaxed">
                  {partner.description}
                </p>
                <a
                  href={partner.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-700 transition-colors"
                >
                  Scopri di più
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </a>
              </div>
            );
          })}
        </div>

        <div className="mt-16 text-center">
          <p className="text-gray-600 mb-6">
            Hai bisogno di consulenza personalizzata? Contattaci per un preventivo gratuito.
          </p>
          <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
            Richiedi Preventivo
          </Button>
        </div>
      </div>
    </section>
  );
};

// Sezione FAQ
export const FAQ = () => {
  const faqs = [
    {
      question: 'Come funziona la piattaforma?',
      answer: 'EasyRealEstate è una piattaforma P2P che mette in contatto diretto acquirenti e venditori. Puoi pubblicare annunci, consultare proprietà e sbloccare contatti pagando solo tariffe fisse, senza commissioni sulla vendita.',
    },
    {
      question: 'Quali sono i costi?',
      answer: 'Offriamo tre opzioni: Abbonamento Basic a 5€/mese per accesso completo, Pubblicazione annuncio a 50€ una tantum, e Sblocco contatto a 30€. Nessun costo nascosto o commissione sulla vendita.',
    },
    {
      question: 'Come posso pubblicare un annuncio?',
      answer: 'Dopo aver sottoscritto l\'abbonamento Basic o acquistato il servizio di pubblicazione, potrai creare il tuo annuncio con foto, descrizione e dettagli. L\'annuncio sarà visibile per 60 giorni.',
    },
    {
      question: 'È sicuro?',
      answer: 'Sì, utilizziamo Stripe per i pagamenti, garantendo transazioni sicure e protette. I dati personali sono gestiti secondo il GDPR e non vengono mai condivisi senza consenso.',
    },
    {
      question: 'Posso cancellare l\'abbonamento?',
      answer: 'Sì, puoi cancellare l\'abbonamento in qualsiasi momento senza penali. L\'accesso rimarrà attivo fino alla fine del periodo già pagato.',
    },
    {
      question: 'Coprite solo il Lago di Garda?',
      answer: 'Sì, ci specializziamo esclusivamente nella zona del Lago di Garda (Desenzano, Sirmione, Peschiera, Salò, Gardone Riviera e dintorni) per offrire un servizio mirato e di qualità.',
    },
  ];

  return (
    <section id="faq" className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Domande Frequenti
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Trova risposte alle domande più comuni sulla nostra piattaforma
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-4">
          {faqs.map((faq, index) => (
            <details
              key={index}
              className="bg-white rounded-xl shadow-md overflow-hidden group"
            >
              <summary className="px-6 py-4 cursor-pointer flex items-center justify-between font-semibold text-gray-900 hover:bg-blue-50 transition-colors">
                <span>{faq.question}</span>
                <HelpCircle className="w-5 h-5 text-blue-600 group-open:rotate-180 transition-transform" />
              </summary>
              <div className="px-6 py-4 text-gray-700 leading-relaxed border-t">
                {faq.answer}
              </div>
            </details>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-600 mb-4">
            Non hai trovato la risposta che cercavi?
          </p>
          <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
            Contattaci
          </Button>
        </div>
      </div>
    </section>
  );
};

// Sezione Contatti
export const Contatti = () => {
  return (
    <section id="contatti" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Contattaci
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Siamo qui per aiutarti. Inviaci un messaggio e ti risponderemo al più presto.
          </p>
        </div>

        <div className="max-w-2xl mx-auto bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl shadow-xl p-8 md:p-12">
          <form className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                  Nome e Cognome *
                </label>
                <input
                  type="text"
                  id="name"
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="Mario Rossi"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  id="email"
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="mario.rossi@example.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                Telefono
              </label>
              <input
                type="tel"
                id="phone"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="+39 123 456 7890"
              />
            </div>

            <div>
              <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
                Oggetto *
              </label>
              <input
                type="text"
                id="subject"
                required
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Richiesta informazioni"
              />
            </div>

            <div>
              <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
                Messaggio *
              </label>
              <textarea
                id="message"
                required
                rows={6}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                placeholder="Scrivi qui il tuo messaggio..."
              />
            </div>

            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="privacy"
                required
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="privacy" className="text-sm text-gray-700">
                Accetto la <a href="#privacy" className="text-blue-600 hover:underline">Privacy Policy</a> e autorizzo il trattamento dei miei dati personali secondo il GDPR *
              </label>
            </div>

            <Button type="submit" size="lg" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4">
              <Mail className="w-5 h-5 mr-2" />
              Invia Messaggio
            </Button>
          </form>

          <div className="mt-8 pt-8 border-t border-gray-200">
            <p className="text-center text-sm text-gray-600">
              Oppure scrivici direttamente a{' '}
              <a href="mailto:easyrealestate80@gmail.com" className="text-blue-600 font-semibold hover:underline">
                easyrealestate80@gmail.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

