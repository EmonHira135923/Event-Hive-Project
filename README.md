# EventHive API

A TypeScript and PostgreSQL API for organizing events, reserving tickets, and managing bookings. Attendees can browse events and manage their bookings; organizers can create and manage their own events.

> API paths, HTTP methods, access rules, request keys, and response shapes are part of the assignment contract and should not be changed.

## Project links

- **GitHub repository:** [Event-Hive-Project](https://github.com/EmonHira135923/Event-Hive-Project)
- **Live API:** Add the deployment URL here.
- **Interview video:** Add the public video URL here.

## Features

- Sign up and log in with hashed passwords and JWT authentication.
- Public event list, search, and detail endpoints.
- Organizer-only event creation, update, and deletion.
- Ticket booking with seat availability and price checks.
- View and cancel your own bookings.
- Centralized error responses.

## Technology

- Node.js 22.x or 24.x
- TypeScript with strict mode
- Express 5
- PostgreSQL with `pg`
- `bcrypt` and `jsonwebtoken`

## Project structure

```text
src/
  app.ts
  server.ts
  config/
    db.ts
    env.ts
    Schema.ts
  middleware/
    auth.middleware.ts
    error.middleware.ts
  modules/
    auth/
    event/
    booking/
  types/
  utils/
```

Each feature module contains its route, controller, service, and related files.

## Roles

- **Attendee:** browse and search public events, book tickets, view booking history, and cancel their own bookings.
- **Organizer:** attendee actions, except booking their own events; create, update, and delete their own events.

All events are public; there is no draft or published state.

## Getting started

### Requirements

- Node.js 22.x or 24.x
- PostgreSQL

### Install and configure

```powershell
npm install
Copy-Item .env.example .env
```

Open `.env` and set your PostgreSQL connection string and a private JWT secret:

```env
PORT=5000
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

Start the development server:

```powershell
npm run dev
```

The server initializes the database tables when it starts. The local API base URL is `http://localhost:5000`.

## Authentication

Protected endpoints accept either authorization header format:

```http
Authorization: Bearer <JWT_TOKEN>
```

```http
Authorization: <JWT_TOKEN>
```

The token contains the user's `id` and `role`. The supported roles are `attendee` and `organizer`.

## API reference

Base path: `/api/v1`

### Authentication

#### Register

```http
POST /api/v1/auth/signup
```

Public. `role` is optional and defaults to `attendee`.
The accepted roles are `attendee` and `organizer`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Returns `201 Created` with the new user. The password is never included in the response.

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

Errors: `400` validation failure; `409` email already registered.

#### Log in

```http
POST /api/v1/auth/login
```

Public.

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Returns `200 OK` with a JWT and public user details.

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

Errors: `400` validation failure; `401` invalid email or password (the message is the same for either case).

### Events

#### Create an event

```http
POST /api/v1/events
```

Organizer only. The organizer ID is taken from the JWT, not the request body.
All fields in the example are required. `total_seats` must be greater than zero and `price` must be zero or greater.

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

Returns `201 Created`. `available_seats` is initialized to `total_seats`.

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

Errors: `400` validation failure; `401` missing or invalid token; `403` caller is not an organizer.

#### List and search events

```http
GET /api/v1/events
GET /api/v1/events?search=TypeScript
```

Public. Search is a case-insensitive partial match on the event title or description. Results are ordered newest first. An empty result returns `200 OK` with `"data": []`.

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

Public. The response includes the event and organizer details.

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

Errors: `400` invalid ID; `404` event not found.

#### Update an event

```http
PATCH /api/v1/events/:id
```

Only the organizer who created the event may update it. Send at least one of these fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Only supplied fields are updated. When `total_seats` changes, `available_seats` is recalculated as the new total minus confirmed tickets sold. If the new total is below the number already sold, the request is rejected with `400`. A price change does not change existing bookings' `total_price`.

Returns `200 OK` with the updated event.

Errors: `400` validation failure, empty body, or `total_seats` below tickets sold; `401` missing or invalid token; `403` not the owner; `404` event not found.

#### Delete an event

```http
DELETE /api/v1/events/:id
```

Only the organizer who created the event may delete it. An event with confirmed bookings cannot be deleted. Cancelled bookings are removed with the event.

Returns `200 OK`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings; `401` missing or invalid token; `403` not the owner; `404` event not found.

### Bookings

#### Book tickets

```http
POST /api/v1/bookings
```

Attendee or organizer. An organizer cannot book their own event.
`tickets_booked` must be greater than zero.

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The API checks event existence, ownership, event date, and available seats. It calculates `total_price` from the event price and ticket count.

Returns `201 Created`:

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

Errors: `400` validation failure, insufficient seats, or event already passed; `401` missing or invalid token; `403` organizer booking own event; `404` event not found.

#### Get your bookings

```http
GET /api/v1/bookings
```

Any authenticated user. Returns only that user's bookings, newest first. An empty list returns `200 OK` with `"data": []`.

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

Errors: `401` missing or invalid token.

#### Cancel a booking

```http
PATCH /api/v1/bookings/:id/cancel
```

An authenticated attendee or organizer may cancel their own booking. A cancelled booking returns its seats to the event.

Returns `200 OK` with the cancelled booking:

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

Errors: `400` invalid ID or event already passed; `401` missing or invalid token; `403` booking belongs to another user; `404` booking not found; `409` already cancelled.

## Database overview

The database has three tables:

| Table | Fields and rules |
| --- | --- |
| `users` | `id` primary key; required `name`, unique required `email`, required hashed `password`, required `role` (`attendee` or `organizer`, default `attendee`), `created_at`, and `updated_at`. |
| `events` | `id` primary key; required `title`, `description`, `category`, `date`, and `location`; `total_seats` greater than zero; `available_seats` from zero through `total_seats`; non-negative `price` with two decimal places; required `organizer_id` referencing `users.id`; timestamps. |
| `bookings` | `id` primary key; required `event_id` referencing `events.id` and `attendee_id` referencing `users.id`; `tickets_booked` greater than zero; required `total_price`; required `status` (`confirmed` or `cancelled`, default `confirmed`); timestamps. |

The schema enforces required fields, unique emails, role/status values, positive seat and ticket counts, non-negative prices, and foreign-key relationships. `total_price` is calculated from the ticket count and event price when a booking is created. Timestamps are set on insert and refreshed on updates. Cancelled bookings are removed when their event is deleted; events with confirmed bookings cannot be deleted. The application creates these tables at startup.

For organizer/event and booking/event details, related data may be returned using a SQL `JOIN` or separate queries combined by the application.

## Standard responses

Success responses use this shape:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Error responses use `success: false` and a message:

```json
{
  "success": false,
  "message": "Validation Error"
}
```

The API uses `200` for successful reads/updates/deletes, `201` for successful creation, and the error status codes listed for each endpoint. Missing, malformed, expired, or invalid tokens return `401`; a valid token with insufficient permissions returns `403`. For resource IDs, a missing resource returns `404`. Unexpected failures return `500 Internal Server Error`; raw SQL errors are not sent to clients.

## Interview video

Record answers to any two questions below. Keep each answer between 2 and 4 minutes, record in landscape with your face visible, and upload the video to Google Drive or YouTube as an accessible link.

1. How does JWT authentication work, and how should Express middleware verify tokens?
2. How does role-based access control separate organizer and attendee permissions?
3. How do parameterized SQL queries prevent SQL injection?
4. What is PostgreSQL connection pooling, and why use `pg.Pool`?
5. How does centralized error middleware handle application errors?

**Public video URL:** Add your link here.

## Submission checklist

- [ ] Public GitHub repository: [Event-Hive-Project](https://github.com/EmonHira135923/Event-Hive-Project)
- [ ] Add the live deployment URL.
- [ ] Add the public interview video URL.
- [ ] Prepare the database schema file required by the assignment.
- [ ] Confirm public links work when opened in a private browser window.
- [ ] Keep at least 10 meaningful commits showing project progress.

The assignment specifies deployment on Render, Railway, or Vercel, with PostgreSQL hosted on NeonDB, Supabase, or Aiven.

## Assignment schedule

- Release: November 26, 2026 at 8:00 PM.
- 60-mark deadline: December 2, 2026 at 11:59 PM.
- 50-mark deadline: December 3, 2026 at 11:59 PM.
- 30-mark period: after December 3, 2026 at 11:59 PM until before December 24, 2026 at 11:59 PM.

## Academic integrity

Submit your own work. Be prepared to explain the code. Do not copy repositories or read AI-generated or pre-written interview answers verbatim.