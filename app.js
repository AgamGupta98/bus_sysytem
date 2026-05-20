/**
 * BusEasy Bus Reservation System
 * Complete SPA logical engine, LocalStorage database simulation, and state manager
 */

// ==================== 1. DATABASE & SEED INITIALIZATION ====================

const CITIES = ["Delhi", "Mumbai", "Bangalore", "Chennai", "Pune", "Jaipur"];

const db = {
  get: (key) => JSON.parse(localStorage.getItem(`buseasy_${key}`)),
  set: (key, val) => localStorage.setItem(`buseasy_${key}`, JSON.stringify(val))
};

function seedDatabase() {
  // Seed Users
  if (!db.get("users")) {
    db.set("users", [
      {
        email: "user@email.com",
        password: "user123",
        name: "Ananya Gupta",
        mobile: "+91 9988776655",
        status: "Active", // Active, Blocked
        savedPassengers: [
          { name: "Gupta Sr", age: 58, gender: "Male" },
          { name: "Priya Sharma", age: 24, gender: "Female" }
        ]
      }
    ]);
  }

  // Seed Admins
  if (!db.get("admins")) {
    db.set("admins", [
      { email: "admin@buseasy.com", password: "admin123" }
    ]);
  }

  // Seed Buses
  if (!db.get("buses")) {
    db.set("buses", [
      { id: "B1", name: "BusEasy S-Class Luxury AC Sleeper", type: "AC Sleeper", totalSeats: 30, baseFare: 1200 },
      { id: "B2", name: "BusEasy Cyber Express Multi-Axle AC Seater", type: "AC Seater", totalSeats: 40, baseFare: 650 },
      { id: "B3", name: "BusEasy InterCity Non-AC Sleeper", type: "Non-AC Sleeper", totalSeats: 30, baseFare: 800 },
      { id: "B4", name: "BusEasy Titanium Double-Decker Premium AC Sleeper", type: "AC Sleeper", totalSeats: 36, baseFare: 1600 },
      { id: "B5", name: "BusEasy Route Shuttle Non-AC Seater", type: "Non-AC Seater", totalSeats: 40, baseFare: 400 }
    ]);
  }

  // Seed Routes
  if (!db.get("routes")) {
    db.set("routes", [
      { id: "R1", from: "Delhi", to: "Mumbai", distance: 1415, duration: "18h 30m" },
      { id: "R2", from: "Bangalore", to: "Chennai", distance: 346, duration: "6h 15m" },
      { id: "R3", from: "Mumbai", to: "Pune", distance: 148, duration: "3h 30m" },
      { id: "R4", from: "Delhi", to: "Jaipur", distance: 270, duration: "5h 00m" }
    ]);
  }

  // Seed Schedules
  if (!db.get("schedules")) {
    const todayStr = new Date().toISOString().split("T")[0];
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    const nextWeekStr = new Date(Date.now() + 86400000 * 4).toISOString().split("T")[0];

    db.set("schedules", [
      // Today schedules
      { id: "S1", busId: "B1", routeId: "R1", departure: "17:00", arrival: "11:30", date: todayStr, bookedSeats: ["L1", "L2", "U5"] },
      { id: "S2", busId: "B2", routeId: "R1", departure: "08:00", arrival: "23:00", date: todayStr, bookedSeats: ["S03", "S04", "S12"] },
      { id: "S3", busId: "B4", routeId: "R2", departure: "22:00", arrival: "04:15", date: todayStr, bookedSeats: ["L10", "L11", "U12"] },
      { id: "S4", busId: "B5", routeId: "R3", departure: "13:00", arrival: "16:30", date: todayStr, bookedSeats: ["S15", "S16"] },
      // Tomorrow schedules
      { id: "S5", busId: "B1", routeId: "R1", departure: "17:00", arrival: "11:30", date: tomorrowStr, bookedSeats: ["L1"] },
      { id: "S6", busId: "B3", routeId: "R4", departure: "19:00", arrival: "00:00", date: tomorrowStr, bookedSeats: [] },
      { id: "S7", busId: "B4", routeId: "R2", departure: "22:00", arrival: "04:15", date: tomorrowStr, bookedSeats: [] },
      // Next week
      { id: "S8", busId: "B1", routeId: "R1", departure: "17:00", arrival: "11:30", date: nextWeekStr, bookedSeats: [] }
    ]);
  }

  // Seed Bookings
  if (!db.get("bookings")) {
    db.set("bookings", [
      {
        pnr: "BUSE98201A",
        userId: "user@email.com",
        scheduleId: "S1",
        seats: ["L1", "L2"],
        paidAmount: 2400,
        status: "Active", // Active, Cancelled, Completed
        date: new Date().toISOString().split("T")[0],
        passengers: [
          { name: "Ananya Gupta", age: 24, gender: "Female" },
          { name: "Gupta Sr", age: 58, gender: "Male" }
        ]
      },
      {
        pnr: "BUSE45102X",
        userId: "user@email.com",
        scheduleId: "S4",
        seats: ["S15"],
        paidAmount: 400,
        status: "Completed",
        date: "2026-05-10",
        passengers: [
          { name: "Ananya Gupta", age: 24, gender: "Female" }
        ]
      }
    ]);
  }

  // Seed Feedback
  if (!db.get("feedback")) {
    db.set("feedback", [
      { pnr: "BUSE45102X", rating: 5, comments: "Amazing experience! Extremely clean sleeper seats and friendly driver." }
    ]);
  }

  // Seed Complaints
  if (!db.get("complaints")) {
    db.set("complaints", [
      {
        id: "TICK-701",
        userId: "user@email.com",
        category: "Refund Request",
        description: "My scheduled trip from Mumbai was cancelled. Requesting prompt refund of ticket BUSE45102X.",
        status: "Pending", // Pending, Resolved
        reply: "",
        date: "2026-05-19"
      }
    ]);
  }
}

// Initialize
seedDatabase();


// ==================== 2. GLOBAL STATE & SESSION ROUTING ====================

let currentUser = JSON.parse(sessionStorage.getItem("buseasy_current_user")) || null;
let activeCheckout = null; // Stores intermediate checkout states
let upiCountdownInterval = null;

// Views routing mechanism
function showView(viewId) {
  document.querySelectorAll(".view-section").forEach(view => {
    view.classList.remove("active");
  });
  
  const targetView = document.getElementById(`view-${viewId}`);
  if (targetView) {
    targetView.classList.add("active");
    window.scrollTo(0, 0);
  }

  // Handle header nav active styling
  document.querySelectorAll(".nav-link").forEach(link => {
    if (link.getAttribute("data-view") === viewId) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });

  // Load contextual page events
  if (viewId === "user-dashboard") {
    loadUserDashboard();
  } else if (viewId === "admin-dashboard") {
    loadAdminDashboard();
  }
}

// Session authorization UI refresh
function updateAuthUI() {
  const loginBtn = document.getElementById("nav-login-btn");
  const myBookingsBtn = document.getElementById("nav-my-bookings");
  const userProfileWrap = document.getElementById("nav-user-profile");
  const userNameTag = document.getElementById("nav-user-name");

  if (currentUser) {
    loginBtn.style.display = "none";
    myBookingsBtn.style.display = "inline-block";
    userProfileWrap.style.display = "flex";
    userNameTag.textContent = currentUser.name.split(" ")[0];
    
    // Auto-fill dashboard profile information
    document.getElementById("db-profile-name").textContent = currentUser.name;
    document.getElementById("db-profile-email").textContent = currentUser.email;
  } else {
    loginBtn.style.display = "inline-block";
    myBookingsBtn.style.display = "none";
    userProfileWrap.style.display = "none";
  }
}
updateAuthUI();


// ==================== 3. MODALS SYSTEM ====================

const modalTriggers = {
  "login": () => document.getElementById("modal-login").classList.add("active"),
  "register": () => document.getElementById("modal-register").classList.add("active"),
  "forgot": () => document.getElementById("modal-forgot").classList.add("active"),
  "admin-login": () => document.getElementById("modal-admin-login").classList.add("active"),
  "bus-crud": () => document.getElementById("modal-bus-crud").classList.add("active"),
  "route-crud": () => document.getElementById("modal-route-crud").classList.add("active"),
  "schedule-crud": () => document.getElementById("modal-schedule-crud").classList.add("active"),
  "saved-passenger": () => document.getElementById("modal-saved-passenger").classList.add("active"),
  "feedback": () => document.getElementById("modal-feedback").classList.add("active"),
};

function closeModal(modalName) {
  document.getElementById(`modal-${modalName}`).classList.remove("active");
}

document.querySelectorAll(".modal-close").forEach(closeBtn => {
  closeBtn.addEventListener("click", () => {
    closeModal(closeBtn.getAttribute("data-modal"));
  });
});

// Setup click outs
document.querySelectorAll(".modal-overlay").forEach(overlay => {
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) {
      overlay.classList.remove("active");
    }
  });
});


// ==================== 4. PASSENGER LANDING & BUS SEARCH ====================

// Autocomplete logic
function setupAutocomplete(inputId, listId) {
  const input = document.getElementById(inputId);
  const list = document.getElementById(listId);

  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    list.innerHTML = "";
    if (!query) {
      list.style.display = "none";
      return;
    }

    const matches = CITIES.filter(city => city.toLowerCase().includes(query));
    if (matches.length > 0) {
      matches.forEach(match => {
        const item = document.createElement("div");
        item.className = "autocomplete-item";
        item.textContent = match;
        item.addEventListener("click", () => {
          input.value = match;
          list.style.display = "none";
        });
        list.appendChild(item);
      });
      list.style.display = "block";
    } else {
      list.style.display = "none";
    }
  });

  document.addEventListener("click", (e) => {
    if (e.target !== input && e.target !== list) {
      list.style.display = "none";
    }
  });
}
setupAutocomplete("search-from", "from-autocomplete");
setupAutocomplete("search-to", "to-autocomplete");

// Set default search date to tomorrow
document.getElementById("search-date").value = new Date(Date.now() + 86400000).toISOString().split("T")[0];

// Search buses event
document.getElementById("search-buses-btn").addEventListener("click", () => {
  const from = document.getElementById("search-from").value.trim();
  const to = document.getElementById("search-to").value.trim();
  const date = document.getElementById("search-date").value;
  const pCount = parseInt(document.getElementById("search-passengers").value);

  if (!from || !to || !date) {
    alert("Please complete source city, destination city, and journey date.");
    return;
  }
  if (from.toLowerCase() === to.toLowerCase()) {
    alert("Source and Destination cities cannot be identical.");
    return;
  }

  executeBusSearch(from, to, date, pCount);
});

function executeBusSearch(from, to, date, pCount) {
  // Find Route ID
  const routes = db.get("routes");
  const route = routes.find(r => r.from.toLowerCase() === from.toLowerCase() && r.to.toLowerCase() === to.toLowerCase());
  
  if (!route) {
    alert(`Apologies! No direct lines connecting ${from} ↔ ${to} exist in our directory.`);
    return;
  }

  // Get matching schedules
  const schedules = db.get("schedules");
  const matchingSchedules = schedules.filter(s => s.routeId === route.id && s.date === date);

  // Set checkout metadata context
  activeCheckout = {
    route: route,
    date: date,
    passengerCount: pCount,
    selectedSeats: [],
    promoCode: null,
    discountAmount: 0
  };

  // Switch to Search Results screen
  document.getElementById("results-headline").textContent = `${from} to ${to}`;
  document.getElementById("results-date").textContent = `Journeys departing on ${date}`;
  showView("search-results");

  renderBusResults(matchingSchedules);
}

// Render Results Grid
function renderBusResults(schedulesList) {
  const container = document.getElementById("bus-results-list");
  container.innerHTML = "";

  if (schedulesList.length === 0) {
    container.innerHTML = `
      <div class="glass-panel text-center" style="padding: 3rem;">
        <h3 style="margin-bottom: 0.5rem; color: var(--warning);">No Active Coach Services Found</h3>
        <p style="color: var(--text-muted);">There are no scheduled trips matching your query for this date. Check another day or try again later.</p>
      </div>
    `;
    return;
  }

  const buses = db.get("buses");

  schedulesList.forEach(sched => {
    const bus = buses.find(b => b.id === sched.busId);
    if (!bus) return;

    const availableSeatsCount = bus.totalSeats - sched.bookedSeats.length;
    let statusClass = "available";
    let statusText = `${availableSeatsCount} seats left`;

    if (availableSeatsCount === 0) {
      statusClass = "full";
      statusText = "Fully Booked";
    } else if (availableSeatsCount < 8) {
      statusClass = "few-left";
      statusText = `Only ${availableSeatsCount} seats left!`;
    }

    const card = document.createElement("div");
    card.className = "glass-panel bus-result-card";
    card.innerHTML = `
      <div class="bus-info">
        <h3>${bus.name}</h3>
        <span class="bus-type-badge">${bus.type} • Capacity: ${bus.totalSeats}</span>
      </div>
      <div class="time-info">
        <h4>${sched.departure}</h4>
        <p>Departure</p>
      </div>
      <div class="duration-info">
        <span>${activeCheckout.route.duration}</span>
        <div class="duration-line"></div>
        <span>${activeCheckout.route.distance} km</span>
      </div>
      <div class="time-info">
        <h4>${sched.arrival}</h4>
        <p>Arrival</p>
      </div>
      <div class="price-box text-center">
        <h3>₹${bus.baseFare}</h3>
        <span class="seat-status-tag ${statusClass}">${statusText}</span>
        <button class="btn-primary w-full mt-1 select-bus-btn" style="padding: 0.4rem;" data-sched-id="${sched.id}" ${availableSeatsCount === 0 ? "disabled" : ""}>
          Select Seats
        </button>
      </div>
    `;
    container.appendChild(card);
  });

  // Select Seats button trigger
  document.querySelectorAll(".select-bus-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const schedId = btn.getAttribute("data-sched-id");
      openSeatSelection(schedId);
    });
  });
}

// Back buttons search controls
document.getElementById("back-to-search-btn").addEventListener("click", () => showView("home"));
document.getElementById("back-to-results-btn").addEventListener("click", () => showView("search-results"));


// ==================== 5. FILTER & SORT ADVANCED CONTROLS ====================

// Apply filters button trigger
document.getElementById("apply-filters-btn").addEventListener("click", () => {
  const acSelected = document.getElementById("filter-ac").checked;
  const nonAcSelected = document.getElementById("filter-non-ac").checked;
  const sleeperSelected = document.getElementById("filter-sleeper").checked;
  const seaterSelected = document.getElementById("filter-seater").checked;
  
  const timeMorning = document.getElementById("filter-time-morning").checked;
  const timeAfternoon = document.getElementById("filter-time-afternoon").checked;
  const timeEvening = document.getElementById("filter-time-evening").checked;

  const maxPrice = parseInt(document.getElementById("filter-price-slider").value);

  // Fetch complete schedules
  const allSchedules = db.get("schedules");
  const buses = db.get("buses");

  const filtered = allSchedules.filter(s => {
    // Basic route and date matching
    if (s.routeId !== activeCheckout.route.id || s.date !== activeCheckout.date) return false;

    const bus = buses.find(b => b.id === s.busId);
    if (!bus) return false;

    // Class filters
    const isAC = bus.type.includes("AC") && !bus.type.includes("Non-AC");
    const isNonAC = bus.type.includes("Non-AC");
    if (isAC && !acSelected) return false;
    if (isNonAC && !nonAcSelected) return false;

    // Layout filters
    const isSleeper = bus.type.includes("Sleeper");
    const isSeater = bus.type.includes("Seater");
    if (isSleeper && !sleeperSelected) return false;
    if (isSeater && !seaterSelected) return false;

    // Pricing filter
    if (bus.baseFare > maxPrice) return false;

    // Time filter
    const depHour = parseInt(s.departure.split(":")[0]);
    let matchTime = false;
    if (timeMorning && depHour >= 6 && depHour < 12) matchTime = true;
    if (timeAfternoon && depHour >= 12 && depHour < 18) matchTime = true;
    if (timeEvening && (depHour >= 18 || depHour < 6)) matchTime = true;
    if (!matchTime) return false;

    return true;
  });

  renderBusResults(filtered);
});

// Dynamic price filter label update
document.getElementById("filter-price-slider").addEventListener("input", (e) => {
  document.getElementById("price-slider-val").textContent = `₹${e.target.value}`;
});

// Sorting Tab Handlers
document.getElementById("sort-price-btn").addEventListener("click", (e) => {
  document.getElementById("sort-price-btn").classList.add("active");
  document.getElementById("sort-time-btn").classList.remove("active");
  sortResults("price");
});

document.getElementById("sort-time-btn").addEventListener("click", (e) => {
  document.getElementById("sort-time-btn").classList.add("active");
  document.getElementById("sort-price-btn").classList.remove("active");
  sortResults("time");
});

function sortResults(type) {
  const container = document.getElementById("bus-results-list");
  const cards = Array.from(container.children);
  if (cards.length <= 1) return;

  const buses = db.get("buses");
  const schedules = db.get("schedules");

  cards.sort((a, b) => {
    const btnA = a.querySelector(".select-bus-btn");
    const btnB = b.querySelector(".select-bus-btn");
    if (!btnA || !btnB) return 0;
    
    const sIdA = btnA.getAttribute("data-sched-id");
    const sIdB = btnB.getAttribute("data-sched-id");

    const schedA = schedules.find(s => s.id === sIdA);
    const schedB = schedules.find(s => s.id === sIdB);
    const busA = buses.find(b => b.id === schedA.busId);
    const busB = buses.find(b => b.id === schedB.busId);

    if (type === "price") {
      return busA.baseFare - busB.baseFare;
    } else {
      const timeA = schedA.departure.replace(":", "");
      const timeB = schedB.departure.replace(":", "");
      return parseInt(timeA) - parseInt(timeB);
    }
  });

  container.innerHTML = "";
  cards.forEach(card => container.appendChild(card));
}


// ==================== 6. INTERACTIVE SEAT SELECTION & CHECKOUT ====================

function openSeatSelection(schedId) {
  const schedules = db.get("schedules");
  const sched = schedules.find(s => s.id === schedId);
  const buses = db.get("buses");
  const bus = buses.find(b => b.id === sched.busId);

  // Update checkout context details
  activeCheckout.schedule = sched;
  activeCheckout.bus = bus;
  activeCheckout.selectedSeats = [];
  activeCheckout.discountAmount = 0;
  activeCheckout.promoCode = null;

  // Header display details
  document.getElementById("wizard-bus-name").textContent = bus.name;
  document.getElementById("wizard-route-info").textContent = `${activeCheckout.route.from} ↔ ${activeCheckout.route.to} | Coach Class: ${bus.type}`;
  
  // Checkout panel default fields
  document.getElementById("summary-date").textContent = sched.date;
  document.getElementById("summary-time").textContent = sched.departure;
  document.getElementById("summary-selected-seats").textContent = "None";
  document.getElementById("summary-base-fare").textContent = `₹${bus.baseFare}`;
  document.getElementById("summary-subtotal").textContent = `₹0.00`;
  document.getElementById("summary-total-fare").textContent = `₹0.00`;
  document.getElementById("promo-input").value = "";
  document.getElementById("promo-status-msg").style.display = "none";
  document.getElementById("proceed-to-passenger-btn").disabled = true;

  renderSeatMap(bus, sched);
  showView("booking-wizard");
}

function renderSeatMap(bus, sched) {
  const deckWrapper = document.getElementById("deck-wrapper");
  deckWrapper.innerHTML = "";

  const isSleeper = bus.type.includes("Sleeper");

  if (isSleeper) {
    // 30 Sleeper configuration: 15 Lower, 15 Upper (3 seats per row: L / Aisle / R1 R2)
    // Decks Lower
    createSleeperDeck(deckWrapper, "Lower Deck", "L", sched.bookedSeats);
    createSleeperDeck(deckWrapper, "Upper Deck", "U", sched.bookedSeats);
  } else {
    // Seater configuration: 40 seats (4 seats per row: A B / Aisle / C D)
    const deck = document.createElement("div");
    deck.className = "deck-section";
    deck.innerHTML = `<h4 class="deck-title">Passenger Compartment</h4>`;
    
    const grid = document.createElement("div");
    grid.className = "seat-map-grid";
    
    for (let row = 1; row <= 10; row++) {
      ["A", "B", "aisle", "C", "D"].forEach(col => {
        if (col === "aisle") {
          const gap = document.createElement("div");
          gap.className = "seat aisle";
          grid.appendChild(gap);
        } else {
          const seatNo = `S${row.toString().padStart(2, '0')}${col}`;
          createSeatElement(grid, seatNo, sched.bookedSeats);
        }
      });
    }
    deck.appendChild(grid);
    deckWrapper.appendChild(deck);
  }
}

function createSleeperDeck(parent, title, prefix, bookedSeats) {
  const deck = document.createElement("div");
  deck.className = "deck-section";
  deck.innerHTML = `<h4 class="deck-title">${title}</h4>`;

  const grid = document.createElement("div");
  grid.className = "seat-map-grid sleeper";

  // 15 seats per deck: 5 rows (Col1 / Aisle / Col2 Col3)
  for (let row = 1; row <= 5; row++) {
    ["A", "aisle", "B", "C"].forEach(col => {
      if (col === "aisle") {
        const gap = document.createElement("div");
        gap.className = "seat aisle";
        grid.appendChild(gap);
      } else {
        const seatNo = `${prefix}${((row - 1) * 3) + (col === "A" ? 1 : col === "B" ? 2 : 3)}`;
        createSeatElement(grid, seatNo, bookedSeats, true);
      }
    });
  }

  deck.appendChild(grid);
  parent.appendChild(deck);
}

function createSeatElement(parent, seatNo, bookedSeats, isSleeper = false) {
  const seat = document.createElement("div");
  seat.className = `seat ${isSleeper ? "sleeper-seat" : ""}`;
  seat.textContent = seatNo;

  // Render mock Female Booked seats dynamically for aesthetic realism
  const isFemaleReserved = seatNo.endsWith("2") || seatNo.endsWith("B");

  if (bookedSeats.includes(seatNo)) {
    if (isFemaleReserved) {
      seat.classList.add("booked-female");
      seat.title = "Reserved for Female Passengers";
    } else {
      seat.classList.add("booked");
      seat.title = "Already Booked";
    }
  } else {
    seat.addEventListener("click", () => toggleSeatSelection(seat, seatNo));
  }

  parent.appendChild(seat);
}

function toggleSeatSelection(seatEl, seatNo) {
  const index = activeCheckout.selectedSeats.indexOf(seatNo);

  if (index > -1) {
    activeCheckout.selectedSeats.splice(index, 1);
    seatEl.classList.remove("selected");
  } else {
    if (activeCheckout.selectedSeats.length >= activeCheckout.passengerCount) {
      alert(`You can reserve a maximum of ${activeCheckout.passengerCount} seats for this search inquiry.`);
      return;
    }
    activeCheckout.selectedSeats.push(seatNo);
    seatEl.classList.add("selected");
  }

  updateCheckoutSummary();
}

function updateCheckoutSummary() {
  const count = activeCheckout.selectedSeats.length;
  const subtotal = count * activeCheckout.bus.baseFare;

  document.getElementById("summary-selected-seats").textContent = count > 0 ? activeCheckout.selectedSeats.join(", ") : "None";
  document.getElementById("summary-subtotal").textContent = `₹${subtotal.toFixed(2)}`;

  // Process promo recalculation if active
  calculatePromoDiscount();

  const total = subtotal - activeCheckout.discountAmount;
  document.getElementById("summary-total-fare").textContent = `₹${Math.max(0, total).toFixed(2)}`;

  // Enable/Disable proceed trigger
  document.getElementById("proceed-to-passenger-btn").disabled = count !== activeCheckout.passengerCount;
}

// Promo Code actions
document.getElementById("apply-promo-btn").addEventListener("click", () => {
  const code = document.getElementById("promo-input").value.trim().toUpperCase();
  const statusMsg = document.getElementById("promo-status-msg");

  if (!code) {
    statusMsg.style.display = "block";
    statusMsg.style.color = "var(--error)";
    statusMsg.textContent = "Please enter a promo code.";
    return;
  }

  const validCodes = ["EASY15", "FIRSTFREE", "MIDNIGHT20"];
  if (!validCodes.includes(code)) {
    statusMsg.style.display = "block";
    statusMsg.style.color = "var(--error)";
    statusMsg.textContent = "Invalid code. Try EASY15.";
    return;
  }

  activeCheckout.promoCode = code;
  statusMsg.style.display = "block";
  statusMsg.style.color = "var(--success)";
  statusMsg.textContent = `Promo code "${code}" active!`;
  
  updateCheckoutSummary();
});

function calculatePromoDiscount() {
  if (!activeCheckout.promoCode) {
    activeCheckout.discountAmount = 0;
    return;
  }

  const subtotal = activeCheckout.selectedSeats.length * activeCheckout.bus.baseFare;

  if (activeCheckout.promoCode === "EASY15") {
    activeCheckout.discountAmount = subtotal * 0.15;
  } else if (activeCheckout.promoCode === "FIRSTFREE") {
    activeCheckout.discountAmount = Math.min(subtotal, 10);
  } else if (activeCheckout.promoCode === "MIDNIGHT20") {
    const depHour = parseInt(activeCheckout.schedule.departure.split(":")[0]);
    if (depHour >= 22 || depHour < 4) {
      activeCheckout.discountAmount = subtotal * 0.20;
    } else {
      activeCheckout.discountAmount = 0;
      const statusMsg = document.getElementById("promo-status-msg");
      statusMsg.style.color = "var(--warning)";
      statusMsg.textContent = "MIDNIGHT20 only applicable for trips departing post 10:00 PM.";
    }
  }
}


// ==================== 7. PASSENGER DETAILS DECLARATION ====================

document.getElementById("proceed-to-passenger-btn").addEventListener("click", () => {
  generatePassengerForms();
  showView("passenger-details");
});

function generatePassengerForms() {
  const container = document.getElementById("passenger-forms-container");
  container.innerHTML = "";

  activeCheckout.selectedSeats.forEach((seat, idx) => {
    const formSection = document.createElement("div");
    formSection.className = "passenger-card-form";
    formSection.style.marginBottom = idx === activeCheckout.selectedSeats.length - 1 ? "0" : "1.8rem";
    
    // Header
    formSection.innerHTML = `
      <h4 style="margin-bottom: 1rem; color: var(--secondary); border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.3rem;">
        Passenger #${idx + 1} &mdash; Seat ${seat}
      </h4>
      
      <!-- Pre-fill selection dropdown -->
      ${currentUser && currentUser.savedPassengers && currentUser.savedPassengers.length > 0 ? `
        <div class="form-group" style="margin-bottom: 1rem; flex-direction: row; align-items: center; gap: 1rem;">
          <label style="margin-bottom: 0; min-width: 150px; font-size: 0.8rem;">Auto-fill Saved Passenger:</label>
          <select class="input-style prefill-dropdown" style="padding: 0.3rem; font-size: 0.85rem;" data-idx="${idx}">
            <option value="">-- Choose Profile --</option>
            ${currentUser.savedPassengers.map((p, pIdx) => `<option value="${pIdx}">${p.name} (Age: ${p.age})</option>`).join("")}
          </select>
        </div>
      ` : ""}

      <div style="display: flex; flex-direction: column; gap: 1rem;">
        <div class="form-group">
          <label>Legal Full Name</label>
          <input type="text" class="input-style p-input-name" placeholder="Full Name" required>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label>Age</label>
            <input type="number" class="input-style p-input-age" min="1" max="110" placeholder="Years" required>
          </div>
          <div class="form-group">
            <label>Gender</label>
            <select class="input-style p-input-gender">
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      </div>
    `;

    container.appendChild(formSection);
  });

  // Bind Pre-fill autocomplete events
  document.querySelectorAll(".prefill-dropdown").forEach(dropdown => {
    dropdown.addEventListener("change", (e) => {
      const idx = parseInt(dropdown.getAttribute("data-idx"));
      const pIdx = dropdown.value;
      const formCard = container.children[idx];

      if (pIdx === "") {
        formCard.querySelector(".p-input-name").value = "";
        formCard.querySelector(".p-input-age").value = "";
        formCard.querySelector(".p-input-gender").value = "Male";
      } else {
        const profile = currentUser.savedPassengers[parseInt(pIdx)];
        formCard.querySelector(".p-input-name").value = profile.name;
        formCard.querySelector(".p-input-age").value = profile.age;
        formCard.querySelector(".p-input-gender").value = profile.gender;
      }
    });
  });
}

document.getElementById("back-to-seats-btn").addEventListener("click", () => showView("booking-wizard"));

// Process passenger submission
document.getElementById("passenger-submit-btn").addEventListener("click", (e) => {
  e.preventDefault();

  // Validate passenger inputs
  const names = document.querySelectorAll(".p-input-name");
  const ages = document.querySelectorAll(".p-input-age");
  const genders = document.querySelectorAll(".p-input-gender");
  
  const passengers = [];
  let valid = true;

  names.forEach((nameInput, idx) => {
    const name = nameInput.value.trim();
    const ageVal = ages[idx].value;
    const gender = genders[idx].value;

    if (!name || !ageVal) {
      valid = false;
      return;
    }

    passengers.push({
      name: name,
      age: parseInt(ageVal),
      gender: gender
    });
  });

  if (!valid) {
    alert("Please complete Full Name and Age specifications for all traveling passengers.");
    return;
  }

  // Set passengers list context
  activeCheckout.passengers = passengers;

  // Open secure payment view
  openPaymentGateway();
});


// ==================== 8. SECURE PAYMENT SIMULATION ====================

function openPaymentGateway() {
  const subtotal = activeCheckout.selectedSeats.length * activeCheckout.bus.baseFare;
  const convenienceFee = 50.00;
  const grandTotal = subtotal + convenienceFee - activeCheckout.discountAmount;

  activeCheckout.grandTotal = grandTotal;

  // Set layout variables
  document.getElementById("pay-bus-name").textContent = activeCheckout.bus.name;
  document.getElementById("pay-seat-count").textContent = `${activeCheckout.selectedSeats.length} Seat(s)`;
  document.getElementById("pay-discount").textContent = `-₹${activeCheckout.discountAmount.toFixed(2)}`;
  document.getElementById("pay-grand-total").textContent = `₹${grandTotal.toFixed(2)}`;

  // Payment Panel Defaults reset
  showView("payment");
}

// Payment method tab switching
document.querySelectorAll(".payment-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".payment-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".payment-panel").forEach(p => p.classList.remove("active"));

    tab.classList.add("active");
    const method = tab.getAttribute("data-method");
    document.getElementById(`pay-panel-${method}`).classList.add("active");

    if (method === "upi") {
      startUPICountdown();
    } else {
      clearInterval(upiCountdownInterval);
    }
  });
});

// Flip card animations
document.getElementById("pay-card-cvv").addEventListener("focus", () => {
  document.getElementById("card-flipper").classList.add("flipped");
});
document.getElementById("pay-card-cvv").addEventListener("blur", () => {
  document.getElementById("card-flipper").classList.remove("flipped");
});

// Card inputs real-time keypress syncs
document.getElementById("pay-card-number").addEventListener("input", (e) => {
  // Format visual spaced number
  let val = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  let formatted = "";
  for (let i = 0; i < val.length; i++) {
    if (i > 0 && i % 4 === 0) formatted += " ";
    formatted += val[i];
  }
  e.target.value = formatted;
  document.getElementById("card-vis-number").textContent = formatted || "•••• •••• •••• ••••";
});

document.getElementById("pay-card-name").addEventListener("input", (e) => {
  document.getElementById("card-vis-name").textContent = e.target.value.toUpperCase() || "PASSENGER NAME";
});

document.getElementById("pay-card-expiry").addEventListener("input", (e) => {
  let val = e.target.value.replace(/[^0-9]/gi, '');
  if (val.length > 2) {
    val = val.slice(0,2) + "/" + val.slice(2,4);
  }
  e.target.value = val;
  document.getElementById("card-vis-expiry").textContent = val || "MM/YY";
});

document.getElementById("pay-card-cvv").addEventListener("input", (e) => {
  document.getElementById("card-vis-cvv").textContent = e.target.value || "•••";
});

// UPI Countdown timer
function startUPICountdown() {
  clearInterval(upiCountdownInterval);
  let totalSecs = 600; // 10 minutes

  function tick() {
    let min = Math.floor(totalSecs / 60);
    let sec = totalSecs % 60;
    document.getElementById("upi-timer").textContent = `Expires in: ${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    
    if (totalSecs <= 0) {
      clearInterval(upiCountdownInterval);
      alert("UPI scanning transaction session has expired. Please re-initiate payment.");
      showView("booking-wizard");
    }
    totalSecs--;
  }

  tick();
  upiCountdownInterval = setInterval(tick, 1000);
}

// Complete checkout payment button trigger
document.getElementById("complete-payment-btn").addEventListener("click", () => {
  // Check authorization constraints: passenger must be signed in to save booking
  if (!currentUser) {
    alert("Authentication required. Please Sign In/Sign Up to complete this transaction.");
    modalTriggers["login"]();
    return;
  }

  // Visual authorization loader
  const payBtn = document.getElementById("complete-payment-btn");
  payBtn.disabled = true;
  payBtn.textContent = "Authorizing Funds & Sealing Seats...";

  setTimeout(() => {
    finalizeReservation();
  }, 1800);
});

function finalizeReservation() {
  clearInterval(upiCountdownInterval);

  const bookings = db.get("bookings");
  const schedules = db.get("schedules");

  // Generate mock PNR and Ticket details
  const pnr = "BUSE" + Math.floor(100000 + Math.random() * 900000).toString();

  // Create booking object
  const newBooking = {
    pnr: pnr,
    userId: currentUser.email,
    scheduleId: activeCheckout.schedule.id,
    seats: activeCheckout.selectedSeats,
    paidAmount: activeCheckout.grandTotal,
    status: "Active",
    date: new Date().toISOString().split("T")[0],
    passengers: activeCheckout.passengers
  };

  // Push booking
  bookings.push(newBooking);
  db.set("bookings", bookings);

  // Update schedule bookedSeats mask
  const targetSched = schedules.find(s => s.id === activeCheckout.schedule.id);
  targetSched.bookedSeats.push(...activeCheckout.selectedSeats);
  db.set("schedules", schedules);

  // Load Confirmation view
  document.getElementById("receipt-pnr").textContent = pnr;
  document.getElementById("receipt-bus-name").textContent = activeCheckout.bus.name;
  document.getElementById("receipt-route").textContent = `${activeCheckout.route.from} ↔ ${activeCheckout.route.to}`;
  document.getElementById("receipt-date").textContent = activeCheckout.schedule.date;
  document.getElementById("receipt-time").textContent = activeCheckout.schedule.departure;
  document.getElementById("receipt-seats").textContent = activeCheckout.selectedSeats.join(", ");
  document.getElementById("receipt-passenger-names").textContent = activeCheckout.passengers.map(p => p.name).join(", ");
  
  // Re-enable payment button
  const payBtn = document.getElementById("complete-payment-btn");
  payBtn.disabled = false;
  payBtn.textContent = "Authorize & Pay";

  showView("ticket-confirmation");
}


// ==================== 9. TICKET DOWNLOADS & PRINTER ====================

document.getElementById("download-ticket-pdf").addEventListener("click", () => {
  window.print();
});

document.getElementById("go-to-dashboard-btn").addEventListener("click", () => {
  showView("user-dashboard");
});


// ==================== 10. USER DASHBOARD & ACCOUNT MANAGEMENT ====================

// Dashboard sidebar switching
document.querySelectorAll("[data-db-tab]").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("[data-db-tab]").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".db-view").forEach(v => v.classList.remove("active"));

    tab.classList.add("active");
    const target = tab.getAttribute("data-db-tab");
    document.getElementById(`db-view-${target}`).classList.add("active");
  });
});

function loadUserDashboard() {
  if (!currentUser) return;

  // Tab 1: Bookings List
  const bookingsList = document.getElementById("db-bookings-list");
  bookingsList.innerHTML = "";

  const bookings = db.get("bookings").filter(b => b.userId === currentUser.email);
  const schedules = db.get("schedules");
  const routes = db.get("routes");
  const buses = db.get("buses");

  if (bookings.length === 0) {
    bookingsList.innerHTML = `
      <div class="text-center" style="padding: 2rem; color: var(--text-muted);">
        No tickets linked to your profile yet. Start traveling today!
      </div>
    `;
  } else {
    // Sort: Active first, then completed, then cancelled
    bookings.sort((a,b) => {
      if (a.status === "Active" && b.status !== "Active") return -1;
      if (a.status !== "Active" && b.status === "Active") return 1;
      return 0;
    });

    bookings.forEach(b => {
      const sched = schedules.find(s => s.id === b.scheduleId);
      const route = routes.find(r => r.id === sched.routeId);
      const bus = buses.find(busEl => busEl.id === sched.busId);

      const ticketCard = document.createElement("div");
      ticketCard.className = "glass-card ticket-card";
      
      let cancelBtnHtml = "";
      if (b.status === "Active") {
        cancelBtnHtml = `<button class="btn-danger cancel-ticket-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" data-pnr="${b.pnr}">Cancel Ticket</button>`;
      } else if (b.status === "Completed") {
        // Check if already reviewed
        const feedbackList = db.get("feedback") || [];
        const alreadyReviewed = feedbackList.some(f => f.pnr === b.pnr);
        if (!alreadyReviewed) {
          cancelBtnHtml = `<button class="btn-success review-ticket-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" data-pnr="${b.pnr}">Submit Review</button>`;
        } else {
          cancelBtnHtml = `<span style="font-size: 0.8rem; color: var(--success); font-weight:600;">★ Reviewed</span>`;
        }
      }

      ticketCard.innerHTML = `
        <div class="flex-between" style="margin-bottom: 0.8rem;">
          <div>
            <span style="font-size: 0.75rem; color: var(--text-muted);">PNR:</span>
            <span style="font-family: var(--font-display); font-weight:700; color: var(--primary);">${b.pnr}</span>
          </div>
          <span class="badge-status ${b.status.toLowerCase()}">${b.status}</span>
        </div>
        <div class="grid-2" style="grid-template-columns: 1.5fr 1fr; gap: 1rem; margin-bottom: 0.8rem;">
          <div>
            <h4 style="font-size: 1rem;">${route.from} ↔ ${route.to}</h4>
            <p style="font-size: 0.8rem; color: var(--text-muted);">${bus.name}</p>
          </div>
          <div>
            <p style="font-size: 0.85rem; font-weight: 600;">Date: ${sched.date}</p>
            <p style="font-size: 0.8rem; color: var(--text-muted);">Departs: ${sched.departure}</p>
          </div>
        </div>
        <div class="flex-between" style="border-top: 1px solid rgba(255,255,255,0.05); padding-top: 0.6rem; font-size: 0.85rem;">
          <span>Seats: <strong style="color: var(--text-bright);">${b.seats.join(", ")}</strong></span>
          <div class="flex-gap-1">
            ${cancelBtnHtml}
            <button class="btn-outline print-ticket-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" data-pnr="${b.pnr}">Print Ticket</button>
          </div>
        </div>
      `;
      bookingsList.appendChild(ticketCard);
    });

    // Bind printable and cancel dashboard events
    document.querySelectorAll(".print-ticket-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const pnr = btn.getAttribute("data-pnr");
        triggerPrintReceipt(pnr);
      });
    });

    document.querySelectorAll(".cancel-ticket-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const pnr = btn.getAttribute("data-pnr");
        cancelTicketProcess(pnr);
      });
    });

    document.querySelectorAll(".review-ticket-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const pnr = btn.getAttribute("data-pnr");
        openFeedbackModal(pnr);
      });
    });
  }

  // Tab 3: Saved Passengers
  renderSavedPassengers();

  // Tab 4: Complaints Ticket list
  renderUserComplaints();
}

// Trigger past booking feedback
function openFeedbackModal(pnr) {
  document.getElementById("feedback-pnr-title").textContent = pnr;
  document.getElementById("feedback-pnr-val").value = pnr;
  document.getElementById("feedback-comments").value = "";
  
  // Reset rating stars to 5 default
  setStarRatingUI(5);
  modalTriggers["feedback"]();
}

document.querySelectorAll(".star-rating").forEach(star => {
  star.addEventListener("click", () => {
    const rating = parseInt(star.getAttribute("data-star"));
    setStarRatingUI(rating);
  });
});

function setStarRatingUI(rating) {
  document.getElementById("feedback-rating-val").value = rating;
  document.querySelectorAll(".star-rating").forEach(s => {
    const sVal = parseInt(s.getAttribute("data-star"));
    if (sVal <= rating) {
      s.style.color = "var(--warning)";
    } else {
      s.style.color = "var(--text-muted)";
    }
  });
}

document.getElementById("feedback-submit-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const pnr = document.getElementById("feedback-pnr-val").value;
  const rating = parseInt(document.getElementById("feedback-rating-val").value);
  const comments = document.getElementById("feedback-comments").value.trim();

  const feedbackList = db.get("feedback") || [];
  feedbackList.push({
    pnr: pnr,
    rating: rating,
    comments: comments
  });
  db.set("feedback", feedbackList);

  closeModal("feedback");
  alert("Thank you for your valuable feedback! Rating saved.");
  loadUserDashboard();
});

// Profile Editor submission
document.getElementById("db-profile-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("db-user-fullname").value.trim();
  const mobile = document.getElementById("db-user-mobile").value.trim();
  const newPass = document.getElementById("db-user-newpassword").value.trim();

  if (!name || !mobile) {
    alert("Fields Name and Mobile are mandatory.");
    return;
  }

  const users = db.get("users");
  const uIndex = users.findIndex(u => u.email === currentUser.email);
  
  users[uIndex].name = name;
  users[uIndex].mobile = mobile;
  if (newPass) {
    users[uIndex].password = newPass;
  }

  db.set("users", users);

  // Sync session
  currentUser = users[uIndex];
  sessionStorage.setItem("buseasy_current_user", JSON.stringify(currentUser));
  updateAuthUI();

  alert("Passenger profile changes saved successfully.");
});

// Saved passengers CRUD
function renderSavedPassengers() {
  const container = document.getElementById("saved-passengers-container");
  container.innerHTML = "";

  if (!currentUser.savedPassengers || currentUser.savedPassengers.length === 0) {
    container.innerHTML = `<span style="font-size:0.9rem; color:var(--text-muted);">No saved profiles. Click Add to create shortcuts.</span>`;
    return;
  }

  currentUser.savedPassengers.forEach((p, idx) => {
    const pill = document.createElement("div");
    pill.className = "saved-passenger-pill";
    pill.innerHTML = `
      <span>🧑‍✈️ <strong>${p.name}</strong> (${p.gender}, Age ${p.age})</span>
      <span style="cursor:pointer; color:var(--error); margin-left:0.5rem; font-weight:700;" class="delete-sp-pill" data-idx="${idx}">&times;</span>
    `;
    container.appendChild(pill);
  });

  document.querySelectorAll(".delete-sp-pill").forEach(del => {
    del.addEventListener("click", () => {
      const idx = parseInt(del.getAttribute("data-idx"));
      currentUser.savedPassengers.splice(idx, 1);
      
      // Update DB
      const users = db.get("users");
      const uIdx = users.findIndex(u => u.email === currentUser.email);
      users[uIdx].savedPassengers = currentUser.savedPassengers;
      db.set("users", users);

      sessionStorage.setItem("buseasy_current_user", JSON.stringify(currentUser));
      renderSavedPassengers();
    });
  });
}

document.getElementById("add-saved-passenger-btn").addEventListener("click", modalTriggers["saved-passenger"]);

document.getElementById("saved-passenger-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("sp-name").value.trim();
  const age = parseInt(document.getElementById("sp-age").value);
  const gender = document.getElementById("sp-gender").value;

  if (!currentUser.savedPassengers) currentUser.savedPassengers = [];
  currentUser.savedPassengers.push({ name: name, age: age, gender: gender });

  // Update db
  const users = db.get("users");
  const uIdx = users.findIndex(u => u.email === currentUser.email);
  users[uIdx].savedPassengers = currentUser.savedPassengers;
  db.set("users", users);

  sessionStorage.setItem("buseasy_current_user", JSON.stringify(currentUser));
  closeModal("saved-passenger");
  
  // Reset form
  document.getElementById("saved-passenger-form").reset();
  renderSavedPassengers();
});

// Complaints Center Passenger View
function renderUserComplaints() {
  const container = document.getElementById("user-complaints-list");
  container.innerHTML = "";

  const complaints = db.get("complaints").filter(c => c.userId === currentUser.email);
  if (complaints.length === 0) {
    container.innerHTML = `<span style="font-size:0.9rem; color:var(--text-muted);">No recorded support tickets.</span>`;
    return;
  }

  complaints.forEach(c => {
    const card = document.createElement("div");
    card.className = "glass-card";
    card.style.borderLeft = c.status === "Pending" ? "3px solid var(--warning)" : "3px solid var(--success)";
    card.innerHTML = `
      <div class="flex-between" style="font-size:0.8rem; margin-bottom: 0.5rem;">
        <strong>Ticket ID: ${c.id} (${c.category})</strong>
        <span class="badge-status ${c.status.toLowerCase()}">${c.status}</span>
      </div>
      <p style="font-size:0.9rem; color:var(--text-bright);">${c.description}</p>
      ${c.reply ? `
        <div style="background:rgba(255,255,255,0.03); padding:0.6rem; border-radius:6px; margin-top:0.6rem; font-size:0.85rem;">
          <strong style="color:var(--primary);">Resolution Reply:</strong> ${c.reply}
        </div>
      ` : `<p style="font-size:0.75rem; color:var(--text-muted); font-style:italic; margin-top:0.4rem;">Awaiting administrator review...</p>`}
    `;
    container.appendChild(card);
  });
}

// Print trigger utility
function triggerPrintReceipt(pnr) {
  const b = db.get("bookings").find(bk => bk.pnr === pnr);
  if (!b) return;

  const sched = db.get("schedules").find(s => s.id === b.scheduleId);
  const route = db.get("routes").find(r => r.id === sched.routeId);
  const bus = db.get("buses").find(busEl => busEl.id === sched.busId);

  document.getElementById("receipt-pnr").textContent = b.pnr;
  document.getElementById("receipt-bus-name").textContent = bus.name;
  document.getElementById("receipt-route").textContent = `${route.from} ↔ ${route.to}`;
  document.getElementById("receipt-date").textContent = sched.date;
  document.getElementById("receipt-time").textContent = sched.departure;
  document.getElementById("receipt-seats").textContent = b.seats.join(", ");
  document.getElementById("receipt-passenger-names").textContent = b.passengers.map(p => p.name).join(", ");
  
  showView("ticket-confirmation");
}

// Cancel Booking Engine
function cancelTicketProcess(pnr) {
  if (!confirm(`Are you sure you wish to cancel booking PNR: ${pnr}?`)) return;

  const bookings = db.get("bookings");
  const bIndex = bookings.findIndex(b => b.pnr === pnr);
  
  if (bIndex === -1) return;

  const b = bookings[bIndex];
  
  // Set cancel status
  bookings[bIndex].status = "Cancelled";
  db.set("bookings", bookings);

  // Release seats from Schedule
  const schedules = db.get("schedules");
  const sIndex = schedules.findIndex(s => s.id === b.scheduleId);
  if (sIndex > -1) {
    const booked = schedules[sIndex].bookedSeats;
    schedules[sIndex].bookedSeats = booked.filter(seat => !b.seats.includes(seat));
    db.set("schedules", schedules);
  }

  // Calculate mock refund (80%)
  const refund = b.paidAmount * 0.8;
  alert(`Ticket successfully cancelled! A refund of ₹${refund.toFixed(2)} (80% of paid fare) has been credited back to your original source of payment.`);
  
  loadUserDashboard();
}


// ==================== 11. ADMIN SIDE CONTROLS & KPI RENDER ====================

// Admin sub-navigation tabs
document.querySelectorAll("[data-admin-tab]").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("[data-admin-tab]").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".admin-db-view").forEach(v => v.classList.remove("active"));

    tab.classList.add("active");
    const target = tab.getAttribute("data-admin-tab");
    document.getElementById(`admin-view-${target}`).classList.add("active");
    
    // Load lists contextual
    if (target === "buses") renderAdminBuses();
    else if (target === "routes") renderAdminRoutes();
    else if (target === "schedules") renderAdminSchedules();
    else if (target === "bookings") renderAdminBookings();
    else if (target === "users") renderAdminUsers();
    else if (target === "complaints") renderAdminComplaints();
  });
});

function loadAdminDashboard() {
  // Update Analytics Counters
  const bookings = db.get("bookings") || [];
  const buses = db.get("buses") || [];
  const complaints = db.get("complaints") || [];

  // PNR booking count
  document.getElementById("kpi-bookings").textContent = bookings.length;
  
  // Active fleet count
  document.getElementById("kpi-fleet").textContent = `${buses.length} Buses`;

  // Calculated active revenue
  const totalRev = bookings
    .filter(b => b.status !== "Cancelled")
    .reduce((sum, b) => sum + parseFloat(b.paidAmount), 0);
  document.getElementById("kpi-revenue").textContent = `₹${totalRev.toLocaleString()}`;

  // Complaints pending count
  const pendingCount = complaints.filter(c => c.status === "Pending").length;
  document.getElementById("kpi-complaints").textContent = `${pendingCount} Pending`;

  // Dynamic Occupancy Chart calculations
  const schedules = db.get("schedules") || [];
  let totalCap = 0;
  let totalBooked = 0;

  schedules.forEach(s => {
    const bus = buses.find(b => b.id === s.busId);
    if (bus) {
      totalCap += bus.totalSeats;
      totalBooked += s.bookedSeats.length;
    }
  });

  const percent = totalCap > 0 ? Math.round((totalBooked / totalCap) * 100) : 0;
  document.getElementById("occupancy-percent").textContent = `${percent}%`;

  // Circular gauge offset (circumference = 339.29)
  const offset = 339.29 - (339.29 * percent / 100);
  document.getElementById("occupancy-fill").style.strokeDashoffset = offset;
}

// 1. Bus fleet CRUD
function renderAdminBuses() {
  const tbody = document.getElementById("admin-bus-table-body");
  tbody.innerHTML = "";
  const buses = db.get("buses");

  buses.forEach(b => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${b.id}</strong></td>
      <td>${b.name}</td>
      <td><span class="bus-type-badge">${b.type}</span></td>
      <td>${b.totalSeats}</td>
      <td>₹${b.baseFare}</td>
      <td>
        <button class="btn-outline admin-edit-bus" data-id="${b.id}" style="padding:0.2rem 0.5rem; font-size:0.75rem;">Edit</button>
        <button class="btn-danger admin-del-bus" data-id="${b.id}" style="padding:0.2rem 0.5rem; font-size:0.75rem; margin-left:0.3rem;">Delete</button>
      </td>
    `;
    tbody.appendChild(row);
  });

  // Bind CRUD buttons
  document.querySelectorAll(".admin-edit-bus").forEach(btn => {
    btn.addEventListener("click", () => {
      const bId = btn.getAttribute("data-id");
      openBusCrudModal(bId);
    });
  });

  document.querySelectorAll(".admin-del-bus").forEach(btn => {
    btn.addEventListener("click", () => {
      const bId = btn.getAttribute("data-id");
      deleteBusRecord(bId);
    });
  });
}

function openBusCrudModal(busId = null) {
  const modal = document.getElementById("modal-bus-crud");
  const form = document.getElementById("bus-crud-form");
  form.reset();

  if (busId) {
    document.getElementById("bus-modal-title").textContent = "Edit Bus Fleet";
    const b = db.get("buses").find(busEl => busEl.id === busId);
    document.getElementById("bus-crud-id").value = b.id;
    document.getElementById("bus-crud-name").value = b.name;
    document.getElementById("bus-crud-type").value = b.type;
    document.getElementById("bus-crud-seats").value = b.totalSeats;
    document.getElementById("bus-crud-fare").value = b.baseFare;
  } else {
    document.getElementById("bus-modal-title").textContent = "Add Bus Fleet";
    document.getElementById("bus-crud-id").value = "";
  }

  modalTriggers["bus-crud"]();
}

document.getElementById("admin-add-bus-btn").addEventListener("click", () => openBusCrudModal());

document.getElementById("bus-crud-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const idVal = document.getElementById("bus-crud-id").value;
  const name = document.getElementById("bus-crud-name").value.trim();
  const type = document.getElementById("bus-crud-type").value;
  const seats = parseInt(document.getElementById("bus-crud-seats").value);
  const fare = parseFloat(document.getElementById("bus-crud-fare").value);

  const buses = db.get("buses");

  if (idVal) {
    // Edit
    const idx = buses.findIndex(b => b.id === idVal);
    buses[idx] = { id: idVal, name: name, type: type, totalSeats: seats, baseFare: fare };
  } else {
    // Add new
    const nextId = "B" + (buses.length + 1);
    buses.push({ id: nextId, name: name, type: type, totalSeats: seats, baseFare: fare });
  }

  db.set("buses", buses);
  closeModal("bus-crud");
  renderAdminBuses();
  loadAdminDashboard();
});

function deleteBusRecord(busId) {
  if (!confirm(`Confirm deletion of fleet bus ${busId}? This may affect linked active schedules.`)) return;
  const buses = db.get("buses").filter(b => b.id !== busId);
  db.set("buses", buses);
  renderAdminBuses();
  loadAdminDashboard();
}

// 2. Route CRUD
function renderAdminRoutes() {
  const tbody = document.getElementById("admin-route-table-body");
  tbody.innerHTML = "";
  const routes = db.get("routes");

  routes.forEach(r => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${r.id}</strong></td>
      <td>${r.from}</td>
      <td>${r.to}</td>
      <td>${r.distance} km</td>
      <td>${r.duration}</td>
      <td>
        <button class="btn-outline admin-edit-route" data-id="${r.id}" style="padding:0.2rem 0.5rem; font-size:0.75rem;">Edit</button>
        <button class="btn-danger admin-del-route" data-id="${r.id}" style="padding:0.2rem 0.5rem; font-size:0.75rem; margin-left:0.3rem;">Delete</button>
      </td>
    `;
    tbody.appendChild(row);
  });

  document.querySelectorAll(".admin-edit-route").forEach(btn => {
    btn.addEventListener("click", () => {
      openRouteCrudModal(btn.getAttribute("data-id"));
    });
  });

  document.querySelectorAll(".admin-del-route").forEach(btn => {
    btn.addEventListener("click", () => {
      deleteRouteRecord(btn.getAttribute("data-id"));
    });
  });
}

function openRouteCrudModal(routeId = null) {
  document.getElementById("route-crud-form").reset();
  if (routeId) {
    document.getElementById("route-modal-title").textContent = "Edit Route Path";
    const r = db.get("routes").find(routeEl => routeEl.id === routeId);
    document.getElementById("route-crud-id").value = r.id;
    document.getElementById("route-crud-from").value = r.from;
    document.getElementById("route-crud-to").value = r.to;
    document.getElementById("route-crud-distance").value = r.distance;
    document.getElementById("route-crud-duration").value = r.duration;
  } else {
    document.getElementById("route-modal-title").textContent = "Add Route Details";
    document.getElementById("route-crud-id").value = "";
  }
  modalTriggers["route-crud"]();
}

document.getElementById("admin-add-route-btn").addEventListener("click", () => openRouteCrudModal());

document.getElementById("route-crud-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const idVal = document.getElementById("route-crud-id").value;
  const from = document.getElementById("route-crud-from").value.trim();
  const to = document.getElementById("route-crud-to").value.trim();
  const dist = parseInt(document.getElementById("route-crud-distance").value);
  const dur = document.getElementById("route-crud-duration").value.trim();

  const routes = db.get("routes");

  if (idVal) {
    const idx = routes.findIndex(r => r.id === idVal);
    routes[idx] = { id: idVal, from: from, to: to, distance: dist, duration: dur };
  } else {
    const nextId = "R" + (routes.length + 1);
    routes.push({ id: nextId, from: from, to: to, distance: dist, duration: dur });
  }

  db.set("routes", routes);
  closeModal("route-crud");
  renderAdminRoutes();
});

function deleteRouteRecord(routeId) {
  if (!confirm(`Delete route ${routeId}? This can cause schedule mismatch warnings.`)) return;
  const routes = db.get("routes").filter(r => r.id !== routeId);
  db.set("routes", routes);
  renderAdminRoutes();
}

// 3. Schedule CRUD
function renderAdminSchedules() {
  const tbody = document.getElementById("admin-schedule-table-body");
  tbody.innerHTML = "";
  const schedules = db.get("schedules");
  const buses = db.get("buses");
  const routes = db.get("routes");

  schedules.forEach(s => {
    const bus = buses.find(b => b.id === s.busId);
    const route = routes.find(r => r.id === s.routeId);
    if (!bus || !route) return;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${s.id}</strong></td>
      <td>${bus.name}</td>
      <td>${route.from} ↔ ${route.to}</td>
      <td>${s.departure}</td>
      <td>${s.arrival}</td>
      <td>${s.date}</td>
      <td>
        <button class="btn-outline admin-edit-schedule" data-id="${s.id}" style="padding:0.2rem 0.5rem; font-size:0.75rem;">Edit</button>
        <button class="btn-danger admin-del-schedule" data-id="${s.id}" style="padding:0.2rem 0.5rem; font-size:0.75rem; margin-left:0.3rem;">Delete</button>
      </td>
    `;
    tbody.appendChild(row);
  });

  document.querySelectorAll(".admin-edit-schedule").forEach(btn => {
    btn.addEventListener("click", () => {
      openScheduleCrudModal(btn.getAttribute("data-id"));
    });
  });

  document.querySelectorAll(".admin-del-schedule").forEach(btn => {
    btn.addEventListener("click", () => {
      deleteScheduleRecord(btn.getAttribute("data-id"));
    });
  });
}

function openScheduleCrudModal(schedId = null) {
  const form = document.getElementById("schedule-crud-form");
  form.reset();

  // Populate selectors
  const busSelect = document.getElementById("schedule-crud-bus");
  busSelect.innerHTML = "";
  db.get("buses").forEach(b => {
    const opt = document.createElement("option");
    opt.value = b.id;
    opt.textContent = `${b.name} (${b.type})`;
    busSelect.appendChild(opt);
  });

  const routeSelect = document.getElementById("schedule-crud-route");
  routeSelect.innerHTML = "";
  db.get("routes").forEach(r => {
    const opt = document.createElement("option");
    opt.value = r.id;
    opt.textContent = `${r.from} ↔ ${r.to}`;
    routeSelect.appendChild(opt);
  });

  if (schedId) {
    document.getElementById("schedule-modal-title").textContent = "Edit Schedule Config";
    const s = db.get("schedules").find(sched => sched.id === schedId);
    document.getElementById("schedule-crud-id").value = s.id;
    document.getElementById("schedule-crud-bus").value = s.busId;
    document.getElementById("schedule-crud-route").value = s.routeId;
    document.getElementById("schedule-crud-date").value = s.date;
    document.getElementById("schedule-crud-departure").value = s.departure;
    document.getElementById("schedule-crud-arrival").value = s.arrival;
  } else {
    document.getElementById("schedule-modal-title").textContent = "Set New Schedule";
    document.getElementById("schedule-crud-id").value = "";
    document.getElementById("schedule-crud-date").value = new Date(Date.now() + 86400000).toISOString().split("T")[0];
  }

  modalTriggers["schedule-crud"]();
}

document.getElementById("admin-add-schedule-btn").addEventListener("click", () => openScheduleCrudModal());

document.getElementById("schedule-crud-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const idVal = document.getElementById("schedule-crud-id").value;
  const bus = document.getElementById("schedule-crud-bus").value;
  const route = document.getElementById("schedule-crud-route").value;
  const date = document.getElementById("schedule-crud-date").value;
  const dep = document.getElementById("schedule-crud-departure").value;
  const arr = document.getElementById("schedule-crud-arrival").value;

  const schedules = db.get("schedules");

  if (idVal) {
    const idx = schedules.findIndex(s => s.id === idVal);
    schedules[idx].busId = bus;
    schedules[idx].routeId = route;
    schedules[idx].date = date;
    schedules[idx].departure = dep;
    schedules[idx].arrival = arr;
  } else {
    const nextId = "S" + (schedules.length + 1);
    schedules.push({ id: nextId, busId: bus, routeId: route, departure: dep, arrival: arr, date: date, bookedSeats: [] });
  }

  db.set("schedules", schedules);
  closeModal("schedule-crud");
  renderAdminSchedules();
  loadAdminDashboard();
});

function deleteScheduleRecord(schedId) {
  if (!confirm(`Cancel and delete schedule ${schedId}?`)) return;
  const schedules = db.get("schedules").filter(s => s.id !== schedId);
  db.set("schedules", schedules);
  renderAdminSchedules();
  loadAdminDashboard();
}

// 4. Bookings Manifest table
function renderAdminBookings() {
  const tbody = document.getElementById("admin-booking-table-body");
  tbody.innerHTML = "";
  const bookings = db.get("bookings");

  bookings.forEach(b => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${b.pnr}</strong></td>
      <td>${b.userId}</td>
      <td>${b.scheduleId}</td>
      <td>${b.seats.join(", ")}</td>
      <td>₹${b.paidAmount}</td>
      <td><span class="badge-status ${b.status.toLowerCase()}">${b.status}</span></td>
      <td>
        ${b.status === "Active" ? `<button class="btn-danger admin-cancel-booking" data-pnr="${b.pnr}" style="padding:0.2rem 0.5rem; font-size:0.75rem;">Cancel & Refund</button>` : `<span style="font-size:0.8rem; color:var(--text-muted);">Locked</span>`}
      </td>
    `;
    tbody.appendChild(row);
  });

  document.querySelectorAll(".admin-cancel-booking").forEach(btn => {
    btn.addEventListener("click", () => {
      const pnr = btn.getAttribute("data-pnr");
      if (confirm(`Authorize admin cancellation for booking PNR: ${pnr}?`)) {
        cancelTicketProcess(pnr);
        renderAdminBookings();
      }
    });
  });
}

// 5. User accounts ledger list
function renderAdminUsers() {
  const tbody = document.getElementById("admin-users-table-body");
  tbody.innerHTML = "";
  const users = db.get("users");

  users.forEach(u => {
    const statusText = u.status || "Active";
    const statusClass = statusText === "Active" ? "active" : "cancelled";

    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${u.email}</strong></td>
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td>${u.mobile}</td>
      <td><span class="badge-status ${statusClass}">${statusText}</span></td>
      <td>
        <button class="btn-outline admin-toggle-user" data-email="${u.email}" style="padding:0.2rem 0.5rem; font-size:0.75rem;">
          ${statusText === "Active" ? "Block Access" : "Unblock"}
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });

  document.querySelectorAll(".admin-toggle-user").forEach(btn => {
    btn.addEventListener("click", () => {
      const email = btn.getAttribute("data-email");
      toggleUserAccess(email);
    });
  });
}

function toggleUserAccess(email) {
  const users = db.get("users");
  const idx = users.findIndex(u => u.email === email);
  if (idx === -1) return;

  const currentStatus = users[idx].status || "Active";
  users[idx].status = currentStatus === "Active" ? "Blocked" : "Active";
  db.set("users", users);

  // If currently blocked user is currentUser, force logout
  if (currentUser && currentUser.email === email && users[idx].status === "Blocked") {
    alert("This profile security status has been blocked. Logging out...");
    handleLogout();
  }

  renderAdminUsers();
}

// 6. Complaint Resolution Desk
function renderAdminComplaints() {
  const tbody = document.getElementById("admin-complaints-table-body");
  tbody.innerHTML = "";
  const complaints = db.get("complaints");

  complaints.forEach(c => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${c.id}</strong></td>
      <td>${c.userId}</td>
      <td>${c.category}</td>
      <td><span style="font-size:0.8rem; display:block; max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${c.description}">${c.description}</span></td>
      <td><span class="badge-status ${c.status.toLowerCase()}">${c.status}</span></td>
      <td>
        ${c.status === "Pending" ? `<button class="btn-primary admin-resolve-complaint" data-id="${c.id}" style="padding:0.2rem 0.5rem; font-size:0.75rem;">Formulate Reply</button>` : `<span style="font-size:0.8rem; color:var(--success); font-weight:600;">Resolved</span>`}
      </td>
    `;
    tbody.appendChild(row);
  });

  document.querySelectorAll(".admin-resolve-complaint").forEach(btn => {
    btn.addEventListener("click", () => {
      const cId = btn.getAttribute("data-id");
      openComplaintReplyModal(cId);
    });
  });
}

function openComplaintReplyModal(ticketId) {
  const c = db.get("complaints").find(comp => comp.id === ticketId);
  document.getElementById("complaint-reply-id").value = c.id;
  document.getElementById("complaint-reply-description").innerHTML = `<strong>Description:</strong> ${c.description}`;
  document.getElementById("complaint-reply-msg").value = "";
  modalTriggers["feedback"](); // Reuse rating system close handler or custom
  document.getElementById("modal-admin-complaint-reply").classList.add("active");
}

document.getElementById("complaint-reply-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const cId = document.getElementById("complaint-reply-id").value;
  const replyMsg = document.getElementById("complaint-reply-msg").value.trim();

  const complaints = db.get("complaints");
  const idx = complaints.findIndex(c => c.id === cId);

  complaints[idx].status = "Resolved";
  complaints[idx].reply = replyMsg;

  db.set("complaints", complaints);
  document.getElementById("modal-admin-complaint-reply").classList.remove("active");
  renderAdminComplaints();
  loadAdminDashboard();
});

// Admin reports click mocks
document.getElementById("download-report-occupancy").addEventListener("click", () => {
  alert("System occupancy audit generated successfully! occupancy_manifest_2026.csv saved locally.");
});

document.getElementById("download-report-revenue").addEventListener("click", () => {
  alert("Complete revenue transactional log generated successfully! financial_ledger_2026.xlsx downloaded.");
});


// ==================== 12. LOGINS & ACCOUNT MANAGEMENT HANDLERS ====================

// Login modal handlers
document.getElementById("nav-login-btn").addEventListener("click", modalTriggers["login"]);
document.getElementById("trigger-register").addEventListener("click", () => {
  closeModal("login");
  modalTriggers["register"]();
});
document.getElementById("trigger-login").addEventListener("click", () => {
  closeModal("register");
  modalTriggers["login"]();
});
document.getElementById("trigger-forgot-password").addEventListener("click", () => {
  closeModal("login");
  
  // Show forgot step 1, hide step 2
  document.getElementById("forgot-stage-1").style.display = "flex";
  document.getElementById("forgot-stage-2").style.display = "none";
  document.getElementById("forgot-input").value = "";

  modalTriggers["forgot"]();
});

// Login Form Submit
document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const pass = document.getElementById("login-password").value.trim();

  const users = db.get("users");
  const user = users.find(u => u.email === email && u.password === pass);

  if (!user) {
    alert("Authorization failed. Invalid email address or secure password.");
    return;
  }
  if (user.status === "Blocked") {
    alert("Your account access has been locked by network administrators. Please contact customer relations.");
    return;
  }

  // Set session
  currentUser = user;
  sessionStorage.setItem("buseasy_current_user", JSON.stringify(currentUser));
  updateAuthUI();
  closeModal("login");

  // If currently in a checkout state, re-trigger updates
  if (activeCheckout && activeCheckout.selectedSeats && activeCheckout.selectedSeats.length > 0) {
    updateCheckoutSummary();
  }
});

// Registration Form Submit
document.getElementById("register-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const mobile = document.getElementById("reg-mobile").value.trim();
  const pass = document.getElementById("reg-password").value.trim();
  const confirmPass = document.getElementById("reg-confirm").value.trim();

  if (pass !== confirmPass) {
    alert("Passwords do not match.");
    return;
  }

  const users = db.get("users");
  const exists = users.some(u => u.email === email);
  if (exists) {
    alert("A profile registered under this email address already exists.");
    return;
  }

  const newUser = {
    name: name,
    email: email,
    mobile: mobile,
    password: pass,
    status: "Active",
    savedPassengers: []
  };

  users.push(newUser);
  db.set("users", users);

  // Set session
  currentUser = newUser;
  sessionStorage.setItem("buseasy_current_user", JSON.stringify(newUser));
  updateAuthUI();
  closeModal("register");

  alert("Welcome aboard! Passenger registration completed successfully.");
});

// Forgot Password stage 1 (Request OTP)
document.getElementById("forgot-stage-1").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("forgot-input").value.trim();
  const users = db.get("users");
  
  const user = users.find(u => u.email === input || u.mobile === input);
  if (!user) {
    alert("No registered profile matching that email or mobile number exists.");
    return;
  }

  // Display simulated OTP alert
  const fakeOTP = Math.floor(100000 + Math.random() * 900000).toString();
  sessionStorage.setItem("forgot_otp", fakeOTP);
  sessionStorage.setItem("forgot_email", user.email);

  alert(`🚨 Simulating Cellular Broadcast 🚨\n\nYour security OTP is: ${fakeOTP}`);

  // Transition to stage 2
  document.getElementById("forgot-stage-1").style.display = "none";
  document.getElementById("forgot-stage-2").style.display = "flex";
  document.getElementById("forgot-otp").value = "";
  document.getElementById("forgot-new-password").value = "";
});

// Forgot Password stage 2 (Verify OTP & Reset)
document.getElementById("forgot-stage-2").addEventListener("submit", (e) => {
  e.preventDefault();
  const otpVal = document.getElementById("forgot-otp").value.trim();
  const pass = document.getElementById("forgot-new-password").value.trim();

  const savedOTP = sessionStorage.getItem("forgot_otp");
  const email = sessionStorage.getItem("forgot_email");

  if (otpVal !== savedOTP) {
    alert("Verification failed. Incorrect OTP.");
    return;
  }

  // Update password in db
  const users = db.get("users");
  const uIdx = users.findIndex(u => u.email === email);
  users[uIdx].password = pass;
  db.set("users", users);

  sessionStorage.removeItem("forgot_otp");
  sessionStorage.removeItem("forgot_email");
  closeModal("forgot");

  alert("Credentials successfully updated! Please log in using your new password.");
  modalTriggers["login"]();
});

// Logout handler
function handleLogout() {
  currentUser = null;
  sessionStorage.removeItem("buseasy_current_user");
  updateAuthUI();
  showView("home");
}
document.getElementById("nav-logout-btn").addEventListener("click", handleLogout);

// General Support Contact Form submission
document.getElementById("contact-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("contact-name").value.trim();
  const email = document.getElementById("contact-email").value.trim();
  const category = document.getElementById("contact-subject").value;
  const desc = document.getElementById("contact-message").value.trim();

  const complaints = db.get("complaints") || [];
  const ticketId = "TICK-" + Math.floor(100 + Math.random() * 900).toString();

  complaints.push({
    id: ticketId,
    userId: currentUser ? currentUser.email : email,
    category: category,
    description: desc,
    status: "Pending",
    reply: "",
    date: new Date().toISOString().split("T")[0]
  });

  db.set("complaints", complaints);
  document.getElementById("contact-form").reset();

  alert(`Support Ticket ${ticketId} created successfully! Our staff will review and formulate a response.`);
  if (currentUser) {
    loadUserDashboard();
  }
});


// ==================== 13. ADMIN PORTAL TOGGLES ====================

document.getElementById("nav-admin-btn").addEventListener("click", () => {
  if (sessionStorage.getItem("admin_authenticated") === "true") {
    showView("admin-dashboard");
  } else {
    modalTriggers["admin-login"]();
  }
});

document.getElementById("footer-trigger-admin-portal").addEventListener("click", () => {
  document.getElementById("nav-admin-btn").click();
});

document.getElementById("admin-login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const idVal = document.getElementById("admin-email").value.trim();
  const pass = document.getElementById("admin-password").value.trim();

  const admins = db.get("admins");
  const authed = admins.some(a => a.email === idVal && a.password === pass);

  if (!authed) {
    alert("Crypotgraphic Handshake failed. Invalid Admin ID or secure credential.");
    return;
  }

  sessionStorage.setItem("admin_authenticated", "true");
  closeModal("admin-login");
  
  // If passenger is logged in, log them out to prevent session clash
  if (currentUser) {
    currentUser = null;
    sessionStorage.removeItem("buseasy_current_user");
    updateAuthUI();
  }

  showView("admin-dashboard");
});

document.getElementById("admin-exit-btn").addEventListener("click", () => {
  sessionStorage.removeItem("admin_authenticated");
  showView("home");
});


// ==================== 14. ROUTING TRIGGERS & NAV EVENT LISTENERS ====================

// Top level header link events
document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    const view = link.getAttribute("data-view");
    showView(view);
  });
});

document.getElementById("nav-logo").addEventListener("click", () => {
  showView("home");
});

// Sync default view on first load
const initialView = "home";
showView(initialView);
