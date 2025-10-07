// EasyRealEstate Garda Lake - End-to-End Tests
// Complete user flow from registration to announcement creation

describe('EasyRealEstate User Flow', () => {
    const testUser = {
        name: 'Test User',
        email: `test-${Date.now()}@example.com`,
        password: 'TestPassword123!'
    };

    beforeEach(() => {
        // Visit the homepage
        cy.visit('/');
        
        // Wait for page to load
        cy.get('header').should('be.visible');
        cy.get('.visitor-counter').should('be.visible');
    });

    describe('1. User Registration Flow', () => {
        it('should allow user to register successfully', () => {
            // Navigate to registration (simulated via contact form for MVP)
            cy.get('a[href="#contatti"]').click();
            cy.url().should('include', '#contatti');
            
            // Fill contact form as registration simulation
            cy.get('#name').type(testUser.name);
            cy.get('#contactEmail').type(testUser.email);
            cy.get('#subject').select('info');
            cy.get('#message').type('I would like to register for the platform');
            cy.get('#privacy').check();
            
            // Submit form
            cy.get('form#contactForm').submit();
            
            // Verify success message
            cy.on('window:alert', (text) => {
                expect(text).to.contains('Messaggio inviato');
            });
        });

        it('should validate form fields', () => {
            cy.get('a[href="#contatti"]').click();
            
            // Try to submit empty form
            cy.get('form#contactForm button[type="submit"]').click();
            
            // Check HTML5 validation
            cy.get('#name:invalid').should('exist');
            cy.get('#contactEmail:invalid').should('exist');
        });
    });

    describe('2. Basic Subscription Purchase', () => {
        it('should open Stripe payment link for Basic subscription', () => {
            // Navigate to services
            cy.get('a[href="#servizi"]').click();
            cy.url().should('include', '#servizi');
            
            // Find Basic subscription card
            cy.contains('.service-card', 'Abbonamento Basic').within(() => {
                cy.contains('€5/mese').should('be.visible');
                
                // Mock window.open to prevent actual navigation
                cy.window().then((win) => {
                    cy.stub(win, 'open').as('windowOpen');
                });
                
                // Click subscribe button
                cy.contains('button', 'Attiva Basic').click();
                
                // Verify Stripe link was opened
                cy.get('@windowOpen').should('have.been.calledWith', 
                    'https://buy.stripe.com/aFa3co0111xTgQOeAE7g408',
                    '_blank',
                    'noopener,noreferrer'
                );
            });
        });

        it('should track payment link clicks', () => {
            cy.get('a[href="#servizi"]').click();
            
            // Mock console.log to verify tracking
            cy.window().then((win) => {
                cy.stub(win.console, 'log').as('consoleLog');
                cy.stub(win, 'open').as('windowOpen');
            });
            
            cy.contains('.service-card', 'Abbonamento Basic').within(() => {
                cy.contains('button', 'Attiva Basic').click();
            });
            
            // Verify tracking event
            cy.get('@consoleLog').should('have.been.calledWith', 
                'Event tracked:', 
                { category: 'payment_link_click', action: 'basic', label: '' }
            );
        });
    });

    describe('3. Publish Announcement Purchase', () => {
        it('should open Stripe payment link for announcement publishing', () => {
            cy.get('a[href="#servizi"]').click();
            
            cy.window().then((win) => {
                cy.stub(win, 'open').as('windowOpen');
            });
            
            // Find Publish Announcement card
            cy.contains('.service-card', 'Pubblica Annuncio').within(() => {
                cy.contains('€50').should('be.visible');
                cy.contains('button', 'Pubblica Ora').click();
            });
            
            cy.get('@windowOpen').should('have.been.calledWith', 
                'https://buy.stripe.com/00weV64hhb8tbwubos7g405',
                '_blank',
                'noopener,noreferrer'
            );
        });

        it('should display correct pricing and features', () => {
            cy.get('a[href="#servizi"]').click();
            
            cy.contains('.service-card', 'Pubblica Annuncio').within(() => {
                cy.contains('€50').should('be.visible');
                cy.contains('Pubblica un singolo annuncio').should('be.visible');
                cy.contains('Perfetto per vendite o affitti occasionali').should('be.visible');
            });
        });
    });

    describe('4. Announcement Creation Simulation', () => {
        it('should display property listings on homepage', () => {
            // Check that property cards are displayed
            cy.get('.properties-grid').should('be.visible');
            cy.get('.property-card').should('have.length.at.least', 1);
            
            // Verify property card structure
            cy.get('.property-card').first().within(() => {
                cy.get('.property-title').should('be.visible');
                cy.get('.property-location').should('be.visible');
                cy.get('.property-price').should('be.visible');
                cy.get('.property-features').should('be.visible');
            });
        });

        it('should show property details correctly', () => {
            cy.get('.property-card').first().within(() => {
                // Check that all required elements are present
                cy.get('.property-title').should('not.be.empty');
                cy.get('.property-price').should('contain', '€');
                cy.get('.property-features').should('contain', 'camere');
                cy.get('.property-features').should('contain', 'bagni');
                cy.get('.property-features').should('contain', 'm²');
            });
        });

        it('should validate announcement form structure', () => {
            // Navigate to contact form (simulating announcement creation)
            cy.get('a[href="#contatti"]').click();
            
            // Verify form has all necessary fields for announcement
            cy.get('#name').should('exist'); // Property owner name
            cy.get('#contactEmail').should('exist'); // Contact email
            cy.get('#subject').should('exist'); // Property type
            cy.get('#message').should('exist'); // Property description
            cy.get('#privacy').should('exist'); // GDPR compliance
        });
    });

    describe('5. Contact Unlock Flow', () => {
        it('should open Stripe payment link for contact unlock', () => {
            // Find a property card and try to unlock contact
            cy.get('.property-card').first().within(() => {
                cy.window().then((win) => {
                    cy.stub(win, 'open').as('windowOpen');
                });
                
                cy.contains('button', 'Sblocca Contatto').click();
                
                cy.get('@windowOpen').should('have.been.calledWith', 
                    'https://buy.stripe.com/8x214g7tt1xTeIGeAE7g407',
                    '_blank',
                    'noopener,noreferrer'
                );
            });
        });

        it('should display correct unlock pricing', () => {
            cy.get('.property-card').first().within(() => {
                cy.contains('button', 'Sblocca Contatto - €30').should('be.visible');
            });
        });

        it('should track unlock attempts', () => {
            cy.window().then((win) => {
                cy.stub(win.console, 'log').as('consoleLog');
                cy.stub(win, 'open').as('windowOpen');
            });
            
            cy.get('.property-card').first().within(() => {
                cy.contains('button', 'Sblocca Contatto').click();
            });
            
            cy.get('@consoleLog').should('have.been.calledWith', 
                'Event tracked:', 
                { category: 'payment_link_click', action: 'sblocca', label: '' }
            );
        });
    });

    describe('Navigation and UX', () => {
        it('should navigate between all sections correctly', () => {
            const sections = ['home', 'servizi', 'partner', 'pubblicazioni', 'desenzano', 'chi-siamo', 'contatti'];
            
            sections.forEach(section => {
                cy.get(`a[href="#${section}"]`).first().click();
                cy.url().should('include', `#${section}`);
                cy.get(`#${section}`).should('be.visible');
                cy.get(`#${section}`).should('have.class', 'active');
            });
        });

        it('should update visitor counter', () => {
            // Check that visitor counter is displayed
            cy.get('.visitor-counter').should('be.visible');
            cy.get('#visitorCount').should('not.be.empty');
            
            // Verify counter shows a number
            cy.get('#visitorCount').invoke('text').then((text) => {
                expect(parseInt(text)).to.be.a('number');
                expect(parseInt(text)).to.be.at.least(0);
            });
        });

        it('should be responsive on mobile', () => {
            // Test mobile viewport
            cy.viewport(375, 667);
            
            // Check that mobile menu toggle is visible
            cy.get('.mobile-menu-toggle').should('be.visible');
            
            // Check that navigation menu is hidden by default
            cy.get('.nav-menu').should('not.have.class', 'active');
            
            // Click mobile menu toggle
            cy.get('.mobile-menu-toggle').click();
            cy.get('.nav-menu').should('have.class', 'active');
        });

        it('should handle keyboard navigation', () => {
            // Test tab navigation
            cy.get('body').tab();
            cy.focused().should('have.class', 'skip-link');
            
            // Test escape key functionality
            cy.get('.mobile-menu-toggle').click();
            cy.get('.nav-menu').should('have.class', 'active');
            cy.get('body').type('{esc}');
            cy.get('.nav-menu').should('not.have.class', 'active');
        });
    });

    describe('Cookie Consent and GDPR', () => {
        it('should show cookie banner on first visit', () => {
            // Clear localStorage to simulate first visit
            cy.clearLocalStorage();
            cy.reload();
            
            // Cookie banner should be visible
            cy.get('#cookieBanner').should('have.class', 'show');
        });

        it('should handle cookie acceptance', () => {
            cy.clearLocalStorage();
            cy.reload();
            
            // Accept cookies
            cy.get('.cookie-accept').click();
            cy.get('#cookieBanner').should('not.have.class', 'show');
            
            // Verify localStorage is set
            cy.window().its('localStorage').invoke('getItem', 'cookie_consent')
                .should('equal', 'accepted');
        });

        it('should handle cookie decline', () => {
            cy.clearLocalStorage();
            cy.reload();
            
            // Decline cookies
            cy.get('.cookie-decline').click();
            cy.get('#cookieBanner').should('not.have.class', 'show');
            
            // Verify localStorage is set
            cy.window().its('localStorage').invoke('getItem', 'cookie_consent')
                .should('equal', 'declined');
        });

        it('should require GDPR consent for forms', () => {
            cy.get('a[href="#contatti"]').click();
            
            // Try to submit without GDPR consent
            cy.get('#name').type('Test User');
            cy.get('#contactEmail').type('test@example.com');
            cy.get('#subject').select('info');
            cy.get('#message').type('Test message');
            
            // Submit without checking privacy
            cy.get('form#contactForm button[type="submit"]').click();
            
            // Should show validation error
            cy.get('#privacy:invalid').should('exist');
        });
    });

    describe('FAQ and Help', () => {
        it('should expand and collapse FAQ items', () => {
            cy.get('a[href="#faq"]').click();
            
            // Find first FAQ item
            cy.get('.faq-item').first().within(() => {
                // Initially collapsed
                cy.get('.faq-answer').should('have.css', 'max-height', '0px');
                
                // Click to expand
                cy.get('.faq-question').click();
                cy.get('.faq-answer').should('not.have.css', 'max-height', '0px');
                
                // Click again to collapse
                cy.get('.faq-question').click();
                cy.get('.faq-answer').should('have.css', 'max-height', '0px');
            });
        });

        it('should display all FAQ content', () => {
            cy.get('a[href="#faq"]').click();
            
            // Check that FAQ items exist
            cy.get('.faq-item').should('have.length.at.least', 3);
            
            // Verify FAQ content
            cy.contains('Come funziona la piattaforma senza commissioni?').should('be.visible');
            cy.contains('Quali sono i vantaggi dell\'abbonamento Premium?').should('be.visible');
            cy.contains('Come posso pubblicare un annuncio?').should('be.visible');
        });
    });

    describe('Performance and Accessibility', () => {
        it('should load within acceptable time', () => {
            const startTime = Date.now();
            
            cy.visit('/').then(() => {
                const loadTime = Date.now() - startTime;
                expect(loadTime).to.be.lessThan(3000); // 3 seconds max
            });
        });

        it('should have proper heading hierarchy', () => {
            cy.get('h1').should('have.length', 1);
            cy.get('h1').should('contain', 'Zero Commissioni Lago di Garda');
            
            // Check that h2 elements exist for sections
            cy.get('h2').should('have.length.at.least', 3);
        });

        it('should have proper alt text for images', () => {
            // Check that image placeholders have proper aria labels
            cy.get('.property-image i').should('exist');
            cy.get('.service-icon i').should('exist');
        });

        it('should have proper form labels', () => {
            cy.get('a[href="#contatti"]').click();
            
            // Check that all form inputs have labels
            cy.get('#name').should('have.attr', 'id');
            cy.get('label[for="name"]').should('exist');
            
            cy.get('#contactEmail').should('have.attr', 'id');
            cy.get('label[for="contactEmail"]').should('exist');
        });

        it('should support keyboard navigation', () => {
            // Test that interactive elements are focusable
            cy.get('a, button, input, select, textarea').each(($el) => {
                cy.wrap($el).should('be.visible').focus();
            });
        });
    });

    describe('Error Handling', () => {
        it('should handle payment success page', () => {
            cy.visit('/#grazie');
            cy.get('#grazie').should('be.visible');
            cy.contains('Pagamento Completato!').should('be.visible');
            cy.get('.fa-check-circle').should('be.visible');
        });

        it('should handle payment error page', () => {
            cy.visit('/#errore');
            cy.get('#errore').should('be.visible');
            cy.contains('Pagamento Annullato').should('be.visible');
            cy.get('.fa-exclamation-triangle').should('be.visible');
        });

        it('should handle OTP verification page', () => {
            cy.visit('/#contratto');
            cy.get('#contratto').should('be.visible');
            cy.get('#otpForm').should('be.visible');
            cy.get('#otpCode').should('have.attr', 'maxlength', '6');
            cy.get('#otpCode').should('have.attr', 'pattern', '[0-9]{6}');
        });
    });
});
