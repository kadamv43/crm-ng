// Local environment: the app on your own computer talks to the local NestJS API
// (crm-nest, PORT 3000) and nothing else. Used by `npm start` / `ng serve`.
export const environment = {
    production: false,
    baseUrl: 'https://dev.profitpeakadvisors.in:3001/',
    uploadPath: 'https://dev.profitpeakadvisors.in:3001/uploads/',
};
