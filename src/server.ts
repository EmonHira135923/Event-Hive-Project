import app from "./app";
import config from "./config";
import { pool } from "./config/db";
import { Schema } from "./config/Schema";

const startProject = async () => {
    const time = await pool.query(Schema.startDBQuery);
    console.log(`Event Hive Project is runnings on port: ${time.rows[0].now} `);
    app.listen(config.port, () => {
    console.log(`Event Hive Project is runnings on port ${config.port}.`);
  });
};

startProject();
