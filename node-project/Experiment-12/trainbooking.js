// server.js

const express = require('express');
const app = express();
const port = 3000;

// In-memory data store for seats
const seats = {
  1: { status: 'available', lockedUntil: null },
  2: { status: 'available', lockedUntil: null },
  3: { status: 'available', lockedUntil: null },
  4: { status: 'available', lockedUntil: null },
  5: { status: 'available', lockedUntil: null },
};

// Lock expiration time (in milliseconds)
const LOCK_TIMEOUT = 60 * 1000; // 1 minute

// Helper function to check if a lock has expired
const isLockExpired = (seatId) => {
  const seat = seats[seatId];
  if (seat.status === 'locked' && seat.lockedUntil < Date.now()) {
    // Lock has expired, reset the seat to 'available'
    seat.status = 'available';
    seat.lockedUntil = null;
    return true;
  }
  return false;
};

// Helper function to get seat status, considering expired locks
const getSeatStatus = (seatId) => {
  isLockExpired(seatId); // Check and update status if lock expired
  return seats[seatId];
};

// GET /seats: View all available seats
app.get('/seats', (req, res) => {
  // Check and update status for all seats
  Object.keys(seats).forEach(seatId => isLockExpired(seatId));

  const seatStatus = {};
  for (const seatId in seats) {
    seatStatus[seatId] = { status: seats[seatId].status };
  }
  res.status(200).json(seatStatus);
});

// POST /lock/:seatId: Temporarily lock a seat
app.post('/lock/:seatId', (req, res) => {
  const seatId = req.params.seatId;
  const seat = getSeatStatus(seatId);

  if (!seat) {
    return res.status(404).json({ message: 'Seat not found' });
  }

  if (seat.status === 'available') {
    seat.status = 'locked';
    seat.lockedUntil = Date.now() + LOCK_TIMEOUT;
    return res.status(200).json({ message: `Seat ${seatId} locked successfully. Confirm within 1 minute.` });
  } else if (seat.status === 'locked') {
    return res.status(409).json({ message: 'Seat is already locked.' });
  } else if (seat.status === 'booked') {
    return res.status(409).json({ message: 'Seat is already booked.' });
  }
});

// POST /confirm/:seatId: Confirm a locked seat booking
app.post('/confirm/:seatId', (req, res) => {
  const seatId = req.params.seatId;
  const seat = getSeatStatus(seatId);

  if (!seat) {
    return res.status(404).json({ message: 'Seat not found' });
  }

  if (seat.status === 'locked') {
    seat.status = 'booked';
    seat.lockedUntil = null;
    return res.status(200).json({ message: `Seat ${seatId} booked successfully!` });
  } else {
    return res.status(400).json({ message: 'Seat is not locked and cannot be booked' });
  }
});

// Start the server
app.listen(port, () => {
  console.log(`Ticket booking system listening at http://localhost:${port}`);
});