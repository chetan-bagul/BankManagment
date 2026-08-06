# EasyBank

A lightweight Angular banking front-end demo application that provides a dashboard-style interface to manage customer accounts, loans, and cards.

## Project Overview

EasyBank is built with Angular 22 and demonstrates:
- A single-page banking workspace with tabs for Accounts, Loans, and Cards
- Client-side routing-ready architecture and reactive UI state using Angular signals
- Form-driven operations for Create, Fetch, Update, Delete, and Customer Overview
- Backend proxy support with a gateway base route (`/eazybank`)

## Features

- Login flow using a sample credential set (`admin` / `admin123`)
- Dashboard metrics for accounts, loans, and cards
- CRUD-style operations for banking resources
- Sample request payload generation and response display
- Notification toast for completed requests
- Local storage persistence for dashboard totals

## Prerequisites

- Node.js (recommended latest LTS)
- npm (included with Node.js)
- Angular CLI (optional, but useful for local development and build commands)

## Installation

From the project root (`easyBank`):

```bash
npm install
```

## Running the App

Start the local development server:

```bash
npm start
```

Open the browser at:

```text
http://localhost:4200/
```

The app will reload automatically when source files change.

## Available Scripts

- `npm start` / `ng serve` - Launch the local development server
- `npm run build` - Build the application for production
- `npm run watch` - Build continuously in development mode
- `npm test` - Run unit tests using Vitest

## Application Behavior

The app is a front-end client only. It communicates with backend services through a gateway proxy at `/eazybank`.

### Gateway and Proxy

The local proxy configuration forwards `/eazybank` requests to `http://localhost:8072`.

### Backend service routes

The UI calls the following backend API routes for each service:

Accounts service (`/eazybank/accounts/api`):
- `POST /eazybank/accounts/api/create` - create a new account resource
- `GET /eazybank/accounts/api/fetch?mobileNumber={mobileNumber}` - fetch account details by mobile number
- `PUT /eazybank/accounts/api/update` - update account details
- `DELETE /eazybank/accounts/api/delete?mobileNumber={mobileNumber}` - delete an account by mobile number
- `GET /eazybank/accounts/api/fetchCustomerDetails?mobileNumber={mobileNumber}` - fetch customer overview data
- `GET /eazybank/accounts/api/build-info` - health/build info check
- `GET /eazybank/accounts/api/counts` - retrieve account totals for dashboard metrics

Loans service (`/eazybank/loans/api`):
- `POST /eazybank/loans/api/create` - create a new loan record
- `GET /eazybank/loans/api/fetch?mobileNumber={mobileNumber}` - fetch loan details by mobile number
- `PUT /eazybank/loans/api/update` - update loan details
- `DELETE /eazybank/loans/api/delete?mobileNumber={mobileNumber}` - delete a loan record by mobile number
- `GET /eazybank/loans/api/build-info` - health/build info check
- `GET /eazybank/loans/api/count` - retrieve loan totals for dashboard metrics

Cards service (`/eazybank/cards/api`):
- `POST /eazybank/cards/api/create` - create a new card record
- `GET /eazybank/cards/api/fetch?mobileNumber={mobileNumber}` - fetch card details by mobile number
- `PUT /eazybank/cards/api/update` - update card details
- `DELETE /eazybank/cards/api/delete?mobileNumber={mobileNumber}` - delete a card record by mobile number
- `GET /eazybank/cards/api/build-info` - health/build info check
- `GET /eazybank/cards/api/count` - retrieve card totals for dashboard metrics

### Supported operations

- `create` (POST)
- `fetch` (GET)
- `update` (PUT)
- `delete` (DELETE)
- `overview` (GET for customer profile overview, accounts only)

> Note: This repository does not include the backend API implementation. The UI can still be started locally, but requests require a compatible backend or proxy configuration.

## Login Credentials

Use the built-in sample credentials to sign in:

- Username: `admin`
- Password: `admin123`

## Project Structure

Key files and folders:

- `src/app/app.ts` - Main application component and UI logic
- `src/app/app.html` - Root application template
- `src/app/app.css` - Application styling
- `src/app/app.routes.ts` - Router configuration (currently no routes defined)
- `package.json` - Project dependencies and scripts
- `angular.json` - Angular project configuration
- `proxy.conf.json` - Proxy configuration for backend API requests (if used)

## Dependencies

- Angular 22
- RxJS 7.8
- TypeScript 6.0
- Prettier 3.8
- Vitest 4.0

## Notes

- If the app cannot reach the backend, the UI shows a helpful error message recommending a dev server restart.
- The code uses Angular standalone components and the modern signal-based reactive model.

## License

This project is provided for demonstration purposes. Update the license information as needed.
