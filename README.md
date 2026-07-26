# Section-8 Microservices

This workspace contains the microservices for the BankManagment / EazyBank setup. Each service is a standalone Spring Boot project with its own Maven wrapper and source tree.

## Services

| Folder | Purpose |
| --- | --- |
| `accounts` | Customer and account management service |
| `cards` | Card management service |
| `loans` | Loan management service |
| `gatewayserver` | API gateway |
| `eurekaserver` | Service registry |
| `configserver` | Centralized configuration server |
| `docker-compose` | Compose assets for local orchestration |

## Accounts

The `accounts` service exposes the customer-details endpoint defined in [`CustomerController.java`](accounts/src/main/java/com/eazybytes/accounts/controller/CustomerController.java):

```http
GET /api/fetchCustomerDetails?mobileNumber=1234567890
```

Required header:

```http
eazybank-correlation-id: <correlation-id>
```

## Run a service

From the service directory:

```powershell
.\mvnw.cmd spring-boot:run
```

Run tests:

```powershell
.\mvnw.cmd test
```

## Notes

- The repository is organized as a workspace, not a single Maven multi-module build.
- Build outputs such as `target/` are ignored at the repository root.
