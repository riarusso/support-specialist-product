let allTickets = [];

const state = {
  view: 'Open',
  priority: 'all',
  search: '',
  sort: 'priority',
  collapsedDepartments: new Set(),
};

const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
const departmentColors = ['#d86250', '#5a8cb5', '#eaaa42', '#2e716f', '#8a6bb8'];

async function loadTickets() {
  const response = await fetch('customer_support_tickets.csv');
  if (!response.ok) throw new Error(`Could not load tickets (${response.status})`);
  return parseCSV(await response.text());
}

// The data includes quoted commas and line breaks, so splitting on commas or newlines
// produces malformed tickets. This parser follows the CSV quoting rules we need here.
function parseCSV(csvText) {
  const rows = [];
  let row = [];
  let value = '';
  let inQuotes = false;

  for (let index = 0; index < csvText.length; index += 1) {
    const character = csvText[index];
    if (character === '"') {
      if (inQuotes && csvText[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (character === ',' && !inQuotes) {
      row.push(value);
      value = '';
    } else if ((character === '\n' || character === '\r') && !inQuotes) {
      if (character === '\r' && csvText[index + 1] === '\n') index += 1;
      row.push(value);
      if (row.some(cell => cell.length > 0)) rows.push(row);
      row = [];
      value = '';
    } else {
      value += character;
    }
  }
  row.push(value);
  if (row.some(cell => cell.length > 0)) rows.push(row);

  const [headers, ...data] = rows;
  return data.map(values => Object.fromEntries(headers.map((header, index) => [header.trim(), (values[index] || '').trim()])));
}

function visibleTickets() {
  return allTickets.filter(ticket => {
    const statusMatches = state.view === 'All' || ticket['Ticket Status'] === state.view;
    const priorityMatches = state.priority === 'all'
      || (state.priority === 'urgent' && ticket['Ticket Priority'] === 'Critical')
      || (state.priority === 'high' && ticket['Ticket Priority'] === 'High');
    const searchable = [ticket['Ticket Subject'], ticket['Ticket Description'], ticket['Customer Name'], ticket['Ticket ID']]
      .join(' ')
      .toLowerCase()
      .includes(state.search.toLowerCase());
    return statusMatches && priorityMatches && searchable;
  });
}

function sortTickets(tickets) {
  return [...tickets].sort((a, b) => {
    if (state.sort === 'priority') {
      return (priorityOrder[a['Ticket Priority']] ?? 4) - (priorityOrder[b['Ticket Priority']] ?? 4);
    }
    const aDate = new Date(a['Date of Purchase']).getTime() || 0;
    const bDate = new Date(b['Date of Purchase']).getTime() || 0;
    return state.sort === 'newest' ? bDate - aDate : aDate - bDate;
  });
}

function priorityClass(priority) {
  if (priority === 'Critical') return 'urgent';
  if (priority === 'High') return 'high';
  return 'normal';
}

function renderTickets() {
  const tickets = sortTickets(visibleTickets());
  const departments = new Map();
  tickets.forEach(ticket => {
    const department = ticket['Ticket Type'] || 'General';
    if (!departments.has(department)) departments.set(department, []);
    departments.get(department).push(ticket);
  });

  const container = document.getElementById('departmentQueues');
  const navContainer = document.getElementById('departmentNav');
  container.replaceChildren();
  navContainer.replaceChildren();

  [...departments.entries()].forEach(([department, departmentTickets], index) => {
    const groupId = `department-${index}`;
    const isClosed = state.collapsedDepartments.has(department);
    const navLink = document.createElement('a');
    navLink.className = 'department-link';
    navLink.href = `#${groupId}`;
    navLink.dataset.departmentTarget = groupId;
    navLink.innerHTML = `<i style="background:${departmentColors[index % departmentColors.length]}"></i><span></span><b>${departmentTickets.length}</b>`;
    navLink.querySelector('span').textContent = department;
    navContainer.appendChild(navLink);

    const group = document.createElement('section');
    group.className = `department-group${isClosed ? ' closed' : ''}`;
    group.id = groupId;
    group.dataset.department = department;
    const groupHead = document.createElement('button');
    groupHead.className = 'group-head';
    groupHead.type = 'button';
    groupHead.setAttribute('aria-expanded', String(!isClosed));
    groupHead.innerHTML = `<span class="group-dot" style="background:${departmentColors[index % departmentColors.length]}"></span><h3></h3><p>${departmentTickets.length} ticket${departmentTickets.length === 1 ? '' : 's'}</p><span class="group-count">${departmentTickets.filter(t => t['Ticket Priority'] === 'Critical').length || ''}</span><span class="chevron">⌃</span>`;
    groupHead.querySelector('h3').textContent = department;
    group.appendChild(groupHead);

    const ticketList = document.createElement('div');
    ticketList.className = 'tickets';
    departmentTickets.forEach(ticket => ticketList.appendChild(createTicket(ticket)));
    group.appendChild(ticketList);
    container.appendChild(group);
  });

  if (!tickets.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No tickets match the current view.';
    container.appendChild(empty);
  }

  document.getElementById('urgentCount').textContent = visibleTickets().filter(ticket => ticket['Ticket Priority'] === 'Critical').length;
  document.getElementById('queueSubtitle').textContent = `${tickets.length} ticket${tickets.length === 1 ? '' : 's'} in this view`;
  document.getElementById('filterCount').textContent = state.priority === 'all' ? '' : '1';
  const allVisibleDepartmentsCollapsed = departments.size > 0 && [...departments.keys()].every(department => state.collapsedDepartments.has(department));
  document.getElementById('collapseAll').innerHTML = `${allVisibleDepartmentsCollapsed ? 'Expand all' : 'Collapse all'} <span>⌃</span>`;
}

function createTicket(ticket) {
  const fragment = document.getElementById('ticketTemplate').content.cloneNode(true);
  const article = fragment.querySelector('.ticket');
  article.dataset.ticketId = ticket['Ticket ID'];
  const isDone = ticket['Ticket Status'] === 'Closed';
  article.classList.toggle('done', isDone);
  article.querySelector('.check').setAttribute('aria-label', isDone ? 'Reopen ticket' : 'Mark ticket as complete');
  const priority = article.querySelector('.priority');
  priority.classList.add(priorityClass(ticket['Ticket Priority']));
  priority.textContent = ticket['Ticket Priority'] || '';
  article.querySelector('h3').textContent = ticket['Ticket Subject'] || 'Untitled ticket';
  article.querySelector('time').textContent = ticket['Date of Purchase'] || '';
  article.querySelector('p').textContent = ticket['Ticket Description'] || '';
  article.querySelector('.requester').textContent = ticket['Customer Name'] || 'Unknown requester';
  article.querySelector('.ticket-id').textContent = `#${ticket['Ticket ID'] || ''}`;
  return fragment;
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2800);
}

function setActiveNav(link) {
  document.querySelectorAll('.sidebar nav .nav-link').forEach(navLink => navLink.classList.toggle('active', navLink === link));
}

document.querySelector('.sidebar nav').addEventListener('click', event => {
  const link = event.target.closest('.nav-link');
  if (!link) return;
  event.preventDefault();
  if (link.getAttribute('href') === '#saved') {
    showToast('Saved views are not configured yet.');
    return;
  }
  state.view = link.textContent.includes('Resolved') ? 'Closed' : link.textContent.includes('All tickets') ? 'All' : 'Open';
  setActiveNav(link);
  renderTickets();
});

document.getElementById('departmentNav').addEventListener('click', event => {
  const link = event.target.closest('[data-department-target]');
  if (!link) return;
  event.preventDefault();
  document.getElementById(link.dataset.departmentTarget)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('departmentQueues').addEventListener('click', event => {
  const groupHead = event.target.closest('.group-head');
  if (groupHead) {
    const group = groupHead.closest('.department-group');
    const department = group.dataset.department;
    state.collapsedDepartments.has(department) ? state.collapsedDepartments.delete(department) : state.collapsedDepartments.add(department);
    renderTickets();
    return;
  }
  const ticketElement = event.target.closest('.ticket');
  if (!ticketElement) return;
  const ticket = allTickets.find(item => item['Ticket ID'] === ticketElement.dataset.ticketId);
  if (!ticket) return;
  if (event.target.closest('.check')) {
    ticket['Ticket Status'] = ticket['Ticket Status'] === 'Closed' ? 'Open' : 'Closed';
    showToast(ticket['Ticket Status'] === 'Closed' ? 'Ticket marked complete.' : 'Ticket reopened.');
    renderTickets();
  } else if (event.target.closest('.notify')) {
    const button = event.target.closest('.notify');
    button.classList.add('sent');
    button.textContent = 'Notified';
    showToast(`Notification sent to ${ticket['Customer Name'] || 'the requester'}.`);
  } else if (event.target.closest('.more')) {
    showToast(`Options for ticket #${ticket['Ticket ID']}: use completion to resolve or reopen it.`);
  }
});

document.getElementById('sort').addEventListener('change', event => { state.sort = event.target.value; renderTickets(); });
document.getElementById('search').addEventListener('input', event => { state.search = event.target.value; renderTickets(); });
document.getElementById('filterButton').addEventListener('click', () => {
  const panel = document.getElementById('filterPanel');
  panel.hidden = !panel.hidden;
});
document.getElementById('filterPanel').addEventListener('click', event => {
  const chip = event.target.closest('[data-filter]');
  if (!chip) return;
  state.priority = chip.dataset.filter;
  document.querySelectorAll('.chip').forEach(item => item.classList.toggle('selected', item === chip));
  renderTickets();
});
document.getElementById('collapseAll').addEventListener('click', () => {
  const departments = [...new Set(visibleTickets().map(ticket => ticket['Ticket Type'] || 'General'))];
  const shouldExpand = departments.every(department => state.collapsedDepartments.has(department));
  departments.forEach(department => shouldExpand ? state.collapsedDepartments.delete(department) : state.collapsedDepartments.add(department));
  renderTickets();
});
document.getElementById('refreshButton').addEventListener('click', async event => {
  event.currentTarget.classList.add('spin');
  try {
    allTickets = await loadTickets();
    renderTickets();
    showToast('Inbox refreshed.');
  } catch (error) {
    showToast('Unable to refresh the inbox. Please try again.');
  } finally {
    event.currentTarget.classList.remove('spin');
  }
});
document.querySelector('.icon-button').addEventListener('click', () => showToast('You have no new notifications.'));
document.querySelector('.avatar').addEventListener('click', () => showToast('Signed in as Alex Morgan.'));
document.querySelector('.sidebar-foot button').addEventListener('click', () => showToast('Account options are coming soon.'));

loadTickets()
  .then(tickets => { allTickets = tickets; renderTickets(); })
  .catch(() => { document.getElementById('departmentQueues').textContent = 'Tickets could not be loaded. Start the site with run-local.sh and try again.'; });
