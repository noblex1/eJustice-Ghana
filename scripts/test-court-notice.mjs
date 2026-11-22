#!/usr/bin/env node

/**
 * Test script to create a court notice and send email
 * Run: node scripts/test-court-notice.mjs
 */

// Calculate tomorrow's date in YYYY-MM-DD format
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const courtDate = tomorrow.toISOString().split('T')[0];

// Calculate next week for next sitting
const nextWeek = new Date();
nextWeek.setDate(nextWeek.getDate() + 7);
const nextSittingAt = nextWeek.toISOString().split('T')[0];

console.log('🧪 Testing Court Notice System');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('');
console.log('📋 Test Details:');
console.log(`   Court: High Court, Accra`);
console.log(`   Date not sitting: ${courtDate} (Tomorrow)`);
console.log(`   Next sitting: ${nextSittingAt}`);
console.log(`   Recipient: mrgem156@gmail.com`);
console.log('');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('');
console.log('📝 To test manually:');
console.log('');
console.log('1. Open: http://localhost:3000/signin');
console.log('   Email: registrar.accra@ejustice.demo');
console.log('   Password: demo1234');
console.log('');
console.log('2. Navigate to: Court notices → Create notice');
console.log('');
console.log('3. Fill the form:');
console.log(`   • Court: High Court, Accra`);
console.log(`   • Date: ${courtDate}`);
console.log('   • Reason: Judge unavailable');
console.log('   • Message: Justice Tetteh is attending a judicial training session.');
console.log('            All matters scheduled for this date will be rescheduled.');
console.log(`   • Next sitting: ${nextSittingAt}`);
console.log('');
console.log('4. Click "Publish notice"');
console.log('');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('');
console.log('✉️  Email will be sent to: mrgem156@gmail.com');
console.log('📧 Check your inbox for the notification!');
console.log('');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
