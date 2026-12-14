import { createApp } from './app.js';
import { initializeDatabase } from './db.js';

const PORT = Number(process.env.PORT) || 5050;
const db = initializeDatabase();
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Scholaris API server running at http://localhost:${PORT}`);
});
