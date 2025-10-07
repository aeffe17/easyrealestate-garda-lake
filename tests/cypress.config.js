const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    // Base URL for the application
    baseUrl: 'http://localhost:8080',
    
    // Viewport settings
    viewportWidth: 1280,
    viewportHeight: 720,
    
    // Test files
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    
    // Support file
    supportFile: 'cypress/support/e2e.js',
    
    // Screenshots and videos
    screenshotsFolder: 'cypress/screenshots',
    videosFolder: 'cypress/videos',
    video: true,
    screenshotOnRunFailure: true,
    
    // Timeouts
    defaultCommandTimeout: 10000,
    requestTimeout: 10000,
    responseTimeout: 10000,
    pageLoadTimeout: 30000,
    
    // Retry configuration
    retries: {
      runMode: 2,
      openMode: 0
    },
    
    // Environment variables
    env: {
      apiUrl: 'http://localhost:3000',
      coverage: false
    },
    
    setupNodeEvents(on, config) {
      // Task definitions
      on('task', {
        log(message) {
          console.log(message);
          return null;
        },
        
        // Clear database for testing
        clearDatabase() {
          // Implementation would go here
          return null;
        },
        
        // Seed test data
        seedDatabase() {
          // Implementation would go here
          return null;
        }
      });
      
      // Code coverage (if enabled)
      if (config.env.coverage) {
        require('@cypress/code-coverage/task')(on, config);
      }
      
      // Browser launch options
      on('before:browser:launch', (browser = {}, launchOptions) => {
        if (browser.name === 'chrome') {
          // Add Chrome flags for testing
          launchOptions.args.push('--disable-dev-shm-usage');
          launchOptions.args.push('--no-sandbox');
          launchOptions.args.push('--disable-gpu');
          
          // Enable accessibility testing
          launchOptions.args.push('--force-prefers-reduced-motion');
        }
        
        return launchOptions;
      });
      
      return config;
    },
  },
  
  // Component testing configuration
  component: {
    devServer: {
      framework: 'create-react-app',
      bundler: 'webpack',
    },
    specPattern: 'src/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/component.js'
  },
  
  // Global configuration
  watchForFileChanges: true,
  chromeWebSecurity: false,
  modifyObstructiveCode: false,
  
  // Experimental features
  experimentalStudio: true,
  experimentalWebKitSupport: false,
  
  // Exclude files from watching
  excludeSpecPattern: [
    '**/__snapshots__/*',
    '**/__image_snapshots__/*'
  ]
});
