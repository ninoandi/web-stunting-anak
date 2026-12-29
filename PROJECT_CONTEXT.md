# PROJECT CONTEXT
## Website Pembelajaran dan Skrining Stunting Anak

### 1. Project Identity

Project Name: StuntEdu

Project Type: Fullstack Web Application (Current Phase: Database Foundation)

Project Purpose:
Platform pembelajaran digital untuk mahasiswa dan dosen STIKes Surya Global Yogyakarta yang mengintegrasikan pembelajaran stunting, studi kasus, skrining awal pertumbuhan anak, diskusi akademik, pemberdayaan keluarga, dan evaluasi pembelajaran.

Project Stakeholders:
- Pak Supri – Wakil Ketua STIKes Surya Global Yogyakarta
- Alvin
- Nino

### 2. Current Development Scope

Frontend Phase 1–6E menggunakan mock data dan React State. PHASE 7A menyiapkan
fondasi MySQL dan Drizzle ORM. PHASE 7B.1 menambahkan pemetaan identitas UUID
stabil. PHASE 7B.2 menyelaraskan schema dan tipe data sambil mempertahankan
mock data serta React Provider. PHASE 7B.3 menyiapkan repository dan service
server-side. PHASE 7B.4.1 mengintegrasikan pembacaan Learning Material dari
MySQL secara bertahap; modul lain tetap menggunakan mock data.

### 3. Technology Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Lucide React
- Local TypeScript mock data
- Drizzle ORM and mysql2 for the MySQL schema, migrations, and UUID mapping

Ikuti versi dependency yang sudah ada dalam project. Jangan mengganti versi framework tanpa alasan.

### 4. User Roles

ADMIN:
- Mengelola pengguna.
- Mengelola konten.
- Memantau statistik aplikasi.
- Mengelola konfigurasi.

DOSEN:
- Mengelola materi pembelajaran.
- Mengelola studi kasus.
- Memantau aktivitas skrining mahasiswa.
- Mengelola diskusi.
- Membuat evaluasi.
- Melihat hasil mahasiswa.

MAHASISWA:
- Mengakses materi pembelajaran.
- Mempelajari studi kasus.
- Menginput data skrining anak.
- Membuat analisis hasil survei.
- Mengikuti diskusi.
- Mengerjakan evaluasi.
- Melihat progress pembelajaran.

### 5. Application Modules

1. Authentication & Role Management
2. Learning Material
3. Case Based Learning
4. Stunting Screening
5. Critical Reflection & Discussion
6. Family Empowerment
7. Learning Assessment

### 6. Design Reference – Google Stitch

Reference URL:
https://stitch.google.com/projects/15006377460387113127

The Stitch design is a visual reference, NOT an exact template.

Design Concept:
Clinical Clarity & Academic Precision.

Official Color Palette:

Primary:
#0D9488 – Teal

Secondary:
#2563EB – Blue

Tertiary:
#10B981 – Green

Neutral:
#64748B – Slate

Additional Colors:
- Background: #F8FAFC
- Card: #FFFFFF
- Main Text: #0F172A
- Secondary Text: #64748B
- Border: #E2E8F0
- Muted Background: #F1F5F9

Typography:
- Heading: Plus Jakarta Sans
- Body: Montserrat
- Label: Montserrat

Design Characteristics:
- Modern academic healthcare dashboard.
- Clean and minimal.
- White and light neutral backgrounds.
- Rounded cards.
- Subtle shadows.
- Consistent spacing.
- Clear typography hierarchy.
- Responsive desktop, tablet, and mobile layouts.

Do not copy the Stitch landing page exactly.
Adapt every page according to its functionality while maintaining a consistent visual identity.

### 7. Frontend Architecture

Recommended folders:

app/
components/
  ui/
  layout/
  dashboard/
  learning/
  screening/
  assessment/
lib/
  mock-data/
  utils/
types/
public/
  images/
  documents/

IMPORTANT:
Keep app/ in the project root.
Do not create src/.

This is a recommended structure, not permission to restructure the existing project without analysis.

### 8. Dummy Data Rules

All frontend data must use fictional Indonesian sample data.

Create centralized dummy data for:
- Users
- Learning materials
- Case studies
- Children
- Screenings
- Discussion rooms
- Messages
- Assessments
- Assessment results

Do not place large dummy data arrays directly inside page components.

### 9. Component Rules

Build reusable components such as:
- Sidebar
- Header
- Button
- Card
- Input
- Badge
- StatCard
- DataTable
- PageHeader
- Modal
- EmptyState
- LoadingState

Use Server Components by default.
Use Client Components when interactions require them.

### 10. Interaction Requirements

Frontend must have functional interactions:
- Navigation.
- Search.
- Filtering.
- Pagination.
- Form validation.
- Modal interactions.
- Simulated login.
- Role-based menu display.
- Quiz interactions.
- Dummy chat interactions.

Do not create buttons that appear functional but have no action.

### 11. Screening Safety

Stunting screening is an educational and preliminary assessment feature.

- Do not treat BMI alone as a definitive stunting assessment.
- Use appropriate validated WHO growth standards for clinical implementation.
- Do not invent medical thresholds.
- Clearly label unvalidated calculations as demonstration-only.
- Display a disclaimer that screening is not a medical diagnosis.

### 12. Code Quality

- Use TypeScript.
- Avoid unnecessary use of any.
- Use reusable components.
- Keep components focused.
- Separate UI and mock data.
- Maintain consistent naming conventions.
- Avoid unnecessary dependencies.
- Preserve existing project configuration.

### 13. Development Workflow

For every task:

1. Read this PROJECT_CONTEXT.md.
2. Inspect existing files.
3. Explain files to be created or modified.
4. Implement only the requested task.
5. Reuse existing components.
6. Test the frontend.
7. Check TypeScript errors.
8. Report files created and modified.

Do not implement all modules at once.

Ask before making major architectural changes.

### 14. Current Development Phase

PHASE 7B.4.3 – ROLE DASHBOARD DATABASE READ

Role dashboards load live, role-scoped summaries and recent records from MySQL
on the server. Dashboard reads do not write to the database or fall back to
mock fixtures. Learning Material and Case Study source selection remains
documented in their integration boundaries below.

### 15. Repository & Service Layer Boundaries

- Server-side repositories and services are marked `server-only`; they must
  not be imported by Client Components.
- Service `actorId` values must come from a trusted server-side identity
  boundary. The browser demo authentication provider is not proof of identity
  or authorization and must not be passed through directly by a future API.
- The current `children` schema has no student/owner relation. Child management
  and screening creation therefore remain administrator-only until ownership
  rules are designed and represented in the schema.
- Unresolved mock identities must remain unresolved. No mock-to-database
  adapter may invent users or discard records that lack a UUID mapping.
- Screening deletion cascades to its AI conversations and reviews; conversation
  deletion cascades to messages. Services require explicit deletion
  confirmation for these dependent records.
- `screening_reviews.status` is not aggregated into
  `screening_records.review_status`; a multi-reviewer aggregation rule has not
  been defined.
- UI providers and mock workflows remain active for modules that have not been
  explicitly integrated with their database-backed services. Dashboards use
  the trusted server identity and database summaries described below.
- Demo login credentials belong only in the ignored
  `.env.development.local` file. The development demo password is exposed to
  the local browser by design and is not an authentication security boundary.
  Demo login and stored demo sessions must be disabled outside development.

### 16. Learning Material Integration Boundary

- Learning Material reads from MySQL in Phase 7B.4.1. Screening, AI
  conversations, reviews, users, and assignments use their existing
  database-backed services.
- The list and detail routes query the selected source on the server. Slugs
  remain the frontend URL identity; database records use UUIDs internally.
- Create, update, and delete in the current UI modify only in-memory mock state.
  The prepared server actions reject all requests until a trusted server
  session and actor resolver exist.
- PDF files are not uploaded or persisted by this integration. Existing mock
  previews remain available; database file fields are metadata only and must
  not contain temporary `blob:` URLs.

### 17. Case Study Integration Boundary

- `CASE_STUDIES_SOURCE=database|mock` explicitly selects the server source;
  database is the default. Database errors are shown as errors and never fall
  back silently to mock data.
- Database list and detail reads are restricted to `published` cases. Search,
  category/difficulty filters, and pagination run through the server-side
  repository and service. URLs use the case slug; UUIDs remain database IDs.
- Mock fixtures and local browser workflows remain available in mock mode.
  In database mode, form changes and analysis remain temporary browser state;
  they are not database operations.
- Student analyses are not read from or written to MySQL until a trusted
  server-side student identity is available. Browser role, student ID, author
  name, and local storage are not trusted authorization data. Author names are
  display snapshots only.
- Create, update, delete, and analysis server actions reject requests while
  trusted server authentication is unavailable. No schema or migration was
  changed for this phase.

### 18. Role Dashboard Integration

- Admin, dosen, and mahasiswa dashboards read statistics, recent content,
  activity, and assessment/screening records from MySQL on the server.
- Dosen screening and assessment aggregates are limited to assigned students;
  mahasiswa screening, assessment, and case-analysis records are limited to
  the authenticated student identity.
- Learning progress reflects completed published assessments because the
  database does not track material reading completion.
- Database errors are surfaced; dashboards never fall back to mock fixtures.