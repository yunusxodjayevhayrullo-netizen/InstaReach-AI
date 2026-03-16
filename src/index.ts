import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import accountsRouter from './routes/accounts';
import strategyRouter from './routes/strategy';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api/accounts', accountsRouter);
app.use('/api/strategy', strategyRouter);

// Catch-all: serve dashboard
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🚀 Instagram AI Assistant running at http://localhost:${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}`);
  console.log(`\nMake sure to configure your API keys in .env file!\n`);
});

export default app;
