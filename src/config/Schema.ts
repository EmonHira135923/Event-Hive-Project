const startDBQuery = `
    SELECT NOW()
`;

const userTableQuery = `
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

const eventsTableQuery = `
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

const bookingsTableQuery = `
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

const createUserQuery = `
INSERT INTO users(name,email,password,role)  VALUES($1,$2,$3,$4) RETURNING *;
`;

const isUserValidQuery = `
SELECT * FROM users WHERE email = $1
`;

const createEventsQuery = `
INSERT INTO events(organizer_id,title,description,category,date,location,total_seats,available_seats,price) VALUES($1,$2,$3,$4,$5,$6,$7,$7,$8) RETURNING *;
`;

const getAllEventsQuery = `
SELECT * FROM events 
ORDER BY created_at DESC
`;
const searchGetAllEventsQuery = `
SELECT * FROM events
WHERE title ILIKE $1 OR description ILIKE $1
ORDER BY created_at DESC
`;
const getSingleEventQuery = `
SELECT events. *,
users.id AS organizer_user_id,
users.name AS organizer_name,
users.email AS organizer_email
FROM events
JOIN users
ON events.organizer_id = users.id
WHERE events.id = $1
`;

const updateEventQuery = `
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

const deleteEventQuery = `
DELETE FROM events
WHERE id = $1
`;

const hasConfirmedBookingsQuery = `
SELECT id
FROM bookings
WHERE event_id = $1 AND status = 'confirmed'
LIMIT 1
`;

const getConfirmedTicketsQuery = `
SELECT COALESCE(SUM(tickets_booked), 0) AS sold
FROM bookings
WHERE event_id = $1 AND status = 'confirmed'
`;

const createBookingQuery = `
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

const findEventByIDQuery = `
SELECT * FROM events
WHERE id = $1
`;

const getAllBookingQuery = `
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

const findBookingByIDQuery = `
SELECT * FROM bookings
WHERE id = $1
`;


const cancelBookingQuery = `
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

export const Schema = {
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
  cancelBookingQuery,
};
