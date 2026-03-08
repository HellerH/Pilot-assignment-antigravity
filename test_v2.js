const API_URL = 'http://localhost:3001/api';

async function runV2Tests() {
  console.log('--- Starting V2 Integration Tests ---');
  let adminToken = '';
  let pilotToken = '';
  let pilotId = '';

  // 1. Test Admin Security Code
  try {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `admin_v2_test_${Date.now()}@test.com`,
        password: 'password123',
        role: 'ADMIN',
        name: 'V2 Admin',
        admin_code: 'WRONG_CODE'
      })
    });
    if (res.status === 403) {
       console.log('✅ Admin registration blocked with wrong secret code.');
    } else {
       const text = await res.text();
       console.error('❌ Admin registered without valid code!', text);
    }

    // Register valid Admin
    const email = `admin_v2_test_valid_${Date.now()}@test.com`;
    const validRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email,
        password: 'password123',
        role: 'ADMIN',
        name: 'V2 Admin',
        admin_code: 'DELTA_ADMIN_2026'
      })
    });
    
    // Login to get token
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: 'password123' })
    });
    
    if (!loginRes.ok) {
        console.error("Login failed!", await loginRes.text());
        return;
    }
    const { token } = await loginRes.json();
    adminToken = token;
    console.log('✅ Admin registered and logged in with valid code.');

  } catch (error) {
    console.error('Error in Admin Test:', error);
  }

  // 2. Test Distance Calculation
  try {
    const flightObj = {
      flight_number: `DL${Math.floor(Math.random() * 1000)}`,
      departure_time: new Date(Date.now() + 86400000).toISOString(),
      origin: 'ATL',
      destination: 'JFK', // ATL-JFK is ~660nm. At 450knots, flight time is 1.46 hrs + 0.75 taxi = 2.21 hrs
      required_license_type: 'A321'
    };
    
    const fRes = await fetch(`${API_URL}/flights`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
      body: JSON.stringify(flightObj)
    });
    
    const createdFlight = await fRes.json();
    if (createdFlight.distance_nm > 0 && createdFlight.arrival_time) {
       console.log(`✅ Distance calculated: ${createdFlight.distance_nm} nm. Arrival time auto-set: ${createdFlight.arrival_time}`);
    } else {
       console.error('❌ Distance/Arrival calculation failed.', createdFlight);
    }
  } catch(e) { console.error('Error in Distance Test', e); }

  console.log('🎉 V2 checks finished!');
}

runV2Tests();
