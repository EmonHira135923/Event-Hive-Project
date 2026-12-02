
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/modules/auth/auth.routes.ts
import { Router } from "express";

// src/config/db.ts
import pg from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  database_url: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN
};
var env_default = config;

// src/config/Schema.ts
var startDBQuery = `
    SELECT NOW()
`;
var userTableQuery = `
CREATE TABLE IF NOT EXISTS users(
  id SERIAL PRIMARY KEY,
  name VARCHAR(200)  NOT NULL,
  email VARCHAR(250) UNIQUE  NOT NULL,
  password VARCHAR(300) NOT NULL,
  role VARCHAR(100) NOT NULL CHECK(role IN ('attendee','organizer')) DEFAULT 'attendee',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
`;
var eventsTableQuery = `
CREATE TABLE IF NOT EXISTS events(
  id SERIAL PRIMARY KEY,
  organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200)  NOT NULL,
  description VARCHAR(500)  NOT NULL,
  category VARCHAR(200)  NOT NULL,
  date TIMESTAMP NOT NULL,
  location VARCHAR(100) NOT NULL,
  total_seats INT NOT NULL CHECK (total_seats > 0),
  available_seats INT NOT NULL CHECK (available_seats >=0 AND available_seats <= total_seats),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
`;
var bookingsTableQuery = `
CREATE TABLE IF NOT EXISTS bookings(
  id SERIAL PRIMARY KEY,
  event_id INT NOT NULL  REFERENCES events(id) ON DELETE CASCADE,
  attendee_id INT NOT NULL  REFERENCES users(id) ON DELETE CASCADE,
  tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
  status VARCHAR(100) NOT NULL CHECK (status IN ('confirmed','cancelled')) DEFAULT 'confirmed',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
`;
var createUserQuery = `
INSERT INTO users(name,email,password,role)  VALUES($1,$2,$3,$4) RETURNING *;
`;
var isUserValidQuery = `
SELECT * FROM users WHERE email = $1
`;
var createEventsQuery = `
INSERT INTO events(organizer_id,title,description,category,date,location,total_seats,available_seats,price) VALUES($1,$2,$3,$4,$5,$6,$7,$7,$8) RETURNING *;
`;
var getAllEventsQuery = `
SELECT * FROM events 
ORDER BY created_at DESC
`;
var searchGetAllEventsQuery = `
SELECT * FROM events
WHERE title ILIKE $1 OR description ILIKE $1
ORDER BY created_at DESC
`;
var getSingleEventQuery = `
SELECT events. *,
users.id AS organizer_user_id,
users.name AS organizer_name,
users.email AS organizer_email
FROM events
JOIN users
ON events.organizer_id = users.id
WHERE events.id = $1
`;
var updateEventQuery = `
UPDATE events
SET
  title = COALESCE($1, title),
  description = COALESCE($2, description),
  category = COALESCE($3, category),
  date = COALESCE($4, date),
  location = COALESCE($5, location),
  total_seats = COALESCE($6, total_seats),
  available_seats = COALESCE($7, available_seats),
  price = COALESCE($8, price),
  updated_at = NOW()
WHERE id = $9 AND organizer_id = $10
RETURNING *;
`;
var deleteEventQuery = `
DELETE FROM events
WHERE id = $1
`;
var hasConfirmedBookingsQuery = `
SELECT id
FROM bookings
WHERE event_id = $1 AND status = 'confirmed'
LIMIT 1
`;
var getConfirmedTicketsQuery = `
SELECT COALESCE(SUM(tickets_booked), 0) AS sold
FROM bookings
WHERE event_id = $1 AND status = 'confirmed'
`;
var createBookingQuery = `
WITH updated_event AS (
  UPDATE events
  SET available_seats = available_seats - $1,
  updated_at = NOW()
  WHERE id = $2 AND available_seats >= $1
  RETURNING id, price
)
INSERT INTO bookings(event_id,attendee_id,tickets_booked,total_price,status)
SELECT id, $3, $1, price * $1, 'confirmed'
FROM updated_event
RETURNING *;
`;
var findEventByIDQuery = `
SELECT * FROM events
WHERE id = $1
`;
var getAllBookingQuery = `
  SELECT
  bookings.id,
  bookings.tickets_booked,
  bookings.total_price,
  bookings.status,
  bookings.created_at,

  events.id AS event_id,
  events.title AS event_title,
  events.date AS event_date,
  events.location AS event_location

  FROM bookings
  JOIN events
  ON bookings.event_id = events.id
  WHERE bookings.attendee_id = $1

  ORDER BY bookings.created_at DESC;
`;
var findBookingByIDQuery = `
SELECT * FROM bookings
WHERE id = $1
`;
var cancelBookingQuery = `
WITH cancelled_booking AS (
  UPDATE bookings
  SET status = 'cancelled',
  updated_at = NOW()
  WHERE id = $1 AND status = 'confirmed'
  RETURNING *
),
restored_event AS (
  UPDATE events
  SET available_seats = events.available_seats + cancelled_booking.tickets_booked,
  updated_at = NOW()
  FROM cancelled_booking
  WHERE events.id = cancelled_booking.event_id
  RETURNING events.id
)
SELECT cancelled_booking.*
FROM cancelled_booking
JOIN restored_event ON restored_event.id = cancelled_booking.event_id;
`;
var Schema = {
  startDBQuery,
  userTableQuery,
  eventsTableQuery,
  bookingsTableQuery,
  createUserQuery,
  isUserValidQuery,
  createEventsQuery,
  getAllEventsQuery,
  searchGetAllEventsQuery,
  getSingleEventQuery,
  updateEventQuery,
  deleteEventQuery,
  hasConfirmedBookingsQuery,
  getConfirmedTicketsQuery,
  createBookingQuery,
  findEventByIDQuery,
  getAllBookingQuery,
  findBookingByIDQuery,
  cancelBookingQuery
};

// src/config/db.ts
var { Pool } = pg;
var pool = new Pool({
  connectionString: env_default.database_url
});
var startDB = async () => {
  const time = await pool.query(Schema.startDBQuery);
  await pool.query(Schema.userTableQuery);
  await pool.query(Schema.eventsTableQuery);
  await pool.query(Schema.bookingsTableQuery);
  console.log(`Event Hive Project is runnings on port: ${time.rows[0].now} `);
};

// src/utils/jwtHelper.ts
import jwt from "jsonwebtoken";
var generateToken = (payload) => {
  const payLoad = jwt.sign(payload, env_default.jwt_secret, {
    expiresIn: env_default.jwt_expires_in
  });
  return payLoad;
};
var verifyToken = (token) => {
  const Token = jwt.verify(token, env_default.jwt_secret);
  return Token;
};
var jwtHelper = {
  generateToken,
  verifyToken
};

// src/utils/passwordHashing.ts
import bcrypt from "bcrypt";
var hashPassword = async (pass) => {
  return await bcrypt.hash(pass, 10);
};
var comparePassword = async (pass, hashPass) => {
  return await bcrypt.compare(pass, hashPass);
};
var passwordHelper = {
  hashPassword,
  comparePassword
};

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
};

// src/modules/auth/auth.service.ts
var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var createUserIntoDB = async (payload) => {
  if (!payload || typeof payload.name !== "string" || payload.name.trim() === "" || typeof payload.email !== "string" || !emailRegex.test(payload.email.trim()) || typeof payload.password !== "string" || payload.password.trim() === "" || payload.role !== void 0 && payload.role !== "attendee" && payload.role !== "organizer") {
    throw new AppError("Validation Error", 400);
  }
  const { name, email, password, role } = payload;
  const cleanEmail = email.trim();
  const existingUser = await pool.query(Schema.isUserValidQuery, [cleanEmail]);
  if (existingUser.rows.length > 0) {
    throw new AppError("email already registered", 409);
  }
  const hashPassword2 = await passwordHelper.hashPassword(password);
  const result = await pool.query(Schema.createUserQuery, [
    name,
    cleanEmail,
    hashPassword2,
    role ?? "attendee"
  ]);
  delete result.rows[0].password;
  return result;
};
var loginUserIntoDB = async (email, password) => {
  if (typeof email !== "string" || !emailRegex.test(email.trim()) || typeof password !== "string" || password.trim() === "") {
    throw new AppError("Validation Error", 400);
  }
  const isUserValid = await pool.query(Schema.isUserValidQuery, [
    email.trim()
  ]);
  const user = isUserValid.rows[0];
  if (!user || !await passwordHelper.comparePassword(password, user.password)) {
    throw new AppError("invalid email or password", 401);
  }
  const jwtPayload = {
    id: user.id,
    role: user.role
  };
  const token = jwtHelper.generateToken(jwtPayload);
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    },
    token
  };
};
var authService = {
  createUserIntoDB,
  loginUserIntoDB
};

// src/utils/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.status).json({
    success: data.success,
    message: data.message,
    data: data.data
  });
};
var sendResponse_default = sendResponse;

// src/modules/auth/auth.controller.ts
var userRegister = async (req, res, next) => {
  try {
    const result = await authService.createUserIntoDB(req.body);
    sendResponse_default(res, {
      status: 201,
      success: true,
      message: "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var userLogin = async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const { user, token } = await authService.loginUserIntoDB(
      body.email,
      body.password
    );
    sendResponse_default(res, {
      status: 200,
      success: true,
      message: "Login successful",
      data: {
        token,
        user
      }
    });
  } catch (error) {
    next(error);
  }
};
var authController = {
  userRegister,
  userLogin
};

// src/middleware/auth.middleware.ts
var verifyToken2 = async (req, res, next) => {
  try {
    const authHeader = req.headers?.authorization;
    if (!authHeader) {
      throw new AppError("Missing token", 401);
    }
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
    if (!token || token.includes(" ")) {
      throw new AppError("invalid token", 401);
    }
    const decoded = jwtHelper.verifyToken(token);
    if (!decoded || typeof decoded === "string") {
      throw new AppError("invalid token", 401);
    }
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    return next(new AppError("invalid token", 401));
  }
};
var verifyRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError("caller is not an organizer", 403));
    }
    next();
  };
};
var authMiddleware = {
  verifyToken: verifyToken2,
  verifyRoles
};

// src/modules/auth/auth.routes.ts
var router = Router();
router.post("/signup", authController.userRegister);
router.post("/login", authController.userLogin);
var authRoutes = router;

// src/middleware/error.middleware.ts
var globalErrorHandler = (err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return sendResponse_default(res, {
      status: 400,
      success: false,
      message: "Validation Error"
    });
  }
  if (err.code === "23505") {
    return sendResponse_default(res, {
      status: 409,
      success: false,
      message: "email already registered"
    });
  }
  const status = err.statusCode ?? 500;
  const message = status === 500 ? "Internal Server Error" : err.message;
  return sendResponse_default(res, {
    status,
    success: false,
    message
  });
};
var error_middleware_default = globalErrorHandler;

// src/modules/event/event.routes.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var isValidDate = (value) => {
  if (Number.isNaN(Date.parse(value))) {
    return false;
  }
  const dateOnly = value.slice(0, 10);
  const date = new Date(dateOnly);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateOnly;
};
var createEventIntoDB = async (payload) => {
  if (!payload || typeof payload.title !== "string" || payload.title.trim() === "" || typeof payload.description !== "string" || payload.description.trim() === "" || typeof payload.category !== "string" || payload.category.trim() === "" || typeof payload.date !== "string" || !isValidDate(payload.date) || typeof payload.location !== "string" || payload.location.trim() === "" || typeof payload.total_seats !== "number" || !Number.isInteger(payload.total_seats) || payload.total_seats <= 0 || typeof payload.price !== "number" || payload.price < 0) {
    throw new AppError("Validation Error", 400);
  }
  const {
    organizer_id,
    title,
    price,
    category,
    date,
    location,
    description,
    total_seats
  } = payload;
  const result = await pool.query(Schema.createEventsQuery, [
    organizer_id,
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  ]);
  return result;
};
var getEventFromDB = async (search) => {
  if (search) {
    const result2 = await pool.query(Schema.searchGetAllEventsQuery, [
      `%${search}%`
    ]);
    return result2;
  }
  const result = await pool.query(Schema.getAllEventsQuery);
  return result;
};
var getSingleEventsFromDB = async (id) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid event id", 400);
  }
  const result = await pool.query(Schema.getSingleEventQuery, [id]);
  if (result.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  return result;
};
var updateEventsFromDB = async (payload, id, organizerId) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid id", 400);
  }
  if (!payload) {
    throw new AppError("Validation Error", 400);
  }
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  const fields = Object.keys(payload);
  if (fields.length === 0 || fields.some((field) => !allowedFields.includes(field))) {
    throw new AppError("Validation Error", 400);
  }
  if ("title" in payload && (typeof payload.title !== "string" || payload.title.trim() === "") || "description" in payload && (typeof payload.description !== "string" || payload.description.trim() === "") || "category" in payload && (typeof payload.category !== "string" || payload.category.trim() === "") || "date" in payload && (typeof payload.date !== "string" || !isValidDate(payload.date)) || "location" in payload && (typeof payload.location !== "string" || payload.location.trim() === "") || "total_seats" in payload && (typeof payload.total_seats !== "number" || !Number.isInteger(payload.total_seats) || payload.total_seats <= 0) || "price" in payload && (typeof payload.price !== "number" || payload.price < 0)) {
    throw new AppError("Validation Error", 400);
  }
  const eventResult = await pool.query(Schema.findEventByIDQuery, [id]);
  if (eventResult.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
    throw new AppError("Not the owner", 403);
  }
  const updatePayload = { ...payload };
  if ("total_seats" in payload) {
    const soldResult = await pool.query(Schema.getConfirmedTicketsQuery, [id]);
    const availableSeats = Number(payload.total_seats) - Number(soldResult.rows[0].sold);
    if (availableSeats < 0) {
      throw new AppError(
        "total_seats below tickets sold",
        400
      );
    }
    updatePayload.available_seats = availableSeats;
  }
  const result = await pool.query(Schema.updateEventQuery, [
    updatePayload.title ?? null,
    updatePayload.description ?? null,
    updatePayload.category ?? null,
    updatePayload.date ?? null,
    updatePayload.location ?? null,
    updatePayload.total_seats ?? null,
    updatePayload.available_seats ?? null,
    updatePayload.price ?? null,
    id,
    organizerId
  ]);
  if (result.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  return result;
};
var deleteEvents = async (id, organizerId) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid id", 400);
  }
  const eventResult = await pool.query(Schema.findEventByIDQuery, [id]);
  if (eventResult.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
    throw new AppError("Not the owner", 403);
  }
  const bookingsResult = await pool.query(Schema.hasConfirmedBookingsQuery, [
    id
  ]);
  if (bookingsResult.rows.length > 0) {
    throw new AppError("Event has confirmed bookings", 400);
  }
  const result = await pool.query(Schema.deleteEventQuery, [id]);
  if (result.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  return result;
};
var eventsService = {
  createEventIntoDB,
  getEventFromDB,
  getSingleEventsFromDB,
  updateEventsFromDB,
  deleteEvents
};

// src/modules/event/event.controller.ts
var createEvents = async (req, res, next) => {
  try {
    const eventData = {
      ...req.body,
      organizer_id: req.user.id
    };
    const result = await eventsService.createEventIntoDB(eventData);
    sendResponse_default(res, {
      status: 201,
      success: true,
      message: "Event created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var getAllEvents = async (req, res, next) => {
  try {
    const search = req.query.search;
    const result = await eventsService.getEventFromDB(search);
    sendResponse_default(res, {
      status: 200,
      success: true,
      message: "Events retrieved successfully",
      data: result.rows ?? []
    });
  } catch (error) {
    next(error);
  }
};
var getSingleEvents = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await eventsService.getSingleEventsFromDB(id);
    const event = result.rows[0];
    const eventData = {
      id: event.id,
      title: event.title,
      description: event.description,
      category: event.category,
      date: event.date,
      location: event.location,
      total_seats: event.total_seats,
      available_seats: event.available_seats,
      price: event.price,
      organizer_id: event.organizer_id,
      organizer: {
        id: event.organizer_user_id,
        name: event.organizer_name,
        email: event.organizer_email
      },
      created_at: event.created_at,
      updated_at: event.updated_at
    };
    sendResponse_default(res, {
      status: 200,
      success: true,
      message: "Event retrieved successfully",
      data: eventData
    });
  } catch (error) {
    next(error);
  }
};
var updateEvents = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await eventsService.updateEventsFromDB(
      req.body,
      id,
      Number(req.user.id)
    );
    sendResponse_default(res, {
      status: 200,
      success: true,
      message: "Event updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var deleteEvent = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await eventsService.deleteEvents(id, Number(req.user.id));
    sendResponse_default(res, {
      status: 200,
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
};
var eventController = {
  createEvents,
  getAllEvents,
  getSingleEvents,
  updateEvents,
  deleteEvent
};

// src/modules/event/event.routes.ts
var router2 = Router2();
router2.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer"),
  eventController.createEvents
);
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getSingleEvents);
router2.patch(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer"),
  eventController.updateEvents
);
router2.delete(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer"),
  eventController.deleteEvent
);
var eventRoutes = router2;

// src/modules/booking/booking.routes.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var createBookingIntoDB = async (payload, attendeeID) => {
  if (!payload || !Number.isInteger(payload.event_id) || payload.event_id <= 0 || !Number.isInteger(payload.tickets_booked) || payload.tickets_booked <= 0) {
    throw new AppError("Validation Error", 400);
  }
  const { event_id, tickets_booked } = payload;
  const eventResult = await pool.query(Schema.findEventByIDQuery, [event_id]);
  if (eventResult.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  const event = eventResult.rows[0];
  if (Number(event.organizer_id) === Number(attendeeID)) {
    throw new AppError("Organizers cannot book their own events", 403);
  }
  if (new Date(event.date).getTime() <= Date.now()) {
    throw new AppError("Event already passed", 400);
  }
  if (event.available_seats < tickets_booked) {
    throw new AppError("Insufficient available seats for this event", 400);
  }
  const result = await pool.query(Schema.createBookingQuery, [
    tickets_booked,
    event_id,
    attendeeID
  ]);
  if (result.rowCount === 0) {
    throw new AppError("Insufficient available seats for this event", 400);
  }
  return result;
};
var getAllBookingFromDB = async (attendeeID) => {
  const result = await pool.query(Schema.getAllBookingQuery, [attendeeID]);
  const bookings = result.rows.map((booking) => ({
    id: booking.id,
    event: {
      id: booking.event_id,
      title: booking.event_title,
      date: booking.event_date,
      location: booking.event_location
    },
    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at
  }));
  return bookings ?? [];
};
var cancelBookingIntoDB = async (bookingID, attendeeID) => {
  if (!Number.isInteger(bookingID) || bookingID <= 0) {
    throw new AppError("Invalid id", 400);
  }
  const bookingResult = await pool.query(Schema.findBookingByIDQuery, [
    bookingID
  ]);
  if (bookingResult.rowCount === 0) {
    throw new AppError("Booking not found", 404);
  }
  const booking = bookingResult.rows[0];
  if (Number(booking.attendee_id) !== Number(attendeeID)) {
    throw new AppError("Booking belongs to another user", 403);
  }
  if (booking.status === "cancelled") {
    throw new AppError("Already cancelled", 409);
  }
  const eventResult = await pool.query(Schema.findEventByIDQuery, [
    booking.event_id
  ]);
  const event = eventResult.rows[0];
  if (new Date(event.date).getTime() <= Date.now()) {
    throw new AppError("Event already passed", 400);
  }
  const result = await pool.query(Schema.cancelBookingQuery, [bookingID]);
  if (result.rowCount === 0) {
    throw new AppError("Already cancelled", 409);
  }
  return result.rows[0];
};
var bookingsService = {
  createBookingIntoDB,
  getAllBookingFromDB,
  cancelBookingIntoDB
};

// src/modules/booking/booking.controller.ts
var createBooking = async (req, res, next) => {
  try {
    const result = await bookingsService.createBookingIntoDB(
      req.body,
      req.user.id
    );
    sendResponse_default(res, {
      status: 201,
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var getAllBooking = async (req, res, next) => {
  try {
    const result = await bookingsService.getAllBookingFromDB(
      Number(req.user.id)
    );
    sendResponse_default(res, {
      status: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: result ?? []
    });
  } catch (error) {
    next(error);
  }
};
var cancelBooking = async (req, res, next) => {
  try {
    const result = await bookingsService.cancelBookingIntoDB(
      Number(req.params.id),
      Number(req.user.id)
    );
    sendResponse_default(res, {
      status: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  createBooking,
  getAllBooking,
  cancelBooking
};

// src/modules/booking/booking.routes.ts
var router3 = Router3();
router3.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer", "attendee"),
  bookingController.createBooking
);
router3.get("/", authMiddleware.verifyToken, bookingController.getAllBooking);
router3.patch(
  "/:id/cancel",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer", "attendee"),
  bookingController.cancelBooking
);
var bookingRoutes = router3;

// src/app.ts
var app = express();
app.use(
  cors({
    origin: "http://localhost:3000"
  })
);
app.use(express.json());
app.use(express.urlencoded());
app.get("/", (req, res) => {
  sendResponse_default(res, {
    status: 200,
    success: true,
    message: "This is Event Hive Project"
  });
});
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
var startProject = async () => {
  await startDB();
  app_default.listen(env_default.port, () => {
    console.log(`Event Hive Project is runnings on port ${env_default.port}.`);
  });
};
startProject();
//# sourceMappingURL=server.js.map