import app from "./app";
import config from "./config/env";
import { startDB } from "./config/db";

const startProject = async () => {
  await startDB();
  app.listen(config.port, () => {
    // console.log(`Event Hive Project is runnings on port ${config.port}.`);
  });
};

startProject();
