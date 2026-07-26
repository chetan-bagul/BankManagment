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

## Repository Purpose

This repository is the working set for the Section-8 microservices chapter of the BankManagment / EazyBank project. It is meant to show how a small Spring Cloud system is assembled from separate deployable services rather than from one monolithic application.

That means each service has its own:

- `pom.xml`
- `src/main/java`
- `src/main/resources`
- `mvnw` and `mvnw.cmd`
- runtime port and startup profile

The root `README.md` is the entry point for understanding the whole system.

## Architecture

The system is built around Spring Cloud.

- `configserver` serves configuration from `https://github.com/eazybytes/eazybytes-config.git`
- `eurekaserver` registers the runtime services
- `accounts`, `cards`, and `loans` use H2 for local persistence and register with Eureka
- `gatewayserver` provides the external entry point for the microservices
- `docker-compose` contains environment-specific service orchestration files for `default`, `qa`, and `prod`
- the gateway uses Spring Cloud LoadBalancer through Eureka so multiple instances of the same service can receive traffic

## How The Project Works

The services are designed to work together in a fixed flow:

1. `configserver` starts first and provides externalized configuration for the other services.
2. `eurekaserver` starts next and acts as the service registry.
3. `accounts`, `cards`, and `loans` start after that, pull config from the config server, and register themselves in Eureka.
4. `gatewayserver` starts last and routes client traffic to the registered services.
5. Client requests enter through the gateway or directly through a service port during local development.

For a new user, the practical flow is:

- Start `configserver`
- Start `eurekaserver`
- Start `accounts`
- Start `cards`
- Start `loans`
- Start `gatewayserver`
- Call the API you need through the service directly or through the gateway

The `accounts` service has two important controller entry points:

- [`AccountsController.java`](accounts/src/main/java/com/eazybytes/accounts/controller/AccountsController.java) for create, fetch, update, delete, and service-info endpoints
- [`CustomerController.java`](accounts/src/main/java/com/eazybytes/accounts/controller/CustomerController.java) for customer-details lookup using mobile number plus the correlation header

Typical request path for the customer-details lookup:

```text
Client -> Gateway -> accounts service -> CustomerController -> service layer -> database
```

Typical request path for account CRUD:

```text
Client -> Gateway -> accounts service -> AccountsController -> service layer -> repository -> database
```

The same pattern applies to `cards` and `loans`.

## Docker Workflow

The repository includes Docker images and compose manifests so the full platform can be started without running each service manually.

The default compose file uses these images from Docker Hub:

- `chetanbagul148/configserver:s9`
- `chetanbagul148/eurekaserver:s9`
- `chetanbagul148/accounts:s9`
- `chetanbagul148/cards:s9`
- `chetanbagul148/loans:s9`
- `chetanbagul148/gatewayserver:s9`

Compose files available in the repo:

- `docker-compose/default/docker-compose.yml`
- `docker-compose/qa/docker-compose.yml`
- `docker-compose/prod/docker-compose.yml`

The `default` profile is the one wired for local use. It starts the full stack and publishes the service ports to the host.

### Run With Docker

From the repository root:

```powershell
docker compose -f docker-compose/default/docker-compose.yml up -d
```

To stop the stack:

```powershell
docker compose -f docker-compose/default/docker-compose.yml down
```

After startup, the main entry points are:

- Config Server: `http://localhost:8071`
- Eureka Server: `http://localhost:8070`
- Gateway Server: `http://localhost:8072`
- Accounts Service: `http://localhost:8080`
- Cards Service: `http://localhost:9000`
- Loans Service: `http://localhost:8090`

### Why Docker Hub Is Used

The compose file pulls prebuilt service images from Docker Hub instead of building every service locally. This is useful when you want a consistent runtime image, faster startup, or a clean demonstration environment.

If you want to rebuild and publish a new image, the image tag in the compose file should match the tag pushed to Docker Hub.

## Load Balancing

The gateway uses service discovery and load balancing instead of a fixed host and port mapping for internal routing.

For the accounts flow, the gateway routes:

```text
lb://ACCOUNTS
```

That means the gateway asks Eureka for all registered `accounts` instances and then distributes traffic across them.

To support that in Docker:

- the primary `accounts` container registers as `accounts`
- the second accounts container also registers as `accounts`
- the second container uses a different host port, `8081`, so it can also be reached directly during local testing

This is the mechanism that lets the `accounts` service demonstrate horizontal scaling behind the gateway.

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

The `docker-compose` directory contains `default`, `qa`, and `prod` manifests.

The default compose file maps these container ports:

- `configserver` -> `8071`
- `eurekaserver` -> `8070`
- `accounts` -> `8080`
- `accounts1` -> `8081` for the second accounts instance
- `loans` -> `8090`
- `gatewayserver` -> `8072`
- `cards` -> `9000`

The `accounts1` entry is intentionally registered with the same service name as `accounts` so Eureka and the gateway can load-balance between both instances.

## Notes

- This repository is a workspace of independent services, not a single Maven multi-module build.
- The `accounts` service includes the `CustomerController` lookup endpoint referenced in this request.
- Build outputs such as `target/` are ignored by the root `.gitignore`.
