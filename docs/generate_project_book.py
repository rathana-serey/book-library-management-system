from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
from xml.etree.ElementTree import Element, SubElement, tostring
from html import escape
import re
import struct
import zlib


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "Book_Library_Management_System_Project_Book.docx"
MEDIA = "word/media"
FIGURES = {}


def svg_shell(title, body, width=900, height=470):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">
<defs><style>
text {{ font-family: Arial, sans-serif; fill: #24324a; }}
.small {{ font-size: 14px; }} .label {{ font-size: 17px; font-weight: 600; }}
.title {{ font-size: 25px; font-weight: 700; }} .muted {{ fill: #66758b; }}
.white {{ fill: #ffffff; }} .card {{ fill: #ffffff; stroke: #dce4ef; stroke-width: 2; }}
.blue {{ fill: #2457d6; }} .teal {{ fill: #0ca6a6; }} .orange {{ fill: #f2a541; }}
</style></defs>
<rect width="100%" height="100%" rx="22" fill="#f2f5fa"/>
<text x="32" y="44" class="title">{escape(title)}</text>
{body}</svg>'''


def dashboard_svg():
    body = '''<rect x="22" y="68" width="856" height="374" rx="14" fill="#fff" stroke="#dce4ef"/>
<rect x="22" y="68" width="170" height="374" rx="14" fill="#162947"/>
<text x="43" y="104" class="label white">LIBRARY</text><text x="43" y="127" class="small white">Management</text>
<text x="45" y="174" class="small white">Dashboard</text><text x="45" y="211" class="small white">Books</text>
<text x="45" y="248" class="small white">Members</text><text x="45" y="285" class="small white">Borrowings</text>
<text x="45" y="322" class="small white">Fines</text><text x="45" y="359" class="small white">Reports</text>
<text x="216" y="105" class="label">Library dashboard</text><text x="216" y="128" class="small muted">A quick view of current library activity</text>
<rect x="214" y="148" width="150" height="78" rx="10" fill="#edf2ff"/><text x="230" y="178" class="small muted">BOOKS</text><text x="230" y="207" class="title">142</text>
<rect x="377" y="148" width="150" height="78" rx="10" fill="#e8f8f5"/><text x="393" y="178" class="small muted">MEMBERS</text><text x="393" y="207" class="title">44</text>
<rect x="540" y="148" width="150" height="78" rx="10" fill="#fff5e8"/><text x="556" y="178" class="small muted">ON LOAN</text><text x="556" y="207" class="title">28</text>
<rect x="703" y="148" width="150" height="78" rx="10" fill="#fff0ee"/><text x="719" y="178" class="small muted">OVERDUE</text><text x="719" y="207" class="title">13</text>
<rect x="214" y="246" width="390" height="170" rx="10" class="card"/><text x="232" y="276" class="label">Borrowing activity</text>
<line x1="248" y1="384" x2="575" y2="384" stroke="#cdd7e5"/><line x1="248" y1="308" x2="248" y2="384" stroke="#cdd7e5"/>
<polyline points="260,365 315,348 370,356 425,322 480,333 535,296 575,310" fill="none" stroke="#2457d6" stroke-width="5"/>
<circle cx="315" cy="348" r="5" fill="#0ca6a6"/><circle cx="425" cy="322" r="5" fill="#0ca6a6"/><circle cx="535" cy="296" r="5" fill="#0ca6a6"/>
<rect x="620" y="246" width="233" height="170" rx="10" class="card"/><text x="639" y="276" class="label">Library operations</text>
<text x="639" y="310" class="small">Books and categories</text><text x="639" y="340" class="small">Member accounts</text><text x="639" y="370" class="small">Returns and fines</text><text x="639" y="400" class="small">Reports</text>'''
    return svg_shell("A visual guide to the library system", body)


def modules_svg():
    labels = [(70, 120, "CATALOG", "Books + categories", "#e9efff"), (330, 120, "MEMBERS", "Member profiles", "#e5f7f3"),
              (590, 120, "CIRCULATION", "Loans + returns", "#fff2df"), (200, 300, "FINES", "Overdue payments", "#ffeae7"),
              (470, 300, "INSIGHTS", "Dashboard + reports", "#f1eaff")]
    body = ""
    for x, y, title, desc, color in labels:
        body += f'<rect x="{x}" y="{y}" width="220" height="100" rx="16" fill="{color}" stroke="#dce4ef" stroke-width="2"/><text x="{x+18}" y="{y+38}" class="label">{title}</text><text x="{x+18}" y="{y+70}" class="small muted">{desc}</text>'
    body += '<path d="M180 222 L280 292 M440 222 L360 292 M700 222 L580 292" stroke="#8797ad" stroke-width="3" fill="none"/><text x="32" y="440" class="small muted">Connected workflows share book availability, member identity, and borrowing history.</text>'
    return svg_shell("Main functional areas", body)


def architecture_svg():
    rows = [(90, "Browser user", "Thymeleaf pages | HTML, CSS, JavaScript", "#e9efff"),
            (180, "Controllers", "Page routes | JSON REST endpoints", "#e5f7f3"),
            (270, "Services", "Validation | borrowing rules | fine calculation", "#fff2df"),
            (360, "Repositories + MySQL", "Spring Data JPA | Hibernate entities", "#f1eaff")]
    body = ""
    for y, head, sub, fill in rows:
        body += f'<rect x="170" y="{y}" width="560" height="62" rx="12" fill="{fill}" stroke="#d5deeb" stroke-width="2"/><text x="192" y="{y+26}" class="label">{head}</text><text x="415" y="{y+26}" class="small">{sub}</text>'
    for y in (154, 244, 334):
        body += f'<path d="M450 {y} L450 {y+23}" stroke="#2457d6" stroke-width="4"/><path d="M442 {y+16} L450 {y+24} L458 {y+16}" fill="none" stroke="#2457d6" stroke-width="4"/>'
    body += '<text x="752" y="220" class="small muted">JWT checks</text><path d="M730 214 L815 214" stroke="#f2a541" stroke-width="3" stroke-dasharray="7 6"/>'
    return svg_shell("How a request moves through the application", body)


def erd_svg():
    boxes = [(35, 95, "USER", ["id (PK)", "email (unique)", "role", "password"]),
             (335, 95, "MEMBER", ["id (PK)", "user_id (FK, unique)", "member_code", "status"]),
             (635, 95, "BORROWING", ["id (PK)", "member_id (FK)", "book_id (FK)", "due_date / status"]),
             (335, 300, "BOOK", ["id (PK)", "category_id (FK)", "ISBN (unique)", "copy counts"]),
             (635, 300, "FINE", ["id (PK)", "borrowing_id (FK)", "amount", "payment status"]),
             (35, 300, "CATEGORY", ["id (PK)", "name (unique)", "description"])]
    body = ""
    for x, y, name, lines in boxes:
        body += f'<rect x="{x}" y="{y}" width="230" height="142" rx="12" fill="#fff" stroke="#8ea2bd" stroke-width="2"/><path d="M{x} {y+38} H{x+230}" stroke="#8ea2bd" stroke-width="2"/><text x="{x+14}" y="{y+26}" class="label">{name}</text>'
        for i, line in enumerate(lines):
            body += f'<text x="{x+14}" y="{y+65+i*20}" class="small">{escape(line)}</text>'
    body += '<path d="M265 166 H335 M565 166 H635 M750 237 V300 M565 370 H635 M265 370 H335" stroke="#2457d6" stroke-width="3" fill="none"/><text x="273" y="151" class="small muted">1:1</text><text x="572" y="151" class="small muted">1:N</text><text x="760" y="275" class="small muted">1:1</text><text x="570" y="355" class="small muted">1:N</text><text x="273" y="355" class="small muted">1:N</text>'
    return svg_shell("Simplified database relationship diagram", body, 900, 500)


def catalog_svg():
    body = '''<rect x="24" y="68" width="852" height="374" rx="14" fill="#fff" stroke="#dce4ef"/>
<rect x="24" y="68" width="852" height="58" rx="14" fill="#162947"/><text x="48" y="105" class="label white">Books</text><rect x="650" y="82" width="200" height="32" rx="9" fill="#fff"/><text x="666" y="104" class="small muted">Search title or author</text>
<rect x="48" y="150" width="245" height="260" rx="12" fill="#f6f8fc" stroke="#e0e6ef"/><rect x="67" y="169" width="207" height="112" rx="8" fill="#d8e4f5"/><text x="96" y="222" class="label">Book cover</text><text x="67" y="315" class="label">Clean Code</text><text x="67" y="342" class="small muted">Robert C. Martin</text><text x="67" y="370" class="small">Category: Programming</text><text x="67" y="395" class="small">Available: 3 of 5</text>
<rect x="326" y="150" width="245" height="260" rx="12" fill="#f6f8fc" stroke="#e0e6ef"/><rect x="345" y="169" width="207" height="112" rx="8" fill="#e5f2e9"/><text x="377" y="222" class="label">Book cover</text><text x="345" y="315" class="label">Effective Java</text><text x="345" y="342" class="small muted">Joshua Bloch</text><text x="345" y="370" class="small">Category: Programming</text><text x="345" y="395" class="small">Available: 1 of 4</text>
<rect x="604" y="150" width="245" height="260" rx="12" fill="#f6f8fc" stroke="#e0e6ef"/><rect x="623" y="169" width="207" height="112" rx="8" fill="#fff0df"/><text x="654" y="222" class="label">Book cover</text><text x="623" y="315" class="label">The Pragmatic</text><text x="623" y="342" class="small muted">Andrew Hunt</text><text x="623" y="370" class="small">Category: Software</text><text x="623" y="395" class="small">Available: 2 of 2</text>'''
    return svg_shell("Illustrative book catalog screen", body)


def flow_svg():
    items = [(25, "1. Select", "active member + book", "#e9efff"), (250, "2. Validate", "future due date + stock", "#e5f7f3"),
             (475, "3. Borrow", "save loan; reduce stock", "#fff2df"), (700, "4. Return", "restore stock; assess lateness", "#ffeae7")]
    body = ""
    for x, head, desc, fill in items:
        body += f'<rect x="{x}" y="170" width="180" height="125" rx="16" fill="{fill}" stroke="#d5deeb" stroke-width="2"/><text x="{x+15}" y="210" class="label">{head}</text><text x="{x+15}" y="245" class="small">{desc}</text>'
    for x in (207, 432, 657):
        body += f'<path d="M{x} 232 H{x+32}" stroke="#2457d6" stroke-width="4"/><path d="M{x+24} 224 L{x+32} 232 L{x+24} 240" fill="none" stroke="#2457d6" stroke-width="4"/>'
    body += '<rect x="105" y="340" width="690" height="74" rx="12" fill="#fff" stroke="#dce4ef" stroke-width="2"/><text x="128" y="370" class="label">Late return?</text><text x="280" y="370" class="small">overdue days x 0.50 = unpaid fine</text><text x="128" y="397" class="small muted">Fine is recorded for staff to mark paid later.</text>'
    return svg_shell("Borrowing and return lifecycle", body)


def reports_svg():
    body = '''<rect x="30" y="70" width="840" height="365" rx="14" fill="#fff" stroke="#dce4ef"/>
<text x="55" y="112" class="label">Reports</text><text x="55" y="137" class="small muted">Choose a date range to review library activity</text>
<rect x="55" y="160" width="230" height="100" rx="12" fill="#edf2ff"/><text x="73" y="194" class="small muted">BOOK COPIES</text><text x="73" y="232" class="label">Total | available | loaned</text>
<rect x="315" y="160" width="230" height="100" rx="12" fill="#e5f7f3"/><text x="333" y="194" class="small muted">FINE TOTALS</text><text x="333" y="232" class="label">Paid | unpaid</text>
<rect x="575" y="160" width="260" height="100" rx="12" fill="#fff2df"/><text x="593" y="194" class="small muted">TOP BOOKS</text><text x="593" y="232" class="label">Most borrowed titles</text>
<text x="60" y="302" class="small">Borrowing trend</text><line x1="60" y1="398" x2="480" y2="398" stroke="#cdd7e5"/><rect x="100" y="350" width="45" height="48" fill="#2457d6"/><rect x="175" y="325" width="45" height="73" fill="#0ca6a6"/><rect x="250" y="339" width="45" height="59" fill="#2457d6"/><rect x="325" y="305" width="45" height="93" fill="#0ca6a6"/><rect x="400" y="316" width="45" height="82" fill="#2457d6"/>
<rect x="520" y="286" width="315" height="124" rx="10" fill="#f6f8fc"/><text x="540" y="318" class="label">Member activity</text><text x="540" y="350" class="small">Rank members by borrowing count</text><text x="540" y="380" class="small muted">Limit can be set from 1 to 50</text>'''
    return svg_shell("Illustrative dashboard and reports view", body)


def security_svg():
    body = '''<rect x="55" y="142" width="180" height="110" rx="14" fill="#e9efff" stroke="#d5deeb" stroke-width="2"/><text x="78" y="183" class="label">Login</text><text x="78" y="215" class="small">email + password</text>
<rect x="360" y="142" width="180" height="110" rx="14" fill="#e5f7f3" stroke="#d5deeb" stroke-width="2"/><text x="383" y="183" class="label">JWT token</text><text x="383" y="215" class="small">signed; 24 hours</text>
<rect x="665" y="142" width="180" height="110" rx="14" fill="#fff2df" stroke="#d5deeb" stroke-width="2"/><text x="688" y="183" class="label">Protected API</text><text x="688" y="215" class="small">role check</text>
<path d="M235 197 H360 M540 197 H665" stroke="#2457d6" stroke-width="4"/><path d="M348 189 L360 197 L348 205 M653 189 L665 197 L653 205" fill="none" stroke="#2457d6" stroke-width="4"/>
<rect x="160" y="310" width="580" height="85" rx="14" fill="#fff" stroke="#dce4ef" stroke-width="2"/><text x="185" y="344" class="label">Password handling</text><text x="185" y="375" class="small">BCrypt hashes stored passwords; raw passwords are not stored.</text>'''
    return svg_shell("Authentication and authorization", body)


def add_figure(name, svg):
    FIGURES[name] = svg.encode("utf-8")


for key, fn in [("dashboard", dashboard_svg), ("modules", modules_svg), ("architecture", architecture_svg),
                ("erd", erd_svg), ("catalog", catalog_svg), ("flow", flow_svg), ("reports", reports_svg),
                ("security", security_svg)]:
    add_figure(key, fn())


PAGES = [
    {
        "title": "BOOK LIBRARY MANAGEMENT SYSTEM",
        "subtitle": "A Project Book | Spring Boot, MySQL, and Web Application Design",
        "figure": ("dashboard", "Figure 1. Conceptual dashboard illustration based on the project's dashboard metrics and page modules."),
        "body": [
            ("lead", "A practical guide to the design, features, and implementation of a digital library application."),
            ("p", "This book introduces the Book Library Management System developed with Java and Spring Boot. It explains how the application organizes a library catalog, member accounts, borrowing activity, returns, fines, and reports."),
            ("callout", "Visual note: The figures in this book are explanatory illustrations built from the project's actual code and page features. They are not screenshots of a running installation."),
            ("p", "Project technology: Java 25 | Spring Boot 4.2.0 | Spring Data JPA | Thymeleaf | MySQL | Spring Security and JWT"),
        ],
    },
    {
        "title": "1. Project background and purpose",
        "body": [
            ("p", "A library must keep reliable records of its books, members, and loans. When these records are scattered across paper forms or separate spreadsheets, staff can spend time checking whether a copy is available, finding a member's borrowing history, or calculating a late return. This project brings those routine operations into one web application."),
            ("h2", "Project objectives"),
            ("bullet", "Maintain a searchable catalog of books and categories."),
            ("bullet", "Register members and connect their profiles to login accounts."),
            ("bullet", "Record borrowing and return events while keeping copy availability updated."),
            ("bullet", "Calculate overdue fines consistently and record payment status."),
            ("bullet", "Present useful totals and activity reports to library administrators."),
            ("h2", "Project scope"),
            ("p", "The application includes a browser-based interface and a JSON API. Its data is stored in MySQL through JPA. It models physical book copies as totals and available counts; reservations, subscription billing, barcode scanning, and online payments are not represented in the current implementation."),
            ("p", "The system is designed around three roles: administrators, librarians, and members. Their permissions reflect common library responsibilities: members can view their own activity, while staff handle circulation and administrators manage users and reports."),
        ],
    },
    {
        "title": "2. Features at a glance",
        "figure": ("modules", "Figure 2. The major feature areas and the records that connect their workflows."),
        "body": [
            ("p", "The application is divided into feature areas that share information. A book belongs to a category; a borrowing links one book with one member; a late return can create a fine. This means that circulation events update both the borrowing history and the catalog's available-copy count."),
            ("h2", "Catalog and member administration"),
            ("p", "Staff can create, edit, search, and view books and categories. Book records include title, ISBN, author, publisher, publication year, description, cover-image URL, and copy counts. Member records connect contact and membership details to a user account."),
            ("h2", "Circulation and reporting"),
            ("p", "Borrowing records include a unique borrowing code, dates, and a status. Returns restore inventory; late returns produce a fine record. The dashboard summarizes current activity, while administrator reports can show date-filtered trends, fine totals, top books, and member activity."),
            ("callout", "A shared service layer enforces the main rules, so the browser interface and API use the same core operations."),
        ],
    },
    {
        "title": "3. Application architecture",
        "figure": ("architecture", "Figure 3. Typical request flow from the browser through Spring MVC and services to MySQL."),
        "body": [
            ("p", "The project uses a layered Spring application. A browser page or API client sends a request to a controller. The controller delegates business operations to a service, and the service uses repositories to read or update entities in MySQL. For API responses, service code maps entities into response DTOs."),
            ("h2", "Why separate layers?"),
            ("p", "Controllers focus on HTTP and page navigation. Services hold rules such as checking stock before a loan. Repositories encapsulate database access. This separation makes each part easier to understand and helps prevent business rules from being duplicated across screens."),
            ("p", "Thymeleaf templates render server-side pages. JavaScript in the static resources supports interactive page behavior and API calls. Spring Data JPA and Hibernate handle object-relational persistence, while custom repository queries support selected reports."),
            ("p", "The global exception handler translates known failures into API responses. Examples include invalid input, a missing record, a duplicate ISBN, or a conflicting operation such as attempting to pay a fine twice."),
        ],
    },
    {
        "title": "4. Data model and relationships",
        "figure": ("erd", "Figure 4. Simplified entity relationship diagram. PK means primary key; FK means foreign key."),
        "body": [
            ("p", "The database model represents six main entity types. User stores login identity and role. Member adds library membership details and connects one-to-one with a user. Category organizes books, and each book references one category."),
            ("p", "Borrowing records connect a member with a book and store issue, due, and return dates. A fine is linked one-to-one with a borrowing, recording overdue days, amount, payment status, and timestamps. Unique database constraints protect key identifiers such as email, ISBN, member code, borrowing code, and category name."),
            ("h2", "Inventory as data"),
            ("p", "Each book stores total copies and available copies. The number currently on loan is derived as total copies minus available copies. When staff update a book's total, the service preserves the borrowed count and rejects a new total below it. Borrowing reduces availability by one; return increases it by one."),
            ("callout", "The diagram is simplified for learning. The Java entity classes and JPA annotations define the complete persisted fields and constraints."),
        ],
    },
    {
        "title": "5. Book catalog and categories",
        "figure": ("catalog", "Figure 5. Illustrative catalog layout showing searchable books, categories, and availability."),
        "body": [
            ("p", "The catalog is the foundation of circulation. A book request must include a title, ISBN, author, total-copy count, and category. Optional information includes publisher, publication year, description, and cover-image URL. The service checks that the ISBN is not already in use and that the referenced category exists."),
            ("p", "Staff can retrieve all books, open an individual book record, search by title or author, and filter by category. The API returns a BookResponse rather than exposing the JPA entity directly. The response includes category information and availability so the interface can present a useful summary."),
            ("h2", "Category management"),
            ("p", "Categories have a name and optional description. Category names are checked without regard to letter case when adding or updating, which helps avoid duplicates such as 'History' and 'history'. Categories can be searched by name."),
            ("p", "Cover art is represented by an image URL field. The project stores that URL as book metadata; it does not include a separate image upload service."),
        ],
    },
    {
        "title": "6. Members, accounts, and roles",
        "figure": ("security", "Figure 6. Login creates a JWT used by protected API calls; BCrypt is used for stored passwords."),
        "body": [
            ("p", "A member profile is associated with a user account. Public registration creates a MEMBER account and its profile. Staff-managed member creation also creates an account, while member codes are generated in the form MEM-XXXXXXXX. Users have full names, unique email addresses, encoded passwords, a role, and an enabled flag."),
            ("h2", "Authentication"),
            ("p", "At login, Spring Security checks the submitted email and password. On success, JwtService issues a signed token containing the email as its subject and the role as a claim. The configured token lifetime is 24 hours. A request sends the token in the Authorization header using the Bearer scheme."),
            ("h2", "Authorization"),
            ("p", "Method-level role checks protect API operations. Members can view their own borrowing and fine records; librarians and administrators perform circulation tasks; administrative user management and reports are limited to administrators. Passwords are encoded using BCrypt before storage."),
            ("callout", "The signing secret is supplied through the JWT_SECRET environment variable. It should be kept private and configured separately for each deployment."),
        ],
    },
    {
        "title": "7. Borrowing, returns, and fines",
        "figure": ("flow", "Figure 7. Circulation lifecycle. The current service creates a fine when a returned loan is late."),
        "body": [
            ("p", "A borrowing request includes a member ID, book ID, and due date. The service requires a future due date, an existing active member, and at least one available copy. It creates a unique BRW-XXXXXXXX code, records the borrowing date, sets the status to BORROWED, and decreases the book's available-copy count."),
            ("p", "Staff can search borrowing records and filter them by status. Only an active BORROWED record can have its due date changed. A return records today's date, marks the record RETURNED, and restores one available copy. Duplicate returns and inventory counts above the total are rejected."),
            ("h2", "Fine calculation"),
            ("p", "The return service compares the return date with the due date. When the return is late, it calculates the overdue day count and creates an UNPAID fine at a rate of 0.50 per overdue day. The source code does not define the currency. Staff can mark an unpaid fine as PAID, which records a paid-at timestamp."),
            ("p", "These operations are transactional service methods, helping keep related record and inventory updates together."),
        ],
    },
    {
        "title": "8. Dashboard and reports",
        "figure": ("reports", "Figure 8. Illustrative summary cards, borrowing trend, and member activity report."),
        "body": [
            ("p", "The dashboard provides a quick operational view: total books, total members, active borrowings, overdue books, and unpaid fine amount. Overdue counts are based on active borrowings whose due dates are before the current date."),
            ("p", "The report API provides a summary, book-copy overview, monthly borrowing trend, paid and unpaid fine totals, top borrowed titles, and member activity. Report requests may accept startDate and endDate together. The controller validates that both are supplied or both are omitted, and that the start does not follow the end."),
            ("p", "Top-book and member-activity reports accept a limit from 1 to 50, with a default of five. Repository queries aggregate borrowing records and order results by activity. Administrators are required for report API access."),
            ("h2", "Using reports responsibly"),
            ("p", "Reports summarize the records currently stored in the database. Their accuracy depends on staff keeping catalog, borrowing, and return data up to date. The application does not provide a reservation count in its current report model; reserved copies are represented as zero."),
        ],
    },
    {
        "title": "9. Running, testing, and future work",
        "body": [
            ("h2", "Local setup"),
            ("p", "The project requires JDK 25 and MySQL. Create a database named book_library_management, update the connection credentials in application.properties, and set JWT_SECRET to a Base64-encoded signing key. Run the application with .\\mvnw.cmd spring-boot:run on Windows or ./mvnw spring-boot:run on macOS and Linux. The default web port is 8080."),
            ("h2", "Testing"),
            ("p", "The repository contains tests for application context loading, selected controllers, a user service implementation, and a report repository. The Maven Wrapper can run them with .\\mvnw.cmd test on Windows or ./mvnw test on macOS and Linux. This book describes the test suite present in the repository; it does not claim that tests were executed while preparing the document."),
            ("h2", "Conclusion and possible extensions"),
            ("p", "The project demonstrates a full-stack Java application with MVC pages, REST endpoints, role-aware access, relational persistence, and practical circulation rules. Useful future additions could include reservation management, automated reminders, configurable fine rates and currency, database migrations, audit history, and richer integration tests."),
            ("callout", "Before production use, configure secure database credentials and JWT secrets, review public page access, and replace automatic schema updates with a controlled migration process."),
            ("p", "Source of truth: project source files, templates, static assets, application.properties, pom.xml, and tests in this repository."),
        ],
    },
]


def run(parent, text, bold=False, italic=False, color=None, size=None):
    r = SubElement(parent, "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}r")
    rp = SubElement(r, "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}rPr")
    if bold:
        SubElement(rp, "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}b")
    if italic:
        SubElement(rp, "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}i")
    if color:
        SubElement(rp, "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}color", {"{http://schemas.openxmlformats.org/wordprocessingml/2006/main}val": color})
    if size:
        SubElement(rp, "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}sz", {"{http://schemas.openxmlformats.org/wordprocessingml/2006/main}val": str(size)})
    t = SubElement(r, "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t")
    if text[:1].isspace() or text[-1:].isspace():
        t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    t.text = text
    return r


def paragraph(parent, text="", style=None, align=None, before=0, after=120, keep=False):
    w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    p = SubElement(parent, f"{{{w}}}p")
    pp = SubElement(p, f"{{{w}}}pPr")
    if style:
        SubElement(pp, f"{{{w}}}pStyle", {f"{{{w}}}val": style})
    if align:
        SubElement(pp, f"{{{w}}}jc", {f"{{{w}}}val": align})
    spacing = SubElement(pp, f"{{{w}}}spacing", {f"{{{w}}}before": str(before), f"{{{w}}}after": str(after), f"{{{w}}}line": "276", f"{{{w}}}lineRule": "auto"})
    if keep:
        SubElement(pp, f"{{{w}}}keepNext")
    if text:
        run(p, text)
    return p


def picture(parent, png_rid, svg_rid, name, caption):
    w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    wp = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
    a = "http://schemas.openxmlformats.org/drawingml/2006/main"
    pic = "http://schemas.openxmlformats.org/drawingml/2006/picture"
    rns = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    p = SubElement(parent, f"{{{w}}}p")
    ppr = SubElement(p, f"{{{w}}}pPr")
    SubElement(ppr, f"{{{w}}}jc", {f"{{{w}}}val": "center"})
    drawing = SubElement(SubElement(p, f"{{{w}}}r"), f"{{{w}}}drawing")
    inline = SubElement(drawing, f"{{{wp}}}inline", {"distT":"0", "distB":"0", "distL":"0", "distR":"0"})
    SubElement(inline, f"{{{wp}}}extent", {"cx":"5486400", "cy":"2865120"})
    SubElement(inline, f"{{{wp}}}docPr", {"id":"1", "name":name, "descr":caption})
    graphic = SubElement(inline, f"{{{a}}}graphic")
    data = SubElement(graphic, f"{{{a}}}graphicData", {"uri":pic})
    pict = SubElement(data, f"{{{pic}}}pic")
    nv = SubElement(pict, f"{{{pic}}}nvPicPr")
    SubElement(nv, f"{{{pic}}}cNvPr", {"id":"0", "name":name})
    SubElement(nv, f"{{{pic}}}cNvPicPr")
    fill = SubElement(pict, f"{{{pic}}}blipFill")
    blip = SubElement(fill, f"{{{a}}}blip", {f"{{{rns}}}embed":png_rid})
    extlst = SubElement(blip, f"{{{a}}}extLst")
    ext = SubElement(extlst, f"{{{a}}}ext", {"uri":"{96DAC541-7B7A-43D3-8B79-37D633B846F1}"})
    asvg = "http://schemas.microsoft.com/office/drawing/2016/SVG/main"
    SubElement(ext, f"{{{asvg}}}svgBlip", {f"{{{rns}}}embed":svg_rid})
    stretch = SubElement(fill, f"{{{a}}}stretch")
    SubElement(stretch, f"{{{a}}}fillRect")
    sp = SubElement(pict, f"{{{pic}}}spPr")
    xfrm = SubElement(sp, f"{{{a}}}xfrm")
    SubElement(xfrm, f"{{{a}}}off", {"x":"0", "y":"0"})
    SubElement(xfrm, f"{{{a}}}ext", {"cx":"5486400", "cy":"2865120"})
    geom = SubElement(sp, f"{{{a}}}prstGeom", {"prst":"rect"})
    SubElement(geom, f"{{{a}}}avLst")
    cp = paragraph(parent, caption, "Caption", "center", after=180)
    for r in list(cp):
        for ch in list(r):
            pass


def make_document():
    w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    root = Element(f"{{{w}}}document", {"xmlns:r":"http://schemas.openxmlformats.org/officeDocument/2006/relationships", "xmlns:wp":"http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing", "xmlns:a":"http://schemas.openxmlformats.org/drawingml/2006/main", "xmlns:pic":"http://schemas.openxmlformats.org/drawingml/2006/picture", "xmlns:asvg":"http://schemas.microsoft.com/office/drawing/2016/SVG/main"})
    body = SubElement(root, f"{{{w}}}body")
    rels = []
    image_index = 1
    for page_index, page in enumerate(PAGES):
        if page_index:
            p = SubElement(body, f"{{{w}}}p")
            r = SubElement(p, f"{{{w}}}r")
            SubElement(r, f"{{{w}}}br", {f"{{{w}}}type":"page"})
        if page_index == 0:
            paragraph(body, "PROJECT DOCUMENTATION", "Subtitle", "center", before=900, after=240)
            paragraph(body, page["title"], "Title", "center", after=260)
            paragraph(body, page["subtitle"], "Subtitle", "center", after=220)
            paragraph(body, "A 10-page illustrated introduction", "Subtitle", "center", after=340)
        else:
            paragraph(body, page["title"], "Heading1", after=180, keep=True)
        if page.get("figure"):
            key, caption = page["figure"]
            png_rid = f"rId{image_index}"
            svg_rid = f"rId{image_index + 1}"
            rels.append((png_rid, f"media/{key}.png"))
            rels.append((svg_rid, f"media/{key}.svg"))
            picture(body, png_rid, svg_rid, f"{key}.svg", caption)
            image_index += 2
        for kind, content in page["body"]:
            if kind == "h2":
                paragraph(body, content, "Heading2", before=100, after=60, keep=True)
            elif kind == "bullet":
                p = paragraph(body, "•  " + content, "Normal", after=45)
            elif kind == "lead":
                p = paragraph(body, content, "Lead", after=140)
            elif kind == "callout":
                p = paragraph(body, "NOTE  " + content, "Callout", before=80, after=100)
            else:
                paragraph(body, content, "Normal", after=105)
    sect = SubElement(body, f"{{{w}}}sectPr")
    SubElement(sect, f"{{{w}}}pgSz", {f"{{{w}}}w":"12240", f"{{{w}}}h":"15840"})
    SubElement(sect, f"{{{w}}}pgMar", {f"{{{w}}}top":"900", f"{{{w}}}right":"900", f"{{{w}}}bottom":"900", f"{{{w}}}left":"900", f"{{{w}}}header":"450", f"{{{w}}}footer":"450", f"{{{w}}}gutter":"0"})
    document_xml = tostring(root, encoding="utf-8", xml_declaration=True)

    style_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="21"/><w:color w:val="26354A"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="21"/><w:color w:val="26354A"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:pPr><w:spacing w:before="100" w:after="180"/></w:pPr><w:rPr><w:rFonts w:ascii="Aptos Display" w:hAnsi="Aptos Display"/><w:b/><w:sz w:val="38"/><w:color w:val="162947"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="24"/><w:color w:val="526782"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="80" w:after="150"/></w:pPr><w:rPr><w:rFonts w:ascii="Aptos Display" w:hAnsi="Aptos Display"/><w:b/><w:sz w:val="30"/><w:color w:val="162947"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="90" w:after="50"/></w:pPr><w:rPr><w:b/><w:sz w:val="23"/><w:color w:val="2457D6"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Lead"><w:name w:val="Lead"/><w:rPr><w:b/><w:sz w:val="25"/><w:color w:val="2457D6"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Callout"><w:name w:val="Callout"/><w:pPr><w:ind w:left="180" w:right="180"/><w:spacing w:before="100" w:after="110"/></w:pPr><w:rPr><w:sz w:val="19"/><w:color w:val="526782"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="Caption"/><w:rPr><w:i/><w:sz w:val="17"/><w:color w:val="66758B"/></w:rPr></w:style>
</w:styles>'''

    rel_xml = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">']
    rel_xml += [f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="{target}"/>' for rid, target in rels]
    rel_xml.append('</Relationships>')
    content_types = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
                     '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
                     '<Default Extension="xml" ContentType="application/xml"/>',
                     '<Default Extension="png" ContentType="image/png"/>',
                     '<Default Extension="svg" ContentType="image/svg+xml"/>',
                     '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
                     '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>', '</Types>']
    root_rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'''
    doc_rels = ''.join(rel_xml)
    with ZipFile(OUT, "w", ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ''.join(content_types))
        z.writestr("_rels/.rels", root_rels)
        z.writestr("word/document.xml", document_xml)
        z.writestr("word/styles.xml", style_xml)
        z.writestr("word/_rels/document.xml.rels", doc_rels)
        preview = make_png_preview()
        for name, data in FIGURES.items():
            z.writestr(f"word/media/{name}.png", preview)
            z.writestr(f"word/media/{name}.svg", data)
    return OUT


def make_png_preview():
    """Create a small valid raster fallback for Office versions without SVG support."""
    width, height = 900, 470
    pixels = bytearray([242, 245, 250] * width * height)

    def rect(x0, y0, x1, y1, color):
        for yy in range(max(0, y0), min(height, y1)):
            for xx in range(max(0, x0), min(width, x1)):
                pos = (yy * width + xx) * 3
                pixels[pos:pos + 3] = bytes(color)

    rect(20, 60, 880, 450, (255, 255, 255))
    rect(20, 60, 190, 450, (22, 41, 71))
    rect(210, 145, 365, 225, (233, 239, 255))
    rect(375, 145, 530, 225, (229, 247, 243))
    rect(540, 145, 695, 225, (255, 242, 223))
    rect(705, 145, 855, 225, (255, 234, 231))
    rect(210, 245, 605, 420, (246, 248, 252))
    rect(620, 245, 855, 420, (246, 248, 252))
    for x, h in [(260, 55), (325, 90), (390, 70), (455, 112), (520, 100)]:
        rect(x, 400 - h, x + 28, 400, (36, 87, 214))

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)

    raw = b"".join(b"\x00" + bytes(pixels[y * width * 3:(y + 1) * width * 3]) for y in range(height))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">2I5B", width, height, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


if __name__ == "__main__":
    print(make_document())
