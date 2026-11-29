const dotenv = require('dotenv');
const mongoose = require('mongoose');

// Load environment variables
dotenv.config();

const { connectDB } = require('../config/db');

/**
 * Migration Script: Migrate all ADMIN role records to PRINCIPAL
 * - Bypasses schema validation to query raw documents
 * - Updates role: 'ADMIN' -> 'PRINCIPAL'
 * - Leaves all other fields, passwords, employee IDs, and tokens intact
 * - Verifies 0 ADMIN records remain
 */
async function migrateAdminToPrincipal() {
  console.log('\n======================================================');
  console.log('🔄 MIGRATION: Transferring Administrator Accounts to Principal');
  console.log('======================================================\n');

  const connected = await connectDB();
  if (!connected) {
    console.error('❌ Could not connect to MongoDB. Ensure MONGODB_URI is valid in backend/.env.');
    process.exit(1);
  }

  try {
    const usersCollection = mongoose.connection.collection('users');

    // 1. Check existing ADMIN users
    const adminUsers = await usersCollection.find({ role: 'ADMIN' }).toArray();
    console.log(`Found ${adminUsers.length} user(s) with role 'ADMIN'.`);

    if (adminUsers.length === 0) {
      console.log('ℹ️  No users found with role "ADMIN". Database already migrated or clean.');
    } else {
      adminUsers.forEach((u) => {
        console.log(`  - Migrating: ${u.email} (${u.name}, ID: ${u.employeeId})`);
      });

      // 2. Perform atomic migration
      const updateResult = await usersCollection.updateMany(
        { role: 'ADMIN' },
        { 
          $set: { 
            role: 'PRINCIPAL',
            updatedAt: new Date()
          } 
        }
      );

      console.log(`✅ Successfully updated ${updateResult.modifiedCount} account(s) to role: 'PRINCIPAL'.`);
    }

    // 3. Verification check
    const remainingAdminCount = await usersCollection.countDocuments({ role: 'ADMIN' });
    console.log(`\nVerification: Remaining users with role 'ADMIN': ${remainingAdminCount}`);

    if (remainingAdminCount > 0) {
      throw new Error(`Migration verification failed: ${remainingAdminCount} ADMIN accounts still exist.`);
    }

    // 4. Summary of current role distribution
    const roleStats = await usersCollection.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]).toArray();

    console.log('\n📊 Current Database Role Distribution:');
    roleStats.forEach((stat) => {
      console.log(`  - ${stat._id || 'NONE'}: ${stat.count} user(s)`);
    });

    console.log('\n✨ Database migration completed successfully!\n');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
}

migrateAdminToPrincipal();
