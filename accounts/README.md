# Accounts Service

This project is a Spring Boot microservice for customer account data. It exposes a customer-details endpoint that returns customer and related account information using a mobile number and correlation id.

## Stack

| Area | Technology |
| --- | --- |
| Language | Java 21 |
| Framework | Spring Boot 4.0.0 |
| Web | Spring Web MVC |
| Persistence | Spring Data JPA |
| Database | H2 |
| Service discovery | Eureka Client |
| Config | Spring Cloud Config |
| API docs | Springdoc OpenAPI |

## Run

From the project root:

```powershell
.\mvnw.cmd spring-boot:run
```

Run tests:

```powershell
.\mvnw.cmd test
```

The application listens on `http://localhost:8080`.

## API

Base path: `http://localhost:8080/api`

### Fetch customer details

```http
GET /api/fetchCustomerDetails?mobileNumber=1234567890
```

Required header:

```http
eazybank-correlation-id: <correlation-id>
```

`mobileNumber` must contain exactly 10 digits.

## Notes

- The service is configured to use the `prod` Spring profile by default.
- H2 console is enabled in the application configuration.
- The endpoint in `CustomerController` is the customer lookup entry point.
