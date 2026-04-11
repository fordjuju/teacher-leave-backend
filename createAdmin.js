const mongoose = require('mongoose');
const Teacher = require('./models/Teacher');
require('dotenv').config();

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Update or create admin user
    const adminEmail = 'admin@school.com';
    let admin = await Teacher.findOne({ email: adminEmail });

    if (!admin) {
      admin = new Teacher({
        name: 'System Administrator',
        email: adminEmail,
        password: '$2b$10$oTiAuSfO0KUjJ26AfxWUAeoXpQZfydUD1aFtORig6VXTBdlHG.eXe', // Hash a password
        department: 'Administration',
        role: 'admin'
      });
      console.log('Creating new admin user...');
    } else {
      admin.role = 'admin';
      console.log('Updating existing user to admin...');
    }

    await admin.save();
    console.log('✅ Admin user created/updated successfully!');
    console.log('Email:', admin.email);
    console.log('Role:', admin.role);

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

createAdmin();
