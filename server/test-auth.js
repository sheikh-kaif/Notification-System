// Test file to verify auth endpoints
// Run: node test-auth.js

const axios = require('axios');

const API_URL = 'http://localhost:5000/api/auth';

async function testAuth() {
  console.log('🧪 Testing Authentication System...\n');

  try {
    // Test 1: Health check
    console.log('1️⃣  Testing server health...');
    const healthResponse = await axios.get('http://localhost:5000/api/health');
    console.log('✅ Server is running:', healthResponse.data);
    console.log('');

    // Test 2: Register
    console.log('2️⃣  Testing registration...');
    const testEmail = `test-${Date.now()}@example.com`;
    const testUsername = `user-${Date.now()}`;
    
    const registerResponse = await axios.post(`${API_URL}/register`, {
      email: testEmail,
      username: testUsername,
      password: 'password123',
      confirmPassword: 'password123',
    });
    console.log('✅ Registration successful!');
    console.log('Token received:', registerResponse.data.token.substring(0, 20) + '...');
    console.log('User:', registerResponse.data.user);
    console.log('');

    const token = registerResponse.data.token;

    // Test 3: Verify token
    console.log('3️⃣  Testing token verification...');
    const verifyResponse = await axios.post(
      `${API_URL}/verify`,
      {},
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    console.log('✅ Token verification successful!');
    console.log('User:', verifyResponse.data.user);
    console.log('');

    // Test 4: Login
    console.log('4️⃣  Testing login...');
    const loginResponse = await axios.post(`${API_URL}/login`, {
      email: testEmail,
      password: 'password123',
    });
    console.log('✅ Login successful!');
    console.log('Token received:', loginResponse.data.token.substring(0, 20) + '...');
    console.log('User:', loginResponse.data.user);
    console.log('');

    console.log('🎉 All tests passed! Your authentication system is working!');

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    console.error('\nTroubleshooting:');
    console.error('1. Make sure the server is running on port 5000');
    console.error('2. Make sure MongoDB is running');
    console.error('3. Check .env file for correct configuration');
  }
}

testAuth();
