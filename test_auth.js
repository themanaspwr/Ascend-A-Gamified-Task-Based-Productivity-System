async function testAuth() {
    console.log("=== Testing Auth API ===");

    // Generate random username for testing
    const username = 'testuser_' + Date.now();
    const password = 'password123';
    let token = null;

    // 1. Register
    console.log(`\nRegistering user: ${username}`);
    const regRes = await fetch('http://localhost:8081/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const regData = await regRes.json();
    console.log('Register Response:', regData);
    if (!regRes.ok) throw new Error('Registration failed');

    // 2. Login
    console.log(`\nLogging in user: ${username}`);
    const loginRes = await fetch('http://localhost:8081/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const loginData = await loginRes.json();
    console.log('Login Response:', loginData);
    if (!loginRes.ok) throw new Error('Login failed');
    token = loginData.token;

    // 3. Save State
    console.log(`\nSaving initial state...`);
    const mockState = { level: 2, currentXP: 50, dp: 10 };
    const saveRes = await fetch('http://localhost:8081/api/state', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ state: mockState })
    });
    const saveData = await saveRes.json();
    console.log('Save State Response:', saveData);

    // 4. Load State
    console.log(`\nLoading state...`);
    const loadRes = await fetch('http://localhost:8081/api/state', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });
    const loadData = await loadRes.json();
    console.log('Load State Response:', loadData);

    if (loadData.state.level === mockState.level && loadData.state.currentXP === mockState.currentXP) {
        console.log('\n✅ ALL TESTS PASSED: Auth and State Sync working successfully.');
    } else {
        console.log('\n❌ TESTS FAILED: State mismatch.');
    }
}

testAuth().catch(console.error);
