import {Pool} from 'pg';
import dotenv from 'dotenv';

dotenv.config();

class Database {
    public pool: Pool;
    constructor(){
    this.pool = new Pool({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT as any,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
        });
    }

    /**
     * Initialize database and create table if not exists
     */
    async initialize() {
        const client = await this.pool.connect();
        try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS public.users (
            id SERIAL PRIMARY KEY,
            name VARCHAR NOT NULL,
            age INT NOT NULL,
            address JSONB NULL,
            additional_info JSONB NULL
            )
        `);
        console.log('Database initialized');
        } catch (error) {
        console.error('Error initializing database:', (error as Error).message);
        throw error;
        } finally {
        client.release();
        }
    }

    /**
     * Clear all records from users table
     */
    async clearTable() {
        const client = await this.pool.connect();
        try {
        await client.query('TRUNCATE TABLE public.users RESTART IDENTITY');
        console.log('Cleared existing records');
        } catch (error) {
        console.error('Error clearing table:', (error as Error).message);
        throw error;
        } finally {
        client.release();
        }
    }

    // Transform JSON record to database format
    transformRecord(record: any) {
        const mandatory = ['name', 'age'];
        const result: any = {
        name: null,
        age: null,
        address: null,
        additional_info: {}
        };

        // Extract mandatory fields
        if (record.name) {
            const firstName = record.name.firstName || '';
            const lastName = record.name.lastName || '';
            result.name = `${firstName} ${lastName}`.trim();
        }

        if (record.age) {
            result.age = parseInt(record.age);
        }

        // Extract address
        if (record.address) {
            result.address = JSON.stringify(record.address);
        }

        // Extract additional info (everything except mandatory fields and address)
        for (const key in record) {
            if (!mandatory.includes(key) && key !== 'address') {
                result.additional_info[key] = record[key];
            }
        }

        // Convert additional_info to JSON string if not empty
        if (Object.keys(result.additional_info).length > 0) {
            result.additional_info = JSON.stringify(result.additional_info);
            } else {
            result.additional_info = null;
        }

        return result;
    }

    // Get all users from database
    async getAllUsers(): Promise<any> {
        let client;
        try {
        client = await this.pool.connect();
        const result = await client.query('SELECT * FROM public.users ORDER BY id');
        return {
            success: true,
            count: result.rows.length,
            users: result.rows
        };
        } catch (error) {
        throw error;
        } finally {
        if (client) client.release();
        }
    }


    /**
     * Insert users from JSON data
     */
    async insertUsers(records: any[]) {
        const client = await this.pool.connect();
        let successCount = 0;
        let errorCount = 0;

        try {
            await client.query('BEGIN');

            for (const record of records) {
            try {
                const transformedData = this.transformRecord(record);
                
                await client.query(
                `INSERT INTO public.users (name, age, address, additional_info) 
                    VALUES ($1, $2, $3, $4)`,
                [
                    transformedData.name,
                    transformedData.age,
                    transformedData.address,
                    transformedData.additional_info
                ]
                );
                successCount++;
            } catch (err) {
                errorCount++;
                console.error(`Error inserting record:`, (err as Error).message);
            }
            }

            await client.query('COMMIT');
            console.log(`Inserted ${successCount} records successfully`);
            if (errorCount > 0) {
                console.log(`Failed to insert ${errorCount} records`);
            }
        } catch (error) {
            await client.query('ROLLBACK');
            console.error('Error inserting users:', (error as Error).message);
            throw error;
        } finally {
            client.release();
        }
    }

    // Calculate age distribution
     async getAgeDistribution(): Promise<any> {
    let client: any;
    try {
      client = await this.pool.connect();
      const result = await client.query('SELECT age FROM public.users');
      
      const ages = result.rows.map((row: any) => row.age);
      
      if (ages.length === 0) {
        return { success: true, message: 'No users found', distribution: {} };
      }

      const distribution = {
        'below_20': 0,
        '20_to_40': 0,
        '40_to_60': 0,
        'above_60': 0
      };

      ages.forEach((age: number) => {
        if (age < 20) distribution.below_20++;
        else if (age >= 20 && age < 40) distribution['20_to_40']++;
        else if (age >= 40 && age < 60) distribution['40_to_60']++;
        else distribution.above_60++;
      });

      const total = ages.length;
      const percentages = {
        'below_20': ((distribution.below_20 / total) * 100).toFixed(2),
        '20_to_40': ((distribution['20_to_40'] / total) * 100).toFixed(2),
        '40_to_60': ((distribution['40_to_60'] / total) * 100).toFixed(2),
        'above_60': ((distribution.above_60 / total) * 100).toFixed(2)
      };

      return {
        success: true,
        totalUsers: total,
        distribution: percentages
      };
    } catch (error) {
      throw error;
    } finally {
      if (client) client.release();
    }
  }

    // Close database pool
    async close() {
        await this.pool.end();
    }
}


export default Database;