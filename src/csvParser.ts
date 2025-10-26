import fs from 'fs';
class CSVParser {
    
  // Parse CSV file and convert to JSON objects
  // returns Array of parsed objects
    parseCsv(filePath:string){
        try {
            const fileContent = fs.readFileSync(filePath, 'utf-8');
            const lines = this.splitLines(fileContent);
            
            if (lines.length === 0) {
                throw new Error('CSV file is empty');
            }

            const headers = this.parseCSVLine(lines[0]);
            const records = [];

            for (let i = 1; i < lines.length; i++) {
                if (lines[i].trim() === '') continue;
                
                const values = this.parseCSVLine(lines[i]);
                const record = this.createNestedObject(headers, values);
                records.push(record);
            }

            return records;
            } catch (error) {
            throw new Error(`Error parsing CSV: ${(error as Error).message}`);
        }
    }

    // Split file content into lines, handling quoted values with newlines
    splitLines(content:string) {
        const lines = [];
        let currentLine = '';
        let insideQuotes = false;

        for (let i = 0; i < content.length; i++) {
        const char = content[i];
        
        if (char === '"') {
            insideQuotes = !insideQuotes;
            currentLine += char;
        } else if ((char === '\n' || char === '\r') && !insideQuotes) {
            if (currentLine.trim() !== '') {
            lines.push(currentLine);
            currentLine = '';
            }
            if (char === '\r' && content[i + 1] === '\n') {
            i++; // Skip \n in \r\n
            }
        } else {
            currentLine += char;
        }
        }

        if (currentLine.trim() !== '') {
        lines.push(currentLine);
        }

        return lines;
  }

  // Parse a single CSV line into values array
  parseCSVLine(line:string) {
    const values = [];
    let currentValue = '';
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        if (insideQuotes && line[i + 1] === '"') {
          currentValue += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        values.push(currentValue.trim());
        currentValue = '';
      } else {
        currentValue += char;
      }
    }
    
    values.push(currentValue.trim());
    return values;
  }

  //  Convert string value to appropriate type
  convertValue(value:any) {
    const trimmed = value.trim();
    
    if (trimmed === '') return null;
    
    // Check if it's a number
    if (!isNaN(trimmed) && trimmed !== '') {
      return Number(trimmed);
    }
    
    // Check if it's boolean
    if (trimmed.toLowerCase() === 'true') return true;
    if (trimmed.toLowerCase() === 'false') return false;
    
    return trimmed;
  }

  // Set nested property using dot notation
  setNestedProperty(obj: Record<string, any>, path: string, value: any) {
    const keys = path.split('.');
    let current = obj;

    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i].trim();
      if (!current[key]) {
        current[key] = {};
      }
      current = current[key];
    }

    const lastKey = keys[keys.length - 1].trim();
    current[lastKey] = this.convertValue(value);
  }

  //  Create nested object from dot-notated headers
  createNestedObject(headers: string[], values: string[]) {
    const result: Record<string, any> = {};

    for (let i = 0; i < headers.length; i++) {
      const header = headers[i].trim();
      const value = values[i] || '';
      
      if (header.includes('.')) {
        this.setNestedProperty(result, header, value);
      } else {
        result[header] = this.convertValue(value);
      }
    }

    return result;
  }
}

export default CSVParser;