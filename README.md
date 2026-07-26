# Section-8 Microservices

This workspace contains the full BankManagment / EazyBank microservice set. Each folder is a standalone Spring Boot application with its own Maven wrapper, source tree, and runtime configuration.

## Project Layout

| Folder | Service | Purpose | Port |
| --- | --- | --- | --- |
| `configserver` | Config Server | Centralized configuration backed by Git | `8071` |
| `eurekaserver` | Eureka Server | Service registry and discovery | `8070` |
| `gatewayserver` | API Gateway | Entry point for routed traffic | `8072` via Docker, configurable locally |
| `accounts` | Accounts Service | Customer and account management | `8080` |
| `cards` | Cards Service | Card lifecycle management | `9000` |
| `loans` | Loans Service | Loan lifecycle management | `8090` |
| `docker-compose` | Compose manifests | Local multi-service startup | n/a |

## Architecture

The system is built around Spring Cloud.

- `configserver` serves configuration from `https://github.com/eazybytes/eazybytes-config.git`
- `eurekaserver` registers the runtime services
- `accounts`, `cards`, and `loans` use H2 for local persistence and register with Eureka
- `gatewayserver` provides the external entry point for the microservices
- `docker-compose` contains environment-specific service orchestration files for `default`, `qa`, and `prod`

## Technology Stack

| Area | Technology |
| --- | --- |
| Language | Java 21 |
| Framework | Spring Boot 4.0.0 / 4.1.0 for Eureka |
| Web | Spring Web MVC and Spring Cloud Gateway |
| Persistence | Spring Data JPA |
| Database | H2 |
| Service discovery | Spring Cloud Netflix Eureka |
| Configuration | Spring Cloud Config Server |
| API docs | Springdoc OpenAPI |
| Build | Maven Wrapper |
| Utilities | Lombok, Actuator |

## Service Details

### Accounts

The accounts service exposes CRUD endpoints for customers and accounts, plus a customer-details lookup controller.

Main controller:

- [`AccountsController.java`](accounts/src/main/java/com/eazybytes/accounts/controller/AccountsController.java)

Customer lookup controller:

- [`CustomerController.java`](accounts/src/main/java/com/eazybytes/accounts/controller/CustomerController.java)

Key endpoints:

```http
POST /api/create
GET /api/fetch?mobileNumber=1234567890
PUT /api/update
DELETE /api/delete?mobileNumber=1234567890
GET /api/build-info
GET /api/java-version
GET /api/contact-info
GET /api/fetchCustomerDetails?mobileNumber=1234567890
```

The customer-details endpoint requires the header:

```http
eazybank-correlation-id: <correlation-id>
```

### Cards

The cards service manages cards linked to a mobile number.

Main controller:

- [`CardsController.java`](cards/src/main/java/com/eazybytes/cards/controller/CardsController.java)

Key endpoints:

```http
POST /api/create?mobileNumber=1234567890
GET /api/fetch?mobileNumber=1234567890
PUT /api/update
DELETE /api/delete?mobileNumber=1234567890
GET /api/build-info
GET /api/java-version
GET /api/contact-info
```

### Loans

The loans service manages loan records linked to a mobile number.

Main controller:

- [`LoansController.java`](loans/src/main/java/com/eazybytes/loans/controller/LoansController.java)

Key endpoints:

```http
POST /api/create?mobileNumber=1234567890
GET /api/fetch?mobileNumber=1234567890
PUT /api/update
DELETE /api/delete?mobileNumber=1234567890
GET /api/build-info
GET /api/java-version
GET /api/contact-info
```

### Infrastructure

- `configserver` reads configuration from the Git repo referenced in its `application.yml`
- `eurekaserver` runs with registration disabled for itself
- `gatewayserver` uses Spring Cloud Gateway WebFlux and service discovery

## Local Run Order

Run the services in this order for a local setup:

1. `configserver`
2. `eurekaserver`
3. `accounts`
4. `cards`
5. `loans`
6. `gatewayserver`

From any service directory:

```powershell
.\mvnw.cmd spring-boot:run
```

Run tests:

```powershell
.\mvnw.cmd test
```

## Docker Compose

The `docker-compose` directory contains `default`, `qa`, and `prod` manifests. The default compose file maps these container ports:

- `configserver` -> `8071`
- `eurekaserver` -> `8070`
- `accounts` -> `8080`
- `loans` -> `8090`
- `gatewayserver` -> `8072`
- `cards` -> `9000`

## Notes

- This repository is a workspace of independent services, not a single Maven multi-module build.
- The `accounts` service includes the `CustomerController` lookup endpoint referenced in this request.
- Build outputs such as `target/` are ignored by the root `.gitignore`.
