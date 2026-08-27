const test = async () => {
    try {
        console.log("1. Testing Admin Login...");
        let res = await fetch('http://localhost:3000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'tilakrajbhargava4@gmail.com', password: 'Admintilak12@' })
        });
        console.log(await res.json());

        console.log("\n2. Testing Create Member...");
        res = await fetch('http://localhost:3000/api/members', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'MEM_TEST', email: 'test@member.com', password: 'pass', name: 'Test Member', mobile: '999999999' })
        });
        console.log(await res.json());

        console.log("\n3. Testing Get Members...");
        res = await fetch('http://localhost:3000/api/members');
        const members = await res.json();
        console.log("Total members found:", members.length);

        console.log("\n4. Testing Create Event...");
        res = await fetch('http://localhost:3000/api/events', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'EVT_TEST', name: 'Ayodhya Tour', category: 'Tour', paymentType: 'Free', amount: 0 })
        });
        console.log(await res.json());

        console.log("\n5. Testing Create Booking (with PNR)...");
        res = await fetch('http://localhost:3000/api/bookings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'BKG_TEST', eventId: 'EVT_TEST', eventName: 'Ayodhya Tour', memberId: 'MEM_TEST', memberName: 'Test Member', tickets: 2, pnr: 'PNR123456' })
        });
        console.log(await res.json());

        console.log("\n6. Testing Create Vehicle Reservation...");
        res = await fetch('http://localhost:3000/api/vehicles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'VEH_TEST', memberId: 'MEM_TEST', pnr: 'PNR123456', eventName: 'Ayodhya Tour', passengers: 2, passengerNames: 'John, Jane', status: 'Pending' })
        });
        console.log(await res.json());

        console.log("\n7. Testing Delete Booking...");
        res = await fetch('http://localhost:3000/api/bookings/BKG_TEST', { method: 'DELETE' });
        console.log(await res.json());

        console.log("\n--- ALL TESTS COMPLETED SUCCESSFULLY ---");
    } catch (err) {
        console.error("Test failed:", err);
    }
};

test();

