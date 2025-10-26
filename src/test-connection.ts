import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

export async function testConnection() {
  // Test 1: Connect to postgres database (default)
  console.log('Test 1: Connecting to default postgres database...');
  const defaultPool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT as any,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'postgres', // Connect to default database
  });

  try {
    const client = await defaultPool.connect();
    console.log('Successfully connected to PostgreSQL server!');
    
    // Check if our database exists
    const result = await client.query(
      "SELECT datname FROM pg_database WHERE datname = $1",
      [process.env.DB_NAME]
    );
    
    if (result.rows.length === 0) {
      console.log(`Database '${process.env.DB_NAME}' does not exist`);
      console.log('\nCreating database...');
      
      try {
        await client.query(`CREATE DATABASE ${process.env.DB_NAME}`);
        console.log(`Database '${process.env.DB_NAME}' created successfully!`);
      } catch (err) {
        console.error('Error creating database:', (err as Error).message);
      }
    } else {
      console.log(`Database '${process.env.DB_NAME}' exists`);
    }
    
    client.release();
    await defaultPool.end();
  } catch (error) {
        console.error('Connection failed:', (error as Error).message);
    await defaultPool.end();
    process.exit(1);
  }

  
  const targetPool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT as any,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const client = await targetPool.connect();
    console.log(`Successfully connected to '${process.env.DB_NAME}' database!`);
    
    const result = await client.query('SELECT NOW()');
    console.log('  Server time:', result.rows[0].now);
    
    client.release();
    await targetPool.end();
    
    console.log('ALL TESTS PASSED - Database is ready!');
    
  } catch (error) {
    console.error('Connection failed:', (error as Error).message);
    await targetPool.end();
    process.exit(1);
  }
}
