const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'food_ordering',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

async function fixSessionsTable() {
  try {
    console.log('🔧 Fixing sessions table...');
    
    // Check if sessions table exists
    const tableExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'sessions'
      );
    `);

    if (!tableExists.rows[0].exists) {
      console.log('❌ Sessions table does not exist. Creating it...');
      
      // Create sessions table with proper constraints
      await pool.query(`
        CREATE TABLE sessions (
          id SERIAL PRIMARY KEY,
          user_id INTEGER UNIQUE NOT NULL REFERENCES users(id),
          last_message TEXT,
          context_json JSONB,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      
      console.log('✅ Sessions table created with unique constraint');
    } else {
      // Check if unique constraint already exists
      const constraintCheck = await pool.query(`
        SELECT constraint_name 
        FROM information_schema.table_constraints 
        WHERE table_name = 'sessions' 
        AND constraint_type = 'UNIQUE'
        AND constraint_name LIKE '%user_id%'
      `);

      if (constraintCheck.rows.length === 0) {
        console.log('📝 Adding unique constraint to existing sessions table...');
        
        // Add unique constraint to existing table
        await pool.query(`
          ALTER TABLE sessions 
          ADD CONSTRAINT sessions_user_id_unique UNIQUE (user_id)
        `);
        
        console.log('✅ Unique constraint added to sessions table');
      } else {
        console.log('✅ Sessions table already has unique constraint');
      }
    }

    // Create index for better performance
    console.log('📊 Creating index for sessions table...');
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)
    `);
    console.log('✅ Index created');

    console.log('🎉 Sessions table fix completed successfully!');

  } catch (error) {
    console.error('❌ Error fixing sessions table:', error.message);
  } finally {
    await pool.end();
  }
}

fixSessionsTable();