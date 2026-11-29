const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function backupDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('ERROR: MONGODB_URI is not defined in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    const db = mongoose.connection.db;
    const dbName = db.databaseName;
    console.log(`Connected to database: ${dbName}`);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(__dirname, '../../backups', `backup_${timestamp}`);
    fs.mkdirSync(backupDir, { recursive: true });

    const collections = await db.listCollections().toArray();
    const backupManifest = {
      database: dbName,
      createdAt: new Date().toISOString(),
      collections: {}
    };

    for (const col of collections) {
      const records = await db.collection(col.name).find({}).toArray();
      const filePath = path.join(backupDir, `${col.name}.json`);
      fs.writeFileSync(filePath, JSON.stringify(records, null, 2));
      backupManifest.collections[col.name] = {
        count: records.length,
        file: `${col.name}.json`
      };
      console.log(`Backed up ${records.length} records from '${col.name}' to ${filePath}`);
    }

    const manifestPath = path.join(backupDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(backupManifest, null, 2));
    console.log(`\nBackup successfully completed! Manifest saved to: ${manifestPath}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Backup failed:', err.message);
    process.exit(1);
  }
}

backupDatabase();
