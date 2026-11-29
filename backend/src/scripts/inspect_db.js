const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function inspectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('ERROR: MONGODB_URI is not defined in .env');
    process.exit(1);
  }

  // Obfuscate credentials for display
  const maskedUri = uri.replace(/\/\/(.*):(.*)@/, '//***:***@');
  console.log(`Connecting to: ${maskedUri}`);

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    const db = mongoose.connection.db;
    const dbName = db.databaseName;
    console.log(`Connected successfully! Database Name: ${dbName}`);

    const collections = await db.listCollections().toArray();
    console.log(`Found ${collections.length} collections:`);

    const summary = {};
    for (const col of collections) {
      const count = await db.collection(col.name).countDocuments();
      const sample = await db.collection(col.name).find({}).limit(3).toArray();
      summary[col.name] = { count, sample };
      console.log(` - Collection '${col.name}': ${count} documents`);
    }

    // Save inspection summary to a file
    const backupDir = path.join(__dirname, '../../backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    const inspectPath = path.join(backupDir, 'inspection_report.json');
    fs.writeFileSync(inspectPath, JSON.stringify({ dbName, collections: summary, timestamp: new Date() }, null, 2));
    console.log(`Inspection report written to: ${inspectPath}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  }
}

inspectDatabase();
