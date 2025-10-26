import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import Database from './database';
import CSVParser from './csvParser';
import { testConnection } from './test-connection';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const database = new Database();
const csvParser = new CSVParser();

app.use(express.json());

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', message: 'CSV to JSON API is running' });
});

// Process CSV file and upload to database
app.post('/process-csv', async (req: Request, res: Response) => {
  try {
    console.log('\n' + '='.repeat(50));
    console.log('STARTING CSV PROCESSING');
    console.log('='.repeat(50));
    
    const csvFilePath = process.env.CSV_FILE_PATH || './data/users.csv';
    console.log(`Reading CSV file from: ${csvFilePath}`);
    
    const records = csvParser.parseCsv(csvFilePath);
    if (!records || records.length === 0) {
      throw new Error('No records parsed from CSV');
    }
    console.log(`Parsed ${records.length} records from CSV file`);
    
    if (records.length > 0) {
      console.log('\nSample Record (JSON):');
      console.log(JSON.stringify(records[0], null, 2));
    }
    
    await database.initialize();
    await database.clearTable();
    await database.insertUsers(records);
    const ageDistribution = await database.getAgeDistribution();
    
    res.json({
      success: true,
      message: 'CSV processed successfully',
      recordsProcessed: records.length,
      ageDistribution
    });
  } catch (error) {
    console.error('Error processing CSV:', (error as Error).message);
    res.status(500).json({
      success: false,
      error: (error as Error).message
    });
  }
});

// Get age distribution report
app.get('/age-distribution', async (req: Request, res: Response) => {
  try {
    const result = await database.getAgeDistribution();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message
    });
  }
});

// Get all users
app.get('/users', async (req: Request, res: Response) => {
  try {
    const result = await database.getAllUsers();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message
    });
  }
});

// Start server with connection test
async function startServer() {
  console.log('\nCSV to JSON Converter API');

  // Test database connection before starting
    console.log('\nTesting database connection...');
    await testConnection();
  
  app.listen(PORT, async () => {
    console.log(`\nServer running on port ${PORT}`);
    console.log(`\nAvailable endpoints:`);
    console.log(`  GET  /health           - Health check`);
    console.log(`  POST /process-csv      - Process CSV and upload to DB`);
    console.log(`  GET  /age-distribution - Get age distribution report`);
    console.log(`  GET  /users            - Get all users`);

    
    try {
      await database.initialize();
    } catch (error) {
      console.error('Failed to initialize database:', (error as Error).message);
    }
  });
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  await database.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\nSIGINT signal received: closing HTTP server');
  await database.close();
  process.exit(0);
});

// Start the server
startServer();