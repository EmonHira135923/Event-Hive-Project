import pg from "pg";
import config from "./env";
import { Schema } from "./Schema";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.database_url,
});

export const startDB = async () => {
  const time = await pool.query(Schema.startDBQuery);
  await pool.query(Schema.userTableQuery);
  await pool.query(Schema.eventsTableQuery);
  await pool.query(Schema.bookingsTableQuery);
  // console.log(`Event Hive Project is runnings on port: ${time.rows[0].now} `);
  // console.log("User Table Created!!!!");
  // console.log("Event Table Created!!!!");
  // console.log("Bookings Table Created!!!!");
};
