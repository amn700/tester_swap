_This project has been created as part of the 42 curriculum by retahri, abraimi, risattou, nikhtib, mohchaib ._

## Description

**Skill Swap** is a web platform where people exchange knowledge. A teacher publishes lessons (a title, a category and a short description) and marks free time slots in their calendar. Learners discover lessons, book a slot, and meet the teacher in a live session room with chat, a shared canvas, video/voice call and screen-sharing.

After the session, teacher and learner review each other, and the reviews build each teacher's rating.

**Goal:** make peer-to-peer learning simple, social, remove application juggling and wasting time.

**Key features:**

- Secure authentication (email/password, Google and GitHub OAuth, 2FA)
- User profiles
- Lessons: save as draft, publish, pause
- Teacher calendar: free slots on specific dates; a booked slot disappears for everyone else
- Discover: search lessons by category and text, with filters, sorting and pagination
- Live session room: real-time chat, collaborative canvas, and a call (voice, with optional camera and screen sharing)
- Mutual reviews after each session
- Friends: requests, live online status, and direct messages with unread counts
- Real-time notifications

## Instructions

### Prerequisites

| Software           | Version       |
| ------------------ | ------------- |
| **Docker**         | 20.10+        |
| **Docker Compose** | v2+           |
| **GNU Make**       | 3.81+         |
| **FireFox**        | Latest stable |

---

### Quick Start

```bash
# 1. Clone the repository
git clone <repository-url> SkillSwap_V2
cd SkillSwap_V2

# 2. Create the environment file
cp .env.example .env

# 3. Build and start the entire stack
make
```

That's it. The `make` target builds all containers and waits until every service reports healthy. On success it prints the URLs:

| Service              | URL                                     |
| -------------------- | --------------------------------------- |
| App (client)         | https://localhost:1443                  |
| Admin panel          | https://localhost:8444                  |
| Vault UI             | https://localhost:8445 (localhost only) |
| Public status page   | https://localhost:1443/status           |
| Internal status page | https://localhost:8446 (localhost only) |
| Grafana              | https://localhost:1443/grafana/         |
| Prometheus           | https://localhost:1443/prometheus/      |

---

### Environment Configuration

The `.env.example` ships with working **dev-only defaults** -- to generate secrets follow the next instruction.

#### Generate Secrets:

```bash
# JWT signing key (HS256, >= 32 bytes)
openssl rand -base64 48

# Encryption key for 2FA secrets (exactly 32 bytes, base64)
openssl rand -base64 32

# LiveKit API secret (>= 32 chars)
openssl rand -hex 32
```

> The `.env` file is git-ignored.

---

### Common Operations

| Command                      | Description                                                        |
| ---------------------------- | ------------------------------------------------------------------ |
| `make`                       | Build and start everything (default target)                        |
| `make down`                  | Stop all containers (data is kept)                                 |
| `make restart`               | Restart everything, or one service: `make restart SERVICE=backend` |
| `make logs`                  | Follow logs, or one service: `make logs SERVICE=backend`           |
| `make status`                | Show container health                                              |
| `make creds`                 | Set or reset Grafana/Prometheus basic-auth password                |
| `make backup`                | Trigger an immediate database + avatars backup                     |
| `make restore NAME=<backup>` | Restore a backup (asks for confirmation)                           |
| `make prune`                 | Delete all project containers, images, and data (asks first)       |
| `make vault-test`            | Verify Vault AppRole login and secret access                       |
| `make gatus-test`            | Check all status-page endpoints are green                          |

---

### Clean rebuild

```bash
make prune    # removes everything (containers, images, volumes)
make          # fresh build from scratch
```

## Team Information

**Product Owner (PO): mohchaib**

- Introduced the main idea of the project to the team.
- Prioritized the modules and features at the core of the app, and dropped the ones that did not serve it.
- Suggested the whiteboard and screen sharing to improve the user experience and allow more categories to be taught on the platform.
- Maintained the backlog to ensure that every feature met the requirements and matched the project vision.

**Project Manager (PM): retahri**

- Distributed the tasks among the team members.
- Set up Trello and a Discord server to make communication and development easier.
- Organized team meetings on campus.

**Tech Leads: retahri (Backend) and abraimi (Frontend)**

Backend (retahri):

- Chose Spring Boot, a Java framework, for the backend.
- Structured the backend folders by role (controller / service / repository / dto) to keep the code clean and easy to navigate.
- Ensured that all backend developers used the same code structure and annotations, making it easier to connect the different parts of the project.

Frontend (abraimi):

- Chose Next.js as the frontend framework for its file-based routing and server-side rendering (SSR) support.
- Chose Excalidraw over Konva.js for the whiteboard, and stompjs for real-time canvas and chat sync.
- Chose a monorepo for the two frontend apps, with Turborepo as the build system.

---

**Developers**

Backend, real-time features (nikhtib):

- Built all the live backend features, which connect users who are online at the same time.
- Developed the `realtime`, `chat`, `notification` and `friend` packages.

Backend, authentication and user accounts (risattou):

- Built the security base of the backend and everything about accounts: sign-up, sign-in, roles and the admin area for members.
- Developed the `common`, `auth` and `user` packages: JWT access and refresh tokens, two-factor authentication, Google and GitHub sign-in, profiles and avatars, and the three roles (user, moderator, admin).

Backend, lessons and bookings (retahri):

- Developed the `session` and `matching` packages: lessons, calendar, bookings, reviews, reports and lesson search.

Frontend, design and admin app (mohchaib):

- Built the design system, the shared set of components and styles used across the apps.
- Built most of the screens.
- Built the admin app.

Frontend, lab room and DevOps (abraimi):

- Developed the whiteboard's real-time sync, canvas hydration, presence tracking, disconnect timeouts, session reviews, and in-session chat via STOMP.
- Integrated video/voice calls and screen sharing with LiveKit.
- Initialized the frontend monorepo (Turborepo, shared UI component library, config packages).
- Built the DevOps stack: Dockerfiles, Docker Compose orchestration, nginx reverse proxy with ModSecurity WAF, TLS and security headers, HashiCorp Vault, Prometheus and Grafana with dashboards and alerts, Gatus health checks, automated database backups and restores, and the Makefile.

## Project Management

**Organization**

- Three developers worked on the backend (retahri, risattou and nikhtib) and mohchaib worked on the frontend. abraimi was our joker, switching between DevOps and the frontend.
- We held weekly meetings, either on campus or in a Discord voice channel. In each meeting, we:
  - presented our features and got reviews from the tech leads;
  - made sure the project matched the PO's vision, by changing or dropping features when needed;
  - discussed newly introduced bugs.

**Tools**

- **Trello** : tracking tasks and bugs.
- **Excalidraw**: sketches and diagrams.
- **dbdiagram**: designing the database schema.

**Communication**

We used a Discord server with these channels:

| Channel       | Purpose                                   |
| ------------- | ----------------------------------------- |
| General       | Everyday discussions                      |
| Announcements | Important news for the whole team         |
| Backend       | Backend developers                        |
| Frontend      | Frontend developers                       |
| DevOps        | Infrastructure and deployment             |
| Ideas         | Brainstorming at the start of the project |
| Resources     | Sharing useful learning resources         |

## Technical Stack

### Frontend technologies and frameworks

- **Monorepo**: Two Next.js apps (client and admin) and a shared UI package in one repository, with shared lint rules and TypeScript config.
- **Turborepo**: The build system that orchestrates the monorepo. Its dependency-aware task caching means that only what changed gets rebuilt.
- **Bun**: Our package manager and script runner, also used to build the apps. Node.js still runs the built apps in production.
- **ESLint, TypeScript and Prettier**: Linting, type checking and formatting.
- **Next.js**: Provides file-based routing, server-side rendering and standalone builds for Docker.
- **shadcn/ui**: Chosen for its wide variety of components with a unified design, styled with Tailwind CSS. It also gives us full control over the code.
- **React Hook Form + Zod**: React Hook Form manages each form's state, submission and errors, while Zod provides a schema that validates the data and infers its types.
- **@stomp/stompjs**: The WebSocket client. It speaks STOMP, the messaging protocol used by our Spring Boot backend, for chat, notifications, canvas and presence.
- **LiveKit Client**: Connects to our LiveKit media server (SFU) for WebRTC voice and video calls.
- **Excalidraw**: The collaborative whiteboard in the lab, chosen for its comprehensive toolset and built-in syncing functions.
- **Phosphor Icons**: An SVG icon set with 6 weights, shared across both apps.
- **boring-avatars**: Default SVG avatars generated from the user's ID, so each user's avatar stays the same across the apps.

### Backend technologies and frameworks

| Technology                      | What we use it for                                            |
| ------------------------------- | ------------------------------------------------------------- |
| **Java 21**                     | The language                                                  |
| **Spring Boot 4.2**             | The main framework: starts the app and connects all the parts |
| **Spring MVC**                  | The REST API (`@RestController`)                              |
| **Spring Security**             | Sign-in, roles, Google and GitHub sign-in                     |
| **JWT**                         | Access tokens that identify the user on each request          |
| **Spring Data JPA + Hibernate** | The ORM: maps Java classes to tables                          |
| **Flyway**                      | Versioned SQL migrations (`V10`, `V20`...)                    |
| **Spring WebSocket + STOMP**    | Chat, whiteboard, notifications, online status                |
| **java-otp**                    | The 6-digit codes for 2FA                                     |
| **LiveKit server SDK**          | Signs the tokens for calls                                    |
| **Spring Cloud Vault**          | Reads the secrets from Vault                                  |
| **Maven, JUnit**                | Build and tests                                               |

### Database system

We use **PostgreSQL 17**. We chose it because:

- **Our data is relational.** Users, lessons, time slots and bookings are all linked, and foreign keys keep these links valid.
- **It protects our most important rules.** A slot can have only one active booking, and a teacher's slots can't overlap. The database enforces both rules, even when two users act at the same moment.
- **It has the data types we need:** `UUID` for ids, `TIMESTAMPTZ` for dates in any time zone, and `JSONB` for notification data.

### Other technologies

| Technology                            | What we use it for                                   |
| ------------------------------------- | ---------------------------------------------------- |
| **Docker Compose**                    | Runs the whole project with one command              |
| **nginx**                             | The entry point to the app: HTTPS and routing        |
| **ModSecurity + OWASP Core Rule Set** | The web application firewall: blocks common attacks  |
| **HashiCorp Vault**                   | Stores the secrets                                   |
| **LiveKit**                           | The media server for voice, video and screen sharing |
| **Prometheus + Grafana**              | Metrics, dashboards and alerts                       |
| **Gatus**                             | The status pages                                     |

### Why we chose Spring Boot

- **It is widely used by companies.** This was our main reason: we wanted to learn a framework that would be useful in our careers.
- **It includes most of what the project needs:** security, database access and WebSocket support. We asked an AI assistant to help us compare stacks for our idea, and it suggested Spring Boot for these reasons.
- **We had a backup plan.** Java was new to us, so we agreed to switch to NestJS, which seemed simpler, if we had too much difficulty with Java or the code structure. We didn't need to.

### Why we chose Next.js

- **Plain React leaves too much to assemble.** It is a UI library, so we would have had to choose and connect a router, a server and a rendering setup ourselves. Next.js includes them, and we still write normal React components.
- **Routing follows the folders.** Each page is a folder, and layouts are shared between pages. This made it easy to split the screens between two people.
- **It renders on the server.** Public pages, such as the landing page, arrive as ready HTML instead of an empty page that waits for JavaScript.
- **It has a small server side of its own.** Our sign-in routes run on the Next.js server and keep the refresh token in a cookie, between the browser and the Spring Boot API.
- **The libraries we needed are made for React.** Excalidraw and shadcn/ui are React components. With Vue or Angular, we would have needed wrappers or other libraries.
- **It is easy to containerize.** The standalone build contains only the files needed to run, so one Dockerfile builds both apps.

## Database Schema

The database has 12 tables. This diagram shows their columns, types and links.

```mermaid
erDiagram
    users ||--o{ oauth : links
    users ||--o{ refresh_tokens : holds
    users ||--o{ classes : teaches
    users ||--o{ availability_slots : offers
    users ||--o{ bookings : "books as learner"
    classes ||--o{ bookings : "booked as"
    availability_slots ||--o{ bookings : "booked in"
    bookings ||--o{ reviews : has
    users ||--o{ reviews : receives
    users ||--o{ reviews : writes
    bookings ||--o{ reports : has
    users ||--o{ reports : "is reported in"
    users ||--o{ reports : sends
    bookings ||--o{ messages : contains
    users ||--o{ messages : sends
    users ||--o{ notifications : receives
    users ||--o{ friendships : "is asked in"
    users ||--o{ friendships : requests
    users ||--o{ direct_messages : receives
    users ||--o{ direct_messages : sends

    users {
        uuid id PK
        varchar(50) first_name
        varchar(50) last_name
        varchar(50) username UK
        varchar(255) email UK
        varchar(255) display_name
        varchar(255) password_hash
        text bio
        varchar(255) avatar_url
        varchar(50) timezone
        boolean email_verified
        boolean two_factor_enabled
        varchar(255) two_factor_secret
        varchar(20) role
        timestamptz last_seen
        timestamptz created_at
        timestamptz updated_at
        timestamptz suspended_at
    }

    oauth {
        uuid id PK
        uuid user_id FK
        varchar(32) provider
        varchar(128) provider_user_id
        timestamptz created_at
    }

    refresh_tokens {
        uuid id PK
        uuid user_id FK
        varchar(255) token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    classes {
        uuid id PK
        uuid teacher_id FK
        varchar(60) title
        varchar(20) category
        varchar(160) description
        boolean video_call
        varchar(20) status
        timestamptz created_at
        timestamptz updated_at
    }

    availability_slots {
        uuid id PK
        uuid teacher_id FK
        timestamptz starts_at
        timestamptz ends_at
        timestamptz created_at
    }

    bookings {
        uuid id PK
        uuid slot_id FK
        uuid lesson_id FK
        uuid learner_id FK
        varchar(20) status
        timestamptz completed_at
        timestamptz cancelled_at
        timestamptz created_at
        timestamptz updated_at
    }

    reviews {
        uuid id PK
        uuid booking_id FK
        uuid reviewer_id FK
        uuid reviewee_id FK
        integer stars
        varchar(500) comment
        timestamptz created_at
    }

    reports {
        uuid id PK
        uuid booking_id FK
        uuid reporter_id FK
        uuid reported_id FK
        varchar(1000) text
        timestamptz created_at
    }

    messages {
        uuid id PK
        uuid booking_id FK
        uuid sender_id FK
        text content
        timestamptz created_at
        timestamptz read_at
    }

    notifications {
        uuid id PK
        uuid user_id FK
        varchar(40) type
        jsonb payload
        timestamptz read_at
        timestamptz created_at
    }

    friendships {
        uuid id PK
        uuid requester_id FK
        uuid addressee_id FK
        varchar(20) status
        timestamptz created_at
        timestamptz accepted_at
    }

    direct_messages {
        uuid id PK
        uuid sender_id FK
        uuid recipient_id FK
        text content
        timestamptz created_at
        timestamptz read_at
    }
```

**How to read it:** `PK` is the primary key, `FK` is a foreign key (a link to another table) and `UK` is a unique value.

| Table                | What it stores                                                        |
| -------------------- | --------------------------------------------------------------------- |
| `users`              | Accounts and profiles                                                 |
| `oauth`              | Google and GitHub accounts linked to a user                           |
| `refresh_tokens`     | Sign-in sessions (only a hash of the token is stored)                 |
| `classes`            | Lessons                                                               |
| `availability_slots` | The free time slots in a teacher's calendar                           |
| `bookings`           | A learner's booking of a lesson in a time slot; also the session room |
| `reviews`            | The ratings that teachers and learners give each other                |
| `reports`            | Reports about a user, read by the admin team                          |
| `messages`           | The chat of a session room                                            |
| `notifications`      | Each user's notifications                                             |
| `friendships`        | Friend requests and friends                                           |
| `direct_messages`    | Private messages between friends                                      |

### Data types

| Type          | Meaning                                          | Example                     |
| ------------- | ------------------------------------------------ | --------------------------- |
| `UUID`        | A random unique identifier                       | `id` in every table         |
| `VARCHAR(n)`  | Text with a maximum of `n` characters            | `title` of a lesson         |
| `TEXT`        | Text with no length limit in its type            | `content` of a message      |
| `INTEGER`     | A whole number                                   | `stars` of a review         |
| `BOOLEAN`     | True or false                                    | `video_call` of a lesson    |
| `TIMESTAMPTZ` | A date and time that is correct in any time zone | `starts_at` of a time slot  |
| `JSONB`       | Structured data in JSON format                   | `payload` of a notification |

## Features List

### Real-time features (nikhtib)

- **Live connection:** a WebSocket connection with security checks.
- **Session chat:** the teacher and the learner can talk during the session.
- **Whiteboard:** the teacher and the learner can draw together live.
- **Video and voice calls:** calls during the session, built with LiveKit.
- **Notifications:** delivered live, with an unread count and a "mark as read" option.
- **Friends:** users can add and remove friends, and accept or decline friend requests.
- **Direct messages:** private chat between friends, with an unread count.
- **Online status:** users can see when their friends are online.
- **Suspended users:** disconnected right away when their account is suspended.

### Lessons, bookings and search (retahri)

- **Lessons:** users can create, edit, publish, pause and delete the lessons they teach.
- **Teacher calendar:** teachers can add, move and delete their free time slots.
- **Bookings:** a learner requests a time slot, and the teacher confirms the request. Either of them can cancel before the session starts.
- **Discover:** users can search lessons by text, category, video call and availability, and sort them by newest, soonest or best rated.
- **Reviews:** after a completed session, the teacher and the learner can rate each other from 1 to 5 stars and leave a comment.
- **Reports:** a user can report the other person in a session, and the admin team can read the report.
- **Admin statistics:** the number of sessions by status and by day, and the most active categories.

### Authentication and user accounts (risattou)

- **Sign-up and sign-in:** passwords hashed with BCrypt, a JWT access token (15 minutes) and a rotating refresh token (30 days) with reuse detection.
- **Two-factor authentication (TOTP):** 6-digit codes from an authenticator app; the secret is encrypted with AES-256-GCM.
- **OAuth 2.0:** sign-in with Google and GitHub, protected by `state` and PKCE.
- **Roles:** user, moderator and administrator, enforced in three layers.
- **Admin area:** staff can search, edit and suspend users; only the administrator can change roles and delete users.
- **Immediate effect:** suspensions, deletions and role changes apply from the user's next request.
- **Profile and avatar:** users can edit their profile and upload an avatar.
- **Technical base:** a single error format for the whole API, Flyway database migrations and integration tests.

### Design and admin app (mohchaib)

- **Design system:** 11 components of our own, with shared colors, typography and icons, shown on the `/design-system` page.
- **Public pages:** the landing page, Terms, Privacy and Community.
- **Sign-in and sign-up screens:** email and password, Google and GitHub, and the two-factor code, with clear error messages.
- **Dashboard:** the next session, what needs attention, recommended lessons, and guided tutorials for new members.
- **Lesson pages:** users can create, edit, publish and pause their lessons, and book a time on someone else's.
- **Calendar screen:** teachers can add, drag and edit their free slots. Each color has a meaning: mint for free time, pink for teaching and indigo for learning.
- **Discover screen:** search for lessons or teachers. The filters stay in the address, so a search can be shared.
- **Profile and settings screens:** profile, picture, time zone, password and two-factor authentication.
- **Phone support:** the client and admin apps can be navigated on small screens.
- **Admin app:** statistics and charts, member search, account editing and suspension, role changes, categories and reports. Each staff member sees only the actions their role allows.

### Lab room and DevOps (abraimi)

#### 1. Live collaboration and WebRTC

The canvas sync, the presence, the WebRTC calls and a part of the session chat.

- **Whiteboard:** both users draw on the same board in real time, using Excalidraw's built-in syncing functions. Each element has a version, so the newest change wins. After a reload or a lost connection, the two boards are exchanged and merged to recover missed changes. Images can't be shared.
- **Live cursors and board title:** each user sees the other's cursor, and the title of the board is shared.
- **Voice and video calls:** the app gets a call token from the backend and connects the two users to the same LiveKit room. Voice and screen sharing are always available, and the camera is available if the lesson allows video.
- **Presence:** each side sends PING probes through the canvas socket, and the other side answers. If the answers stop, the room becomes read-only for the user left behind, and a 3-minute countdown starts before they leave the session.
- **Session chat:** builds on the existing chat to give a seamless experience in the lab, with an unread count while the panel is closed.
- **End of session:** when the teacher finishes the session, it is marked as complete and the review opens.

#### 2. DevOps and security

The SkillSwap platform is containerized, and the whole stack starts with a single command.

- **Containers:** multi-stage Dockerfiles for the Spring Boot backend and the two Next.js apps (client and admin), which share one Dockerfile. Docker Compose runs all the services on a private network, and a Makefile handles common tasks.
- **Reverse proxy:** nginx is the HTTPS entry point for the client, admin app, API and internal tools. It also handles security headers and rate limiting.
- **WAF:** ModSecurity runs in blocking mode with the OWASP Core Rule Set at paranoia level 2, with exceptions for false positives. Tokens and passwords are kept out of the audit log.
- **Secrets:** HashiCorp Vault stores the credentials. Each service has its own AppRole login, which can read only that service's secrets. The backend reads Vault directly; for the other services, a container that runs once at startup logs in for them and writes their secrets to private volumes.
- **Monitoring:** Prometheus collects metrics from the backend, PostgreSQL, nginx, LiveKit and Gatus. There are four Grafana dashboards (overview, backend, database, edge) and 10 alert rules, for example when a service is down, the API is slow or the disk is almost full. Grafana, Prometheus and the internal Gatus page are behind nginx's basic auth.
- **Health checks and backups:** Gatus runs a public status page and an internal one. Scripts back up the database and the avatars every day, and can restore them.
- **LiveKit server:** the media server for voice, video and screen sharing, deployed with the rest of the stack.

## Modules

We claim 18 modules: 6 Major (2 points each) and 13 Minor (1 point each), for a total of **25 points**.

### Major modules (12 points)

| Module                    | Why we chose it                               | How we built it                                                                                             | Who                         |
| ------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------- |
| Real-time features        | A live session needs instant updates          | STOMP over WebSocket, with automatic reconnection                                                           | nikhtib, abraimi, mohchaib  |
| User interaction          | People must talk to each other to swap skills | Session chat, direct messages, profiles and friends                                                         | nikhtib, risattou, mohchaib |
| Standard user management  | Every user needs an account and a profile     | Profile editing, avatar upload with a default avatar, friends' online status                                | risattou, nikhtib, mohchaib |
| Advanced permissions      | The platform needs a team to keep it safe     | Three roles (user, moderator, admin), checked by Spring Security, and an admin app                          | risattou, mohchaib          |
| Prometheus and Grafana    | To see problems before the users do           | Metrics exporters, 4 dashboards, 10 alert rules, access protected by a login                                | abraimi                     |
| WAF/ModSecurity and Vault | To block attacks and protect our secrets      | ModSecurity with the OWASP Core Rule Set at paranoia level 2; secrets stored in Vault and read with AppRole | abraimi                     |

### Minor modules (13 points)

| Module                                 | Why we chose it                                                  | How it was impleted                                                             | Who                         |
| -------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------- |
| Frontend framework                     | To build many pages from shared components                       | Next.js with React                                                                 | mohchaib, abraimi           |
| Backend framework                      | Used by many companies, and we wanted to learn it                | Spring Boot                                                                        | retahri, risattou, nikhtib  |
| ORM                                    | To work with Java objects instead of writing SQL for every query | Spring Data JPA with Hibernate                                                     | retahri, risattou, nikhtib  |
| Notification system                    | Users must know when a booking changes                           | Saved in the database and sent live, for bookings, lessons, time slots and friends | nikhtib, retahri, mohchaib  |
| Real-time collaboration                | Drawing helps to explain a lesson                                | A shared Excalidraw whiteboard, synchronized over WebSocket                        | abraimi, nikhtib            |
| Server-side rendering                  | Public pages load fast and can be read by search engines         | Next.js renders the public pages on the server                                     | mohchaib, abraimi           |
| Design system                          | To give every page the same look                                 | 11 components of our own, with a color palette, typography and icons               | mohchaib                    |
| Advanced search                        | Learners must find the right lesson quickly                      | The Discover page, with filters, sorting and pagination                            | retahri, mohchaib           |
| OAuth 2.0                              | To sign up without creating a new password                       | Google and GitHub sign-in with Spring Security                                     | risattou, mohchaib          |
| Two-factor authentication              | To protect accounts if a password is stolen                      | 6-digit codes from an authenticator app (TOTP)                                     | risattou, mohchaib          |
| Activity analytics                     | The admin team needs to follow how the platform is used          | Statistics and charts for the last 7, 30 or 90 days                                | risattou, retahri, mohchaib |
| Health checks, status page and backups | To detect failures and recover the data                          | Gatus status pages, daily backups and a restore procedure                          | abraimi                     |
| Module of choice (voice/video call + screen-sharing)| improve the user experience and allow more categories to be taught on the platform. | Integrated video/voice calls and screen sharing with LiveKit | abraimi, mohchaib, nikhtib              |

### Points

| Module                                 | Type                   | Points |
| -------------------------------------- | ---------------------- | ------ |
| Real-time features                     | Major                  | 2      |
| User interaction                       | Major                  | 2      |
| Standard user management               | Major                  | 2      |
| Advanced permissions                   | Major                  | 2      |
| Prometheus and Grafana                 | Major                  | 2      |
| WAF/ModSecurity and Vault              | Major                  | 2      |
| Frontend framework                     | Minor                  | 1      |
| Backend framework                      | Minor                  | 1      |
| ORM                                    | Minor                  | 1      |
| Notification system                    | Minor                  | 1      |
| Real-time collaboration                | Minor                  | 1      |
| Server-side rendering                  | Minor                  | 1      |
| Design system                          | Minor                  | 1      |
| Advanced search                        | Minor                  | 1      |
| OAuth 2.0                              | Minor                  | 1      |
| Two-factor authentication              | Minor                  | 1      |
| Activity analytics                     | Minor                  | 1      |
| Health checks, status page and backups | Minor                  | 1      |
| Module of choice| Minor                  | 1      |
| **Total**                              | **6 Major + 13 Minor** | **25** |

## Individual Contributions

### nikhtib: backend developer (real-time features)

**What I built**

- **Real-time connection:** a secure WebSocket, so only signed-in users can connect and each user gets only their own messages.
- **Session chat:** the teacher and the learner can chat during a session. The chat is deleted when the session ends.
- **Whiteboard sync:** what one person draws appears live for the other.
- **Video call:** gives the two participants access to the call, and closes it if the session is cancelled.
- **Friends:** users can send, accept or decline requests, remove a friend, and see who is online.
- **Direct messages:** chat between friends, with unread dots and "mark as read".
- **Notifications:** live alerts for bookings, lessons and friend requests, with an unread count and "mark all as read".
- **Suspended users:** they are disconnected right away.
- **Database:** the tables for these features (migrations `V30` to `V32`).

**Challenges and how I overcame them**

- **The unread dot stayed after removing a friend:** I now count unread messages only from current friends.
- **Users could listen to someone else's messages:** a check on every subscription (the interceptor) now allows only your own `/user/queue/*`.
- **Closing one tab made the user look offline:** the user now goes offline only when their last tab closes.
- **Reading a message in one tab left the dot in the others:** every open tab is now told when messages are read.

### retahri: Project Manager, backend Tech Lead and developer

**What I built**

- The `session` package: lessons, teacher calendar, bookings, reviews, reports and session statistics for the admin app.
- The `matching` package: the Discover search, with filters, sorting and pagination.
- Two background jobs: one expires unanswered booking requests, and the other completes finished sessions.
- As Project Manager, I distributed the tasks, set up Trello and Discord, and organized the team meetings.
- As backend Tech Lead, I chose Spring Boot and defined the code structure for all backend developers.

**Challenges and how I overcame them**

- **Two learners booking the same time slot at the same moment:** both requests could see the slot as free. I lock the schedules of the teacher and the learner during a booking, and a unique index in PostgreSQL refuses a second booking.
- **One person in two sessions at the same time:** every user can both teach and learn, so checking only their lessons was not enough. I check both sides of their schedule before each booking, and PostgreSQL refuses overlapping time slots.
- **Suspended users were still active:** their lessons could still be found and booked, and their live sessions stayed open. I now hide their lessons and free slots, and cancel their open bookings when the account is suspended. Nothing is deleted, so their lessons come back if the account is reactivated.
- **Learning Java and Spring Boot:** I came from C and had never used them before. I learned them step by step while building my packages.

### risattou: backend developer (authentication and user accounts)

**What I built**

- **User accounts:** registration, profile and avatar upload. The accounts are stored in PostgreSQL and the avatar files on disk (`backend/.../user/`, migrations `V10` to `V12`).
- **Sign-in:** password login with BCrypt, a 15-minute JWT access token, and a 30-day refresh token that is rotated on every use (`backend/.../auth/`).
- **Two-factor authentication:** TOTP with an authenticator app; the secret is encrypted in the database (`auth/service/TwoFactorService`, `common/util/SecretEncryptor`).
- **OAuth sign-in:** Google and GitHub, linked to the same account system (`auth/service/OAuth*`).
- **Roles and permissions:** user, moderator and administrator, checked on the route, on the endpoint and on the target account (`common/security/SecurityConfig`, `user/service/AdminUserService`).
- **Admin area API:** list, search, edit, suspend, change the role of and delete users (`user/controller/AdminUserController`).
- **Shared foundations** used by the whole team: the security filter, the "current user" helper and a single JSON error format (`backend/.../common/`).
- **Documentation:** `doc/auth/`, `doc/users/`, `doc/admin/`, and my part of `doc/env.md`.

**Challenges and how I overcame them**

- **Suspended users kept their access for up to 15 minutes:** the access token is stateless, so it stayed valid until it expired. I now read the account again on every request.
- **OAuth sign-in skipped 2FA and the suspension check:** password and provider logins now go through the same final step.
- **Token theft detection undid itself:** the error rolled back the revocation of the sessions. That error no longer triggers a rollback.
- **2FA could be enabled with a stolen token:** enrolment now asks for the password.
- **Cancelling a Google sign-in showed a raw error:** the browser is now sent back to the sign-in page with an error code.
- **Private GitHub emails blocked sign-in:** I now fetch the verified email with a second call to GitHub.
- **A second OAuth login crashed:** the user was loaded lazily, after the transaction had ended. It is now loaded together with the OAuth account.
- **The `user` and `auth` packages depended on each other:** small interfaces in `common/` broke the cycle. In the same way, an event tells the bookings about a suspension, so the `user` package doesn't depend on them.

### mohchaib: Product Owner and frontend developer (design and admin app)

**What I built**

- The design system: the shared components in `packages/ui`, the themes of both apps and the `/design-system` page.
- Most of the client app's screens: landing page, sign-in and sign-up, dashboard, lessons, calendar, Discover, profile and settings.
- The admin app: overview with charts, members, categories and reports.
- The connection between these screens and the backend API, replacing the mock data we started with.
- As Product Owner, I introduced the idea of the project, prioritized the features and maintained the backlog.

**Challenges and how I overcame them**

- **Keeping the calendar correct:** free slots, bookings and live changes all meet on one screen, and early versions had several bugs. The calendar is now built from the backend's slots and bookings, checks a move before saving it, and reloads when a booking changes or the user returns to the tab.
- **Replacing the whiteboard library:** with Konva.js, we had to build every drawing tool ourselves. I moved the whiteboard to Excalidraw, which already includes them, so we could focus on the live session.
- **Moving from mock data to the real API:** we started with mock data so the team could see the product early. I then connected the screens one by one, with one API file per feature and error messages based on the backend's error codes.

### abraimi: frontend Tech Lead, frontend and DevOps developer

**What I built**

- **Frontend monorepo:** the first setup of the workspace, with Turborepo, the shared UI package and the shared ESLint and TypeScript configs.
- **Whiteboard sync:** the real-time layer on top of Excalidraw: sending and merging changes, live cursors, and recovery after a reload or a lost connection.
- **Presence in the lab room:** each side checks that the other still answers. If not, the room becomes read-only and a 3-minute reconnect countdown starts.
- **Calls:** the LiveKit client for voice, camera and screen sharing (`lab/video/`), and the LiveKit server in Docker.
- **Session chat and end of session:** the connection of the chat panel to the backend, with an unread count, and the step that completes a session and opens the review.
- **Infrastructure:** the Dockerfiles, Docker Compose and the Makefile (`infra/`, `docker-compose.yml`).
- **Security:** nginx with HTTPS, rate limiting and the ModSecurity WAF, and Vault, where each service has its own login and can read only its own secrets.
- **Monitoring and recovery:** Prometheus, four Grafana dashboards, the alert rules, the two Gatus status pages, and the backup and restore scripts.

**Challenges and how I overcame them**

- **Drawings were lost when the user was on another tab of the lab:** the whiteboard received updates only while it was open. I moved the subscription to a provider around the whole lab room, so updates are received on every tab.
- **Drawings were lost after a reload or a disconnection:** the board is now saved in the browser. When both people are back online, they exchange their full boards and merge them by element version.
- **Moving the pointer re-rendered too much:** I split the whiteboard into smaller files and hooks, and separated the cursor updates from the drawing updates.
- **The call ended when switching tabs in the lab:** the call belonged to the video page. It now lives in a provider above the pages, so it continues while the user draws.
- **Any container could log in to Grafana as admin:** Grafana trusted a login header from the whole Docker network. nginx now has a fixed address, and Grafana accepts the header only from it.
- **The WAF log could contain tokens and passwords:** I removed the headers and bodies from the audit log, and kept only the request and the rules that matched.
- **The school computers use rootless Docker:** it can't open ports below 1024 or apply our CPU and memory limits. I moved the public ports above 1024, removed the limits, and fixed the sign-in redirects that lost the new port.

## Resources

### References

**Backend: real-time features (nikhtib)**

- [Spring Boot WebSocket Tutorial: Real-Time Chat App with STOMP & Java](https://youtu.be/LF3Tn41j6Oc) (video, Lilium Code): how to build a live chat with WebSocket and STOMP.
- [Spring Boot Tutorial, Full Course 2023](https://youtu.be/9SGDpanrc8U) (video, Amigoscode): the basics of Spring Boot.
- [Spring Data JPA documentation](https://docs.spring.io/spring-data/jpa/reference/jpa.html): how to save and read data with repositories.
- [LiveKit documentation](https://docs.livekit.io/intro/overview/): how to add video and voice calls.

**Backend: lessons, bookings and search (retahri)**

- [Understanding JPA, Spring Data JPA and ORM in Java Spring Boot](https://medium.com/@aravindcsebe/understanding-jpa-spring-data-jpa-and-orm-in-java-spring-boot-663a64376b14): how Java objects are saved in database tables.
- [Efficiently using enum in entity class](https://sakthipriyan.com/building-systems/blogs/efficiently-using-enum-in-entity-class/): how to store enums, such as a booking's status, in the database.
- [Spring documentation](https://docs.spring.io/): our main reference, very useful for many parts of the backend.
- [Spring Initializr](https://start.spring.io/): used to create the project and choose its frameworks and dependencies, which are listed in `pom.xml`.
- [Spring Boot Explained In 2 minutes](https://www.youtube.com/watch?v=-ILh8pl5lj8) (video, CodeHead): a quick introduction to Spring Boot.
- [Spring Boot Tutorial for Beginners, Full Course 2025](https://www.youtube.com/watch?v=Cw0J6jYJtzw) (video, Amigoscode): the best course I found for learning backend development with Java and Spring Boot. I skipped the View part, because our frontend is not written in Java.

**Backend: authentication and user accounts (risattou)**

- [What Is JWT and Why Should You Use JWT](https://youtu.be/7Q17ubqLfaM) (video, Web Dev Simplified): how JSON Web Tokens work.
- [OAuth 2 Crash Course](https://youtu.be/7Ap7nVShIIU) (video in Arabic, Tamer Mohamed): how OAuth 2.0 sign-in works.
- [Spring Boot Tutorial for Beginners 2025](https://youtu.be/gJrjgg1KVL4) (video, Programming with Mosh): the basics of Spring Boot.

**Frontend: design and admin app (mohchaib)**

- [Next.js documentation](https://nextjs.org/docs): routing, server rendering and route handlers.
- [shadcn/ui documentation](https://ui.shadcn.com/docs): the base components of our design system.
- [ReUI documentation](https://reui.io/docs): the event calendar and the stepper.
- [Excalidraw documentation](https://docs.excalidraw.com): the whiteboard in the live session.
- [React Hook Form](https://react-hook-form.com/docs) and [Zod](https://zod.dev): form state and validation.
- [Phosphor Icons](https://phosphoricons.com): the icons used in both apps.
- [Boring Avatars](https://boringavatars.com): the default avatars, generated from the user's ID.

**Frontend: lab room (abraimi)**

- [Excalidraw documentation](https://docs.excalidraw.com): the API used to read, update and merge the drawings.
- [STOMP.js documentation](https://stomp-js.github.io/): the WebSocket client for the whiteboard and the chat.
- [LiveKit documentation](https://docs.livekit.io/intro/overview/): rooms, tracks and screen sharing, and the server configuration.
- [Turborepo documentation](https://turborepo.com/docs): the monorepo, and how to build it in Docker.

**DevOps and security (abraimi)**

- [Docker multi-stage builds](https://docs.docker.com/build/building/multi-stage/) and [Docker Compose](https://docs.docker.com/compose/): the images and the whole stack.
- [nginx documentation](https://nginx.org/en/docs/): reverse proxy, HTTPS, WebSocket and rate limiting.
- [OWASP Core Rule Set documentation](https://coreruleset.org/docs/): paranoia levels, and how to handle false positives.
- [Vault AppRole](https://developer.hashicorp.com/vault/docs/auth/approle): how services log in to Vault.
- [Prometheus](https://prometheus.io/docs/introduction/overview/) and [Grafana](https://grafana.com/docs/grafana/latest/) documentation: metrics, alert rules and dashboards.
- [Gatus](https://github.com/TwiN/gatus): the status pages.
- [pg_dump](https://www.postgresql.org/docs/17/app-pgdump.html): the database backups.

### How we used AI

**nikhtib** used Claude to:

- learn new concepts, and explain them in simple words;
- find good resources;
- get ideas when she was stuck;
- spot cases she had missed.

**retahri** used Claude to:

- explain the code before writing each line, and review it afterwards, in the `session` and `matching` packages;
- audit these two packages;
- help with organization and with keeping the work in sync with the rest of the team;
- explain the methods written by teammates that these packages use.

**risattou** used Claude to:

- learn how two-factor authentication (TOTP) works and how to implement it;
- understand BCrypt (salt and cost), SHA-256 and AES, and when to use each one;
- write the tests;
- remove unused code and shorten comments.

**mohchaib** used figma AI and ChatGPT to:

- explain frontend code and flows, such as sign-in and token refresh;
- review the client and admin apps, and help track down bugs;
- explain the backend endpoints written by teammates that the screens use;
- help write documentation, including parts of this README.

**abraimi** used Claude Code and OpenCode to:

- debug issues;
- try out different configurations before settling on the working version;
- check the monitoring and security setup against the requirements of the subject;
- summarize the DevOps work, and write and review my parts of this README;
- generate the function and config documentation.
