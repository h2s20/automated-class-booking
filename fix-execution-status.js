import * as sqlite from 'sqlite';
import sqlite3 from 'sqlite3';

const fixExecutionStatus = async () => {
  console.log('🔧 Fixing execution status constraint...\n');

  try {
    const database = await sqlite.open({
      filename: './database.sqlite',
      driver: sqlite3.Database
    });

    // First, let's fix any stuck 'running' executions
    console.log('1. Updating stuck running executions to failed...');
    const result = await database.run(`
      UPDATE executions
      SET status = 'failed',
          completed_at = CURRENT_TIMESTAMP,
          error_message = 'Execution interrupted - status fixed'
      WHERE status = 'running'
    `);
    console.log(`   Updated ${result.changes} stuck executions\n`);

    // Now we need to recreate the table with the new constraint
    console.log('2. Backing up existing executions...');
    await database.exec(`
      CREATE TABLE IF NOT EXISTS executions_backup AS
      SELECT * FROM executions
    `);

    const backupCount = await database.get('SELECT COUNT(*) as count FROM executions_backup');
    console.log(`   Backed up ${backupCount.count} executions\n`);

    // Drop the old table
    console.log('3. Dropping old executions table...');
    await database.exec('DROP TABLE IF EXISTS executions');
    console.log('   Old table dropped\n');

    // Create new table with updated constraint
    console.log('4. Creating new executions table with updated constraint...');
    await database.exec(`
      CREATE TABLE executions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        automation_id INTEGER NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'success', 'failed', 'try_again_later')),
        started_at DATETIME,
        completed_at DATETIME,
        metadata TEXT,
        error_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (automation_id) REFERENCES automations (id)
      )
    `);
    console.log('   New table created with try_again_later status support\n');

    // Restore data from backup
    console.log('5. Restoring execution data...');
    await database.exec(`
      INSERT INTO executions
      SELECT * FROM executions_backup
    `);

    const restoredCount = await database.get('SELECT COUNT(*) as count FROM executions');
    console.log(`   Restored ${restoredCount.count} executions\n`);

    // Clean up backup table
    console.log('6. Cleaning up backup table...');
    await database.exec('DROP TABLE executions_backup');
    console.log('   Backup table removed\n');

    console.log('✅ Database fix completed successfully!');
    console.log('   The executions table now supports the "try_again_later" status.');
    console.log('   All stuck "running" executions have been marked as "failed".\n');

    await database.close();
  } catch (error) {
    console.error('❌ Error fixing database:', error);
    console.error('\nIf the error persists, you may need to run: npm run seed:fresh');
    process.exit(1);
  }
};

fixExecutionStatus();