// app.js

let allTickets = [];

async function loadTickets() {
  const response = await fetch('customer_support_tickets.csv');
  const csvText = await response.text();
  return parseCSV(csvText);
}

function parseCSV(csvText) {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  return lines.slice(1).map(line => {
    const values = line.split(',');
    const ticket = {};
    headers.forEach((h, i) => ticket[h] = values[i]?.trim());
    return ticket;
  });
}

const priorityOrder = { 'Critical': 0, 'High': 1, 'Medium': 2, 'Low': 3 };

function sortByPriority(tickets) {
  return [...tickets].sort((a, b) =>
    (priorityOrder[a['Ticket Priority']] ?? 4) - (priorityOrder[b['Ticket Priority']] ?? 4)
  );
}

function renderTickets(statusFilter = 'Open') {
  const filtered = allTickets.filter(t =>
    statusFilter === 'All' ? true : t['Ticket Status'] === statusFilter
  );
  const sorted = sortByPriority(filtered);

  const departments = {};
  sorted.forEach(t => {
    const dept = t['Ticket Type'] || 'General';
    if (!departments[dept]) departments[dept] = [];
    departments[dept].push(t);
  });

  const container = document.getElementById('departmentQueues');
  const navContainer = document.getElementById('departmentNav');
  container.innerHTML = '';
  navContainer.innerHTML = '';

  Object.entries(departments).forEach(([dept, deptTickets]) => {
    navContainer.innerHTML += `<a class="nav-link" href="#${dept}">${dept} <b>${deptTickets.length}</b></a>`;
    const section = document.createElement('div');
    section.innerHTML = `<h3>${dept}</h3>`;
    deptTickets.forEach(t => {
      const clone = document.getElementById('ticketTemplate').content.cloneNode(true);
      clone.querySelector('.priority').textContent = t['Ticket Priority'] || '';
      clone.querySelector('h3').textContent = t['Ticket Subject'] || '';
      clone.querySelector('time').textContent = t['Date of Purchase'] || '';
      clone.querySelector('p').textContent = t['Ticket Description'] || '';
      clone.querySelector('.requester').textContent = t['Customer Name'] || '';
      clone.querySelector('.ticket-id').textContent = t['Ticket ID'] || '';
      section.appendChild(clone);
    });
    container.appendChild(section);
  });

  document.getElementById('urgentCount').textContent =
    filtered.filter(t => t['Ticket Priority'] === 'Critical').length;
}

// Tab switching
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const status = link.textContent.includes('Resolved') ? 'Closed' : 'Open';
    renderTickets(status);
  });
});

loadTickets().then(tickets => {
  allTickets = tickets;
  renderTickets('Open');
});