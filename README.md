# CSV to JSON Converter API

A Node.js application that converts CSV files to JSON and stores them in PostgreSQL database with age distribution analytics.

## Features

- Custom CSV parser (no external CSV parsing libraries)
- Support for nested properties using dot notation (e.g., `name.firstName`)
- PostgreSQL database integration
- Age distribution analytics
- RESTful API endpoints
- Handles large files (50000+ records)
- Supports infinite property depth

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- pgAdmin (for database management)

## Installation Steps

### 1. Install Node.js Dependencies

```bash
npm install
```

### 2. Setup PostgreSQL Database

#### Using pgAdmin:

1. **Open pgAdmin** and connect to your PostgreSQL server
2. **Create a new database:**
   - Right-click on "Databases"
   - Select "Create" → "Database"
   - Name: `csv_converter`
   - Owner: `postgres` (or your username)
   - Click "Save"

3. **Verify database creation:**
   - Expand "Databases" in the left panel
   - You should see `csv_converter`

#### Using psql (alternative):

```bash
psql -U postgres
CREATE DATABASE csv_converter;
\q
```

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password_here
DB_NAME=csv_converter

# CSV File Configuration
CSV_FILE_PATH=./data/users.csv

# Server Configuration
PORT=3000
```

**Important:** Replace `your_password_here` with your actual PostgreSQL password.

### 4. Create Data Directory and CSV File

```bash
mkdir data
```

Place the sample CSV file (`users.csv`) in the `data` folder.

## Running the Application

### Start the server:

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

### Process CSV File:

Use curl or any HTTP client:

```bash
curl -X POST http://localhost:3000/process-csv
```

Or use a tool like Postman:
- Method: POST
- URL: http://localhost:3000/process-csv

## API Endpoints

### 1. Health Check
```
GET /health
```
Check if the API is running.

### 2. Process CSV
```
POST /process-csv
```
Reads the CSV file, converts to JSON, uploads to database, and prints age distribution report.

### 3. Get Age Distribution
```
GET /age-distribution
```
Returns age distribution analytics as JSON.

### 4. Get All Users
```
GET /users
```
Returns all users from the database.

## Checking Database in pgAdmin

### Method 1: Using Query Tool

1. Open pgAdmin
2. Navigate to: `Servers` → `PostgreSQL` → `Databases` → `csv_converter`
3. Right-click on `csv_converter` and select "Query Tool"
4. Run queries:

```sql
-- View all users
SELECT * FROM public.users;

-- View user count
SELECT COUNT(*) FROM public.users;

-- View age distribution
SELECT 
  CASE 
    WHEN age < 20 THEN '< 20'
    WHEN age >= 20 AND age < 40 THEN '20-40'
    WHEN age >= 40 AND age < 60 THEN '40-60'
    ELSE '> 60'
  END as age_group,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM public.users), 2) as percentage
FROM public.users
GROUP BY age_group
ORDER BY MIN(age);

-- View address JSON
SELECT id, name, age, address::json FROM public.users;

-- View additional info JSON
SELECT id, name, additional_info::json FROM public.users;
```

### Method 2: Using Table View

1. Navigate to: `Databases` → `csv_converter` → `Schemas` → `public` → `Tables`
2. Right-click on `users` table
3. Select "View/Edit Data" → "All Rows"
4. Browse the data in a spreadsheet-like interface

## Database Schema

```sql
CREATE TABLE public.users (
  id SERIAL PRIMARY KEY,
  name VARCHAR NOT NULL,              -- firstName + lastName
  age INT NOT NULL,                   -- User age
  address JSONB NULL,                 -- Address object as JSON
  additional_info JSONB NULL          -- All other properties as JSON
);
```

### Field Mapping:

- **name**: Concatenation of `name.firstName` and `name.lastName`
- **age**: Direct mapping from CSV
- **address**: All `address.*` properties stored as JSONB
- **additional_info**: All remaining properties (gender, phone, etc.) stored as JSONB

## CSV Format

### Rules:
- First line must contain headers
- Use dot notation for nested properties (e.g., `address.city`)
- Mandatory fields: `name.firstName`, `name.lastName`, `age`
- Sub-properties must be adjacent in the file

### Example CSV:
```csv
name.firstName,name.lastName,age,address.line1,address.city,gender
Rohit,Prasad,35,A-563 Rakshak Society,Pune,male
Priya,Sharma,28,B-101 Green Valley,Mumbai,female
```

## Expected Console Output

When you run `/process-csv`, you'll see:

```
Reading CSV file from: ./data/users.csv
Parsed 5 records from CSV file

Sample Record (JSON):
{
  "name": {
    "firstName": "Rohit",
    "lastName": "Prasad"
  },
  "age": 35,
  "address": {
    "line1": "A-563 Rakshak Society",
    "line2": "New Pune Road",
    "city": "Pune",
    "state": "Maharashtra"
  },
  "gender": "male",
  "phone": {
    "mobile": "9876543210",
    "home": "020-12345678"
  }
}
Database table initialized successfully
Cleared existing records from users table
Inserted 5 records successfully
```

## Troubleshooting

### Database Connection Error
- Verify PostgreSQL is running
- Check credentials in `.env` file
- Ensure database `csv_converter` exists
- Check if PostgreSQL is listening on port 5432

### CSV File Not Found
- Verify `data/users.csv` exists
- Check `CSV_FILE_PATH` in `.env` file
- Ensure file has correct permissions

### Port Already in Use
- Change `PORT` in `.env` file
- Kill process using port 3000: `lsof -ti:3000 | xargs kill`

## Testing with Large Files

To test with 50000+ records, generate a large CSV:

```javascript
// generate-large-csv.js
const fs = require('fs');

const headers = 'name.firstName,name.lastName,age,address.line1,address.city,gender\n';
let csv = headers;

for (let i = 1; i <= 50000; i++) {
  csv += `User${i},Test${i},${Math.floor(Math.random() * 80) + 10},Address ${i},City ${i},${i % 2 === 0 ? 'male' : 'female'}\n`;
}

fs.writeFileSync('./data/large_users.csv', csv);
console.log('Generated 50000 records');
```

Run: `node generate-large-csv.js`

Update `.env`: `CSV_FILE_PATH=./data/large_users.csv`

## Project Structure

```
csv-to-json-api/
├── src/
│   ├── index.js         # Main application & API routes
│   ├── csvParser.js     # Custom CSV parser
│   └── database.js      # Database operations
├── data/
│   └── users.csv        # Sample CSV file
├── .env                 # Environment configuration
├── package.json         # Dependencies
└── README.md           # Documentation
```

