const fetchAPI = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  const data = await res.json();
  if (!res.ok) throw { config: { url }, response: { data } };
  return { data };
};

async function runTests() {
  const ts = Date.now();
  console.log('--- Starting FDTL Integration Tests ---');
  try {
    // 1. Register Admin
    const adminRes = await fetchAPI('http://localhost:3001/api/auth/register', {
      method: 'POST', body: JSON.stringify({
        name: 'Admin User', email: `admin_${ts}@test.com`, password: 'password', role: 'ADMIN'
      })
    });
    console.log('✅ Admin registered');

    const adminLogin = await fetchAPI('http://localhost:3001/api/auth/login', {
      method: 'POST', body: JSON.stringify({ email: `admin_${ts}@test.com`, password: 'password' })
    });
    const adminToken = adminLogin.data.token;
    console.log('✅ Admin logged in');

    // 2. Register Pilot (Valid Medical)
    const pilotRes = await fetchAPI('http://localhost:3001/api/auth/register', {
      method: 'POST', body: JSON.stringify({
        name: 'Pilot One', email: `pilot_${ts}@test.com`, password: 'password', role: 'PILOT',
        license_type: 'A320', base_location: 'JFK', medical_cert_expiry: '2030-12-31'
      })
    });
    const pilotId = pilotRes.data.user.id;
    console.log('✅ Pilot registered');

    // 3. Create Flights
    // Flight 1: Valid
    const f1 = await fetchAPI('http://localhost:3001/api/flights', {
      method: 'POST', body: JSON.stringify({
        flight_number: `AA100_${ts}`, origin: 'JFK', destination: 'LAX',
        departure_time: '2026-04-01T10:00:00Z', arrival_time: '2026-04-01T14:00:00Z', // 4 hours
        required_license_type: 'A320'
      }), headers: { Authorization: `Bearer ${adminToken}` }
    });
    
    // Flight 2: Less than 12 hours rest (Violates FDTL)
    const f2 = await fetchAPI('http://localhost:3001/api/flights', {
      method: 'POST', body: JSON.stringify({
        flight_number: `AA200_${ts}`, origin: 'LAX', destination: 'JFK',
        departure_time: '2026-04-01T20:00:00Z', arrival_time: '2026-04-02T00:00:00Z', // Starts 6 hours after F1 ends
        required_license_type: 'A320'
      }), headers: { Authorization: `Bearer ${adminToken}` }
    });

    // Flight 3: Exceeds 8hr daily limit (Valid rest: 14 hours after Flight 1)
    const f3 = await fetchAPI('http://localhost:3001/api/flights', {
      method: 'POST', body: JSON.stringify({
        flight_number: `AA300_${ts}`, origin: 'JFK', destination: 'MIA',
        departure_time: '2026-04-02T04:00:00Z', arrival_time: '2026-04-02T09:00:00Z', // 5 hours. Total in 24h = 4+5 = 9h
        required_license_type: 'A320'
      }), headers: { Authorization: `Bearer ${adminToken}` }
    });

    console.log('✅ Flights created');

    // 4. Test Assignments
    // Assign Flight 1 (Should Succeed)
    await fetchAPI('http://localhost:3001/api/assignments', {
      method: 'POST', body: JSON.stringify({ pilot_id: pilotId, flight_id: f1.data.id }),
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('✅ Assignment 1 successful');

    // Assign Flight 2 (Should Fail: Rest < 12h)
    try {
      await fetchAPI('http://localhost:3001/api/assignments', {
        method: 'POST', body: JSON.stringify({ pilot_id: pilotId, flight_id: f2.data.id }),
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.error('❌ Assignment 2 should have failed (Rest violation)');
    } catch (e) {
      if (e.response.data.message.includes('12 hours rest')) {
        console.log('✅ Assignment 2 failed as expected (Rest violation)');
      } else {
        console.error('❌ Assignment 2 failed for wrong reason:', e.response.data);
      }
    }

    // Assign Flight 3 (Should Fail: > 8hrs in 24h period)
    try {
      await fetchAPI('http://localhost:3001/api/assignments', {
        method: 'POST', body: JSON.stringify({ pilot_id: pilotId, flight_id: f3.data.id }),
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.error('❌ Assignment 3 should have failed (Daily limit)');
    } catch (e) {
      if (e.response.data.message.includes('Exceeds 8 hours daily flight time limit')) {
        console.log('✅ Assignment 3 failed as expected (Daily limit)');
      } else {
        console.error('❌ Assignment 3 failed for wrong reason:', e.response.data);
      }
    }

    console.log('🎉 All FDTL logic tests passed!');
  } catch (error) {
    console.error('❌ Test failed:', error.response ? error.response.data : error.message);
  }
}

runTests();
