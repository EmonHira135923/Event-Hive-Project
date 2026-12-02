# EventHive API

A REST API for organizing events, reserving tickets, and managing bookings, built with **TypeScript**, **Express 5**, and **PostgreSQL**.

Attendees can browse events and manage their bookings. Organizers can also create and manage their own events.

**[Live API](https://event-hive-api-three.vercel.app/)** · **[GitHub Repository](https://github.com/EmonHira135923/Event-Hive-Project)** · **[Interview Video](https://drive.google.com/drive/folders/14jnXlbSASljDw22RkDeb8s8JpZn6r1fa?usp=drive_link)**

> [!IMPORTANT]
> API paths, HTTP methods, access rules, request keys, and response shapes are part of the assignment contract and should not be changed.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Roles and Permissions](#roles-and-permissions)
- [API Reference](#api-reference)
  - [Overview](#overview)
  - [Authentication](#authentication)
  - [Response Format](#response-format)
  - [Auth Endpoints](#auth-endpoints)
  - [Event Endpoints](#event-endpoints)
  - [Booking Endpoints](#booking-endpoints)
- [Database Schema](#database-schema)
- [Deployment](#deployment)
- [Interview Video](#interview-video)
- [Submission Checklist](#submission-checklist)

---

## Features

- **Secure authentication:** hashed passwords and JWT-based sessions
- **Role-based access control:** separate attendee and organizer permissions
- **Event discovery:** public event list, search, and detail endpoints
- **Event management:** organizer-only creation, update, and deletion
- **Ticket booking:** seat availability and price checks
- **Booking management:** view and cancel your own bookings
- **Consistent errors:** centralized error responses

## Tech Stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js 22.x or 24.x |
| Language | TypeScript (strict mode) |
| Framework | Express 5 |
| Database | PostgreSQL with `pg` |
| Authentication | `jsonwebtoken` |
| Password hashing | `bcrypt` |

---

## Getting Started

### Prerequisites

- Node.js 22.x or 24.x
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/EmonHira135923/Event-Hive-Project.git
cd Event-Hive-Project
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file from the example:

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Then set your PostgreSQL connection string and a private JWT secret:

```env
PORT=5000
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

| Variable | Description |
| --- | --- |
| `PORT` | Port the server listens on |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Private key used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |

### 4. Start the development server

```bash
npm run dev
```

The server initializes the database tables on startup. The local base URL is `http://localhost:5000`.

---

## Project Structure

```text
src/
├── app.ts
├── server.ts
├── config/
│   ├── db.ts
│   ├── env.ts
│   └── Schema.ts
├── middleware/
│   ├── auth.middleware.ts
│   └── error.middleware.ts
├── modules/
│   ├── auth/
│   ├── event/
│   └── booking/
├── types/
└── utils/
```

Each feature module contains its route, controller, service, and related files.

---

## Roles and Permissions

| Action | Public | Attendee | Organizer |
| --- | :---: | :---: | :---: |
| Browse and search events | ✅ | ✅ | ✅ |
| Book tickets | ❌ | ✅ | ✅ (not own events) |
| View and cancel own bookings | ❌ | ✅ | ✅ |
| Create events | ❌ | ❌ | ✅ |
| Update and delete events | ❌ | ❌ | ✅ (own events only) |

All events are public; there is no draft or published state.

---

## API Reference

**Base path:** `/api/v1`

### Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/signup` | Public | [Register a user](#register) |
| `POST` | `/api/v1/auth/login` | Public | [Log in](#log-in) |
| `POST` | `/api/v1/events` | Organizer | [Create an event](#create-an-event) |
| `GET` | `/api/v1/events` | Public | [List and search events](#list-and-search-events) |
| `GET` | `/api/v1/events/:id` | Public | [Get one event](#get-one-event) |
| `PATCH` | `/api/v1/events/:id` | Event owner | [Update an event](#update-an-event) |
| `DELETE` | `/api/v1/events/:id` | Event owner | [Delete an event](#delete-an-event) |
| `POST` | `/api/v1/bookings` | Authenticated | [Book tickets](#book-tickets) |
| `GET` | `/api/v1/bookings` | Authenticated | [Get your bookings](#get-your-bookings) |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Booking owner | [Cancel a booking](#cancel-a-booking) |

### Authentication

Protected endpoints accept either authorization header format:

```http
Authorization: Bearer <JWT_TOKEN>
```

```http
Authorization: <JWT_TOKEN>
```

The token contains the user's `id` and `role`. Supported roles are `attendee` and `organizer`.

### Response Format

**Success**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error"
}
```

| Status | Meaning |
| --- | --- |
| `200` | Successful read, update, or delete |
| `201` | Resource created |
| `400` | Validation failure or rejected request |
| `401` | Missing, malformed, expired, or invalid token, or invalid login credentials |
| `403` | Valid token with insufficient permissions |
| `404` | Resource not found |
| `409` | Conflict with the current state |
| `500` | Unexpected server error (raw SQL errors are never sent to clients) |

---

### Auth Endpoints

#### Register

```http
POST /api/v1/auth/signup
```

**Access:** Public

`role` is optional and defaults to `attendee`. Accepted values are `attendee` and `organizer`.

**Request body**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Response:** `201 Created`. The password is never included.

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

| Error | Cause |
| --- | --- |
| `400` | Validation failure |
| `409` | Email already registered |

#### Log in

```http
POST /api/v1/auth/login
```

**Access:** Public

**Request body**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Response:** `200 OK` with a JWT and public user details.

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

| Error | Cause |
| --- | --- |
| `400` | Validation failure |
| `401` | Invalid email or password (same message for either case) |

---

### Event Endpoints

#### Create an event

```http
POST /api/v1/events
```

**Access:** Organizer only

- All fields below are required.
- `total_seats` must be greater than zero.
- `price` must be zero or greater.
- The organizer ID is taken from the JWT, not the request body.

**Request body**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TypeScript patterns.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

**Response:** `201 Created`. `available_seats` is initialized to `total_seats`.

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TypeScript patterns.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

| Error | Cause |
| --- | --- |
| `400` | Validation failure |
| `401` | Missing or invalid token |
| `403` | Caller is not an organizer |

#### List and search events

```http
GET /api/v1/events
GET /api/v1/events?search=TypeScript
```

**Access:** Public

- `search` is a case-insensitive partial match on the event title or description.
- Results are ordered newest first.
- An empty result returns `200 OK` with `"data": []`.

**Response:** `200 OK`

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TypeScript patterns.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

#### Get one event

```http
GET /api/v1/events/:id
```

**Access:** Public

**Response:** `200 OK` with the event and organizer details.

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TypeScript patterns.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

| Error | Cause |
| --- | --- |
| `400` | Invalid ID |
| `404` | Event not found |

#### Update an event

```http
PATCH /api/v1/events/:id
```

**Access:** Only the organizer who created the event

Send at least one of: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

**Request body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Rules**

- Only supplied fields are updated.
- When `total_seats` changes, `available_seats` is recalculated as the new total minus confirmed tickets sold.
- A new total below the number already sold is rejected with `400`.
- A price change does not affect the `total_price` of existing bookings.

**Response:** `200 OK` with the updated event.

| Error | Cause |
| --- | --- |
| `400` | Validation failure, empty body, or `total_seats` below tickets sold |
| `401` | Missing or invalid token |
| `403` | Caller is not the owner |
| `404` | Event not found |

#### Delete an event

```http
DELETE /api/v1/events/:id
```

**Access:** Only the organizer who created the event

An event with confirmed bookings cannot be deleted. Cancelled bookings are removed with the event.

**Response:** `200 OK`

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

| Error | Cause |
| --- | --- |
| `400` | Event has confirmed bookings |
| `401` | Missing or invalid token |
| `403` | Caller is not the owner |
| `404` | Event not found |

---

### Booking Endpoints

#### Book tickets

```http
POST /api/v1/bookings
```

**Access:** Attendee or organizer (organizers cannot book their own events)

**Request body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

`tickets_booked` must be greater than zero. The API checks event existence, ownership, event date, and available seats, then calculates `total_price` from the event price and ticket count.

**Response:** `201 Created`

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

| Error | Cause |
| --- | --- |
| `400` | Validation failure, insufficient seats, or event already passed |
| `401` | Missing or invalid token |
| `403` | Organizer booking their own event |
| `404` | Event not found |

#### Get your bookings

```http
GET /api/v1/bookings
```

**Access:** Any authenticated user

Returns only the caller's bookings, newest first. An empty list returns `200 OK` with `"data": []`.

**Response:** `200 OK`

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

| Error | Cause |
| --- | --- |
| `401` | Missing or invalid token |

#### Cancel a booking

```http
PATCH /api/v1/bookings/:id/cancel
```

**Access:** An authenticated attendee or organizer, for their own booking

A cancelled booking returns its seats to the event.

**Response:** `200 OK` with the cancelled booking.

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

| Error | Cause |
| --- | --- |
| `400` | Invalid ID or event already passed |
| `401` | Missing or invalid token |
| `403` | Booking belongs to another user |
| `404` | Booking not found |
| `409` | Booking already cancelled |

---

## Database Schema

The application creates three tables at startup.

### `users`

| Field | Rules |
| --- | --- |
| `id` | Primary key |
| `name` | Required |
| `email` | Required, unique |
| `password` | Required, hashed |
| `role` | Required, `attendee` (default) or `organizer` |
| `created_at`, `updated_at` | Timestamps |

### `events`

| Field | Rules |
| --- | --- |
| `id` | Primary key |
| `title`, `description`, `category` | Required |
| `date`, `location` | Required |
| `total_seats` | Greater than zero |
| `available_seats` | From zero through `total_seats` |
| `price` | Non-negative, two decimal places |
| `organizer_id` | Required, references `users.id` |
| `created_at`, `updated_at` | Timestamps |

### `bookings`

| Field | Rules |
| --- | --- |
| `id` | Primary key |
| `event_id` | Required, references `events.id` |
| `attendee_id` | Required, references `users.id` |
| `tickets_booked` | Greater than zero |
| `total_price` | Required, calculated at booking time |
| `status` | Required, `confirmed` (default) or `cancelled` |
| `created_at`, `updated_at` | Timestamps |

### Data integrity

- The schema enforces required fields, unique emails, role and status values, positive seat and ticket counts, non-negative prices, and foreign-key relationships.
- Timestamps are set on insert and refreshed on updates.
- Events with confirmed bookings cannot be deleted. Cancelled bookings are removed when their event is deleted.
- Related organizer and event details may be fetched with a SQL `JOIN` or with separate queries combined by the application.

---

## Deployment

The live API is available at **https://event-hive-api-three.vercel.app/**.

The assignment specifies deployment on Render, Railway, or Vercel, with PostgreSQL hosted on NeonDB, Supabase, or Aiven.

---

## Interview Video

**[Watch the interview video](https://drive.google.com/drive/folders/14jnXlbSASljDw22RkDeb8s8JpZn6r1fa?usp=drive_link)**

Requirements: answer any two of the questions below, 2 to 4 minutes each, recorded in landscape with your face visible, and uploaded to Google Drive or YouTube as an accessible link.

1. How does JWT authentication work, and how should Express middleware verify tokens?
2. How does role-based access control separate organizer and attendee permissions?
3. How do parameterized SQL queries prevent SQL injection?
4. What is PostgreSQL connection pooling, and why use `pg.Pool`?
5. How does centralized error middleware handle application errors?

---