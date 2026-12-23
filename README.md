# Book Library Management System

A web-based library management application built with Spring Boot. It provides a browser interface for library work and a REST API for managing books, members, borrowing records, returns, fines, users, and reports. MySQL stores the application data.

## Project Objectives

This project was developed to demonstrate practical skills in Java backend development, including:

- Building RESTful APIs with Spring Boot.
- Designing a relational database with MySQL and JPA entities.
- Implementing authentication and role-based authorization.
- Applying business logic for borrowing, returning, overdue records, and fines.
- Developing a full-stack web application with Thymeleaf, JavaScript, HTML, CSS, and Bootstrap.
- Building searchable, filterable management dashboards and admin reports.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Application architecture](#application-architecture)
- [Main workflows](#main-workflows)
- [Roles and access](#roles-and-access)
- [Portfolio demo walkthrough](#portfolio-demo-walkthrough)
- [Database model](#database-model)
- [Screenshots](#screenshots)
- [Requirements](#requirements)
- [Configuration and setup](#configuration-and-setup)
- [Running the application](#running-the-application)
- [Web pages](#web-pages)
- [REST API overview](#rest-api-overview)
- [Validation and error handling](#validation-and-error-handling)
- [Tests](#tests)
- [Project structure](#project-structure)

## Features

- Manage books, ISBNs, categories, authors, publishers, descriptions, and copy counts.
- Search for books by title or author and browse by category.
- Register and manage library members and their contact information.
- Submit member borrowing requests for librarian/admin approval, then create borrowing records for approved requests.
- Create staff-assisted borrowings, search and filter records, and update eligible due dates.
- Let members place book holds when copies are unavailable; staff can manage the queue and mark a book ready for pickup.
- Process book returns and automatically calculate late-return fines.
- Show the daily fine rate, overdue days, and estimated fine on an active borrowing detail page.
- Record fine payments and view unpaid or paid fines.
- Manage staff login accounts, roles, and enabled or disabled status separately from library member profiles.
- Show members persistent in-app due-date, overdue, and hold-pickup notifications.
- Record staff activity for important circulation and account actions.
- View dashboard totals and reports for books, borrowings, fines, popular books, and member activity. Librarians can view reports; only administrators manage user accounts.
- Authenticate API requests with JSON Web Tokens (JWT).

## Technology stack

| Area | Technology |
| --- | --- |
| Language | Java 25 |
| Application framework | Spring Boot 4.2.0 |
| Web and API | Spring MVC, Spring WebMVC |
| Server-rendered pages | Thymeleaf |
| Persistence | Spring Data JPA and Hibernate |
| Database | MySQL |
| Input validation | Jakarta Bean Validation |
| Security | Spring Security, BCrypt password hashing, JJWT 0.12.6 |
| Front end | Thymeleaf, HTML, CSS, JavaScript, Bootstrap 5, Bootstrap Icons |
| Build | Maven and Maven Wrapper |

## Application architecture

The code follows a layered structure:

1. **Web layer:** MVC controllers return Thymeleaf pages. REST controllers under `/api` accept and return JSON.
2. **Service layer:** Service classes apply business rules, coordinate repository operations, and map entities to response DTOs.
3. **Repository layer:** Spring Data JPA repositories provide database operations, derived queries, and selected custom report queries.
4. **Persistence layer:** JPA entities describe the data stored in MySQL and their relationships.
5. **Presentation layer:** Thymeleaf templates render pages; JavaScript files call APIs and update page content; CSS styles the interface.

Request and response DTOs keep API data separate from the database entities. A global exception handler turns common validation, missing-resource, duplicate-resource, and business-rule errors into HTTP responses.

## Main workflows

### Book management

When a book is created, the system checks that its ISBN is unique and that its category exists. The initial available-copy count is set equal to the total-copy count. When book details are edited, the service preserves the number of copies already on loan and prevents the total-copy count from being reduced below that number.

### Member registration

Registration creates a user with the `MEMBER` role and a linked member profile. Email addresses are normalized to lowercase in the registration flow, and passwords are encoded with BCrypt before being stored. Members receive a generated code in the form `MEM-XXXXXXXX`.

### Borrowing

Members can submit a borrowing request, which starts as `PENDING`. A librarian or administrator can approve or reject it. Approval creates a borrowing record. Staff-assisted borrowing also checks that the due date is in the future, the member is active, and a copy is available. Borrowings use a code in the form `BRW-XXXXXXXX`; creating one decreases the available-copy count. A database lock protects the last copy from being issued twice concurrently.

### Book holds

When no copies are available, a member can join the hold queue. Staff can mark the next eligible hold as ready for pickup. The member receives an in-app notification, and an uncollected hold can expire after its pickup period.

### Returns and fines

When a book is returned, the system prevents a duplicate return, records the return date, marks the borrowing as returned, and increases the available-copy count. If the return is after the due date, the system creates an unpaid fine using this calculation:

```text
fine amount = overdue days x 0.50
```

The UI displays fine amounts in US dollars (`$`). A librarian or administrator can mark an unpaid fine as paid; the payment timestamp is then recorded.

On an active borrowing detail page, members can see the daily rate (`$0.50`), overdue days, and the current estimated fine. The estimate uses the same daily rate as the return service. The final fine is created when staff process the return.

Active borrowings past their due date are presented as `OVERDUE` in borrowing responses and the UI. This is calculated when borrowing data is returned; it does not automatically change the borrowing status stored in the database. Fines are calculated when a late book is returned, not accrued or created automatically each day.

### Dashboard and reports

The dashboard summarizes total books and members, active borrowings, overdue borrowings, and the amount of unpaid fines. Reports include book-copy totals, borrowing trends by month, paid and unpaid fine totals, most borrowed books, and member activity. Several reports accept an optional start and end date; both dates must be supplied together.

### Notifications and staff activity

Members have a persistent in-app notification center for approaching due dates, overdue books, and holds ready for pickup. Scheduled checks create notifications once per event; this project does not send email. Staff activity history records important actions with the staff account, role, action, and affected record so administrators can review operational changes.

## Roles and access

The application defines three roles: `ADMIN`, `LIBRARIAN`, and `MEMBER`. The REST API uses method-level role checks for protected operations.

| Operation | Typical access in the API |
| --- | --- |
| Dashboard | Admin, librarian |
| View books and categories | Admin, librarian, member |
| Create or update books and categories | Admin, librarian |
| Delete books or categories | Admin |
| Create or update member records | Admin, librarian |
| Delete member records | Admin |
| Manage user accounts | Admin |
| Manage borrowing records and process returns | Admin, librarian |
| View own borrowing and fine records | Member |
| View and manage fines / record payments | Admin, librarian |
| View reports | Admin, librarian (read-only) |
| Manage staff user accounts | Admin |
| View staff activity history | Admin |

Login returns a signed JWT with the user's email as its subject and role as a claim. For protected API requests, send it in the HTTP `Authorization` header as `Bearer <token>`. The configured expiration is 86,400,000 milliseconds (24 hours). The login and registration API routes are public. The security configuration also permits the listed browser page routes and static assets; API methods apply their own role checks.

### Portfolio demo walkthrough

For a short interview demonstration:

1. Log in as an administrator and show the dashboard, staff user management, and staff activity history.
2. Show book and category management, then create a borrowing for an active member with an available book copy.
3. Log in as a librarian to demonstrate day-to-day book, member, borrowing, return, and fine-payment tasks, then view reports in read-only mode. Librarians cannot manage user accounts.
4. Log in as a member to show the member-facing borrowing list and personal records.
5. If demonstrating overdue behavior, use an active borrowing whose due date is before today. The UI/API reports it as `OVERDUE`; the database status is not automatically updated, and a fine is created only when the book is returned late.

Use test accounts and sample data only. Do not publish real credentials, JWT signing keys, database passwords, or personal member information in the repository, screenshots, or a portfolio demo.

## Database model

Hibernate maps the following entities to database tables:

| Entity / table | Purpose and relationships |
| --- | --- |
| `User` / `users` | Login identity, email, encoded password, role, and enabled status. |
| `Member` / `members` | Library-member code and profile; one-to-one relationship with a user. |
| `Category` / `categories` | Book classification. A category can be associated with multiple books. |
| `Book` / `books` | Bibliographic details and total and available copies; each book belongs to a category. |
| `Borrowing` / `borrowings` | A borrowing code, member, book, dates, and status. |
| `Fine` / `fines` | Fine amount, overdue days, payment status, and timestamps; one fine is associated with a borrowing. |
| `BorrowingRequestEntity` / `borrowing_requests` | Member borrowing request, requested due date, review status, and optional approved borrowing. |
| `BookHold` / `book_holds` | Member's place in a book queue, pickup status, and optional fulfilled borrowing. |
| `MemberNotification` / `member_notifications` | Persistent in-app notification and read status for a member. |
| `StaffActivity` / `staff_activity_history` | Staff actor, role, action, affected record, summary, and event time. |

Relationships use foreign keys. ISBN, member code, borrowing code, category name, and user email are configured as unique values. Database schema updates are configured through Hibernate's `ddl-auto=update` setting.

### Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o| MEMBER : "has profile"
    CATEGORY ||--o{ BOOK : "contains"
    MEMBER ||--o{ BORROWING : "creates"
    BOOK ||--o{ BORROWING : "is borrowed"
    BORROWING ||--o| FINE : "may have"
    MEMBER ||--o{ BORROWING_REQUEST : "submits"
    BOOK ||--o{ BORROWING_REQUEST : "requested in"
    MEMBER ||--o{ BOOK_HOLD : "places"
    BOOK ||--o{ BOOK_HOLD : "has queue"
    MEMBER ||--o{ MEMBER_NOTIFICATION : "receives"

    USER {
        bigint id PK
        varchar email UK
        varchar password
        varchar role
        boolean enabled
    }

    MEMBER {
        bigint id PK
        bigint user_id FK "unique"
        varchar member_code UK
        varchar status
    }

    CATEGORY {
        bigint id PK
        varchar name UK
    }

    BOOK {
        bigint id PK
        bigint category_id FK
        varchar isbn UK
        int total_copies
        int available_copies
    }

    BORROWING {
        bigint id PK
        varchar borrowing_code UK
        bigint member_id FK
        bigint book_id FK
        date borrowing_date
        date due_date
        date return_date
        varchar status
    }

    FINE {
        bigint id PK
        bigint borrowing_id FK "unique"
        decimal amount
        int overdue_days
        varchar status
        datetime paid_at
    }

    BORROWING_REQUEST {
        bigint id PK
        bigint member_id FK
        bigint book_id FK
        bigint borrowing_id FK "optional, unique"
        date requested_due_date
        varchar status
    }

    BOOK_HOLD {
        bigint id PK
        bigint member_id FK
        bigint book_id FK
        bigint borrowing_id FK "optional, unique"
        varchar status
        datetime pickup_expires_at
    }

    MEMBER_NOTIFICATION {
        bigint id PK
        bigint member_id FK
        varchar type
        varchar event_key UK
        boolean is_read
    }

    STAFF_ACTIVITY {
        bigint id PK
        varchar actor_email
        varchar actor_role
        varchar action
        varchar target_type
        bigint target_id
        datetime occurred_at
    }
```

## Portfolio description

Book Library Management System is a full-stack library application built with Java, Spring Boot, Thymeleaf, JavaScript, and MySQL. It supports role-based access for administrators, librarians, and members, with book circulation, borrowing approvals, reservations, notifications, overdue fines, and read-only library reports.

## Screenshots

### Homepage
![Homepage](screenshots/homepage.png)

### Admin Dashboard
![Admin Dashboard](screenshots/dashboard.png)

### Book Management
![Book Management](screenshots/books.png)

### Category Management
![Category Management](screenshots/categories.png)

### Member Management
![Member Management](screenshots/members.png)

### Borrowing Management
![Borrowing Management](screenshots/borrowings.png)

### Fine Management
![Fine Management](screenshots/fines.png)

### Library Reports
![Library Reports](screenshots/reports.png)

## Requirements

- JDK 25
- MySQL server
- Maven (optional; the included Maven Wrapper can be used instead)

## Configuration and setup

1. Clone or download this repository and open a terminal in the project directory.
2. Create the MySQL database:

   ```sql
   CREATE DATABASE book_library_management;
   ```

3. Configure database access in `src/main/resources/application.properties`. The current defaults use `localhost:3306`, username `root`, and an empty password. Change the username and password to match your local MySQL setup.
4. Set `JWT_SECRET` in the environment. The application expects a Base64-encoded signing key of at least 32 bytes. In PowerShell, generate and set one for the current terminal session:

   ```powershell
   $keyBytes = [byte[]](1..32 | ForEach-Object { Get-Random -Maximum 256 })
   $env:JWT_SECRET = [Convert]::ToBase64String($keyBytes)
   ```

   Keep the generated key private. If it changes, tokens signed with the previous key will no longer validate. Set it again in any new terminal session before starting the application.

## Running the application

On Windows:

```powershell
.\mvnw.cmd spring-boot:run
```

On macOS or Linux:

```bash
./mvnw spring-boot:run
```

The server uses port `8080` by default. Open [http://localhost:8080](http://localhost:8080) in a browser. The database tables are created or updated by Hibernate when the application connects to MySQL.

To build a package:

```bash
./mvnw clean package
```

On Windows, use `mvnw.cmd` in place of `./mvnw`.

## Web pages

The Thymeleaf templates in `src/main/resources/templates` provide pages for the home screen, login and registration, dashboard, books, categories, members, borrowings, fines, users, and reports. Shared navigation and footer fragments are in `templates/fragments`. Page behavior is implemented in corresponding files under `src/main/resources/static/js`, with styles under `src/main/resources/static/css`.

## REST API overview

All JSON API routes use the `/api` prefix. The main endpoint groups are:

| Endpoint group | Purpose |
| --- | --- |
| `/api/auth` | Register a member and log in to obtain a JWT. |
| `/api/books` | Create, list, view, update, delete, search, and filter books by category. |
| `/api/categories` | Create, list, view, update, delete, and search categories. |
| `/api/members` | Create, list, view, update, delete, and search members. |
| `/api/borrowings` | Create and manage borrowings, submit or review member requests, search, filter, and update due dates. Includes member-specific routes. |
| `/api/book-holds` | Join or view a hold queue, manage ready-for-pickup holds, and check out a ready hold. |
| `/api/returns` | Return a book for a borrowing record. |
| `/api/fines` | List, view, filter, and pay fines. Includes member-specific routes. |
| `/api/notifications` | View member notifications and mark them as read. |
| `/api/users` | Search and manage user accounts and account status. |
| `/api/dashboard` | Retrieve dashboard summary data. |
| `/api/reports` | Retrieve summaries, book totals, borrowing trends, fine totals, top books, and member activity. |
| `/api/staff-activity` | Read the latest staff activity records (administrator access). |

For example, login is a `POST` request to `/api/auth/login` with a JSON body:

```json
{
  "email": "member@example.com",
  "password": "your-password"
}
```

The response contains a token, token type, email, name, and role. Include the returned token in the `Authorization: Bearer <token>` header for protected API calls. Request DTOs and controller mappings in `src/main/java/com/library/management` define the complete request fields and routes.

## Validation and error handling

Request DTOs use Jakarta Validation annotations for required values, email format, string lengths, numeric limits, and future due dates where validation is applied. Service methods also enforce business rules such as unique ISBNs, active membership, available inventory, and valid return or payment state.

Common API responses include `400 Bad Request` for invalid input, `401 Unauthorized` for missing or invalid authentication, `403 Forbidden` for insufficient role access, `404 Not Found` for missing resources, and `409 Conflict` for duplicate resources or conflicting state. Unexpected errors are returned as `500 Internal Server Error` responses.

## Tests

The test suite includes application context loading, authentication and home view controller tests, report repository queries, user service tests, and borrowing overdue-status tests. Run the suite with:

```bash
./mvnw test
```

Use `mvnw.cmd test` on Windows.

## Project structure

```text
src/
|-- main/
|   |-- java/com/library/management/
|   |   |-- config/         # Spring and security configuration
|   |   |-- controller/     # Page and REST controllers
|   |   |-- dto/            # API request and response objects
|   |   |-- entity/         # JPA entities
|   |   |-- enums/          # Roles and status values
|   |   |-- exception/      # Exceptions and API error handling
|   |   |-- repository/     # Spring Data repositories
|   |   |-- security/       # JWT authentication components
|   |   `-- service/        # Business services and implementations
|   `-- resources/
|       |-- static/         # CSS, JavaScript, and images
|       |-- templates/      # Thymeleaf pages and fragments
|       `-- application.properties
`-- test/java/              # Automated tests
```

## Notes

- `spring.jpa.show-sql=true` is enabled in the current configuration, so Hibernate SQL statements are written to application logs.
- Change the local database credentials and keep `JWT_SECRET` outside source control when deploying the application.
- Schema generation is configured for development convenience with `ddl-auto=update`; production deployments should use a deliberate database migration process.
