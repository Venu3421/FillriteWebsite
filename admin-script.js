// =========================
// Admin Dashboard Script
// =========================

const contactLeadsBody = document.getElementById('contactLeadsBody');
const testimonialManagementBody = document.getElementById('testimonialManagementBody');
const toast = document.getElementById('toast-message');
const socket = io(); 

// =========================
// 1. Utility
// =========================
function formatDate(isoString) {
    return new Date(isoString).toLocaleString('en-IN', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function showToast(message, type) {
    // Check if toast element exists before trying to access it
    const t = document.getElementById('toast-message');
    if (!t) return;
    t.textContent = message;
    t.className = `toast-message show ${type}`;
    setTimeout(() => { t.classList.remove('show'); }, 5000);
}

// =========================
// 2. Contact Leads
// =========================
function createLeadRow(lead) {
    const row = document.createElement('tr');
    row.dataset.id = lead.id;
    row.innerHTML = `
        <td>${lead.id}</td>
        <td>${formatDate(lead.timestamp)}</td>
        <td>${lead.name}</td>
        <td>${lead.email}</td>
        <td>${lead.company || '—'}</td>
        <td>${lead.phone || '—'}</td>
        <td style="max-width:300px; overflow:hidden; text-overflow: ellipsis;">${lead.message}</td>
    `;
    return row;
}

async function loadAllContacts() {
    const body = document.getElementById('contactLeadsBody');
    if (!body) return;
    try {
        const res = await fetch('/api/admin/contacts', { credentials: 'include' });
        if (!res.ok) throw new Error('Failed to fetch contact leads');
        const leads = await res.json();
        body.innerHTML = '';
        if (!leads.length) {
            body.innerHTML = '<tr><td colspan="7" class="text-center">No contact submissions found.</td></tr>';
            return;
        }
        leads.forEach(lead => body.appendChild(createLeadRow(lead)));
    } catch (err) {
        console.error(err);
        body.innerHTML = '<tr><td colspan="7" class="text-center" style="color:red;">Error loading leads. (Check if you are logged in)</td></tr>';
    }
}

// =========================
// 3. Testimonials
// =========================
function createTestimonialRow(t) {
    const row = document.createElement('tr');
    row.dataset.id = t.id;
    const statusClass = t.approved ? 'approved' : 'unapproved';
    const statusText = t.approved ? 'Approved' : 'Pending';
    row.innerHTML = `
        <td>${t.id}</td>
        <td>${t.quote}</td>
        <td>${t.author}</td>
        <td><span class="btn-toggle ${statusClass}">${statusText}</span></td>
        <td>
            <button class="btn-toggle toggle-btn" data-id="${t.id}" data-approved="${t.approved}">
                ${t.approved ? 'Unapprove' : 'Approve'}
            </button>
            <button class="btn btn-error delete-btn" data-id="${t.id}" style="margin-left: 10px; padding: 5px 8px; font-size: 0.9em; background-color: var(--color-error);">
                Delete
            </button>
        </td>
    `;
    return row;
}

async function loadAllTestimonials() {
    const body = document.getElementById('testimonialManagementBody');
    if (!body) return;
    try {
        const res = await fetch('/api/admin/testimonials', { credentials: 'include' });
        if (!res.ok) throw new Error('Failed to fetch testimonials');
        
        const text = await res.text();
        let testimonials;
        try { 
            testimonials = JSON.parse(text); 
        } catch (e) { 
            console.error('API response was HTML/Text instead of JSON. Authentication failed?', text);
            throw new Error('Authentication required or Invalid JSON response'); 
        }

        body.innerHTML = '';
        if (!testimonials.length) {
            body.innerHTML = '<tr><td colspan="5" class="text-center">No testimonials found.</td></tr>';
            return;
        }
        testimonials.forEach(t => body.appendChild(createTestimonialRow(t)));
        attachToggleListeners();
    } catch (err) {
        console.error(err);
        body.innerHTML = '<tr><td colspan="5" class="text-center" style="color:red;">Error loading testimonials. (Check if you are logged in)</td></tr>';
    }
}

function attachToggleListeners() {
    const body = document.getElementById('testimonialManagementBody');
    if (!body) return;

    // Attach Approve/Unapprove listeners
    body.querySelectorAll('.toggle-btn').forEach(button => {
        button.removeEventListener('click', handleToggleClick); 
        button.addEventListener('click', handleToggleClick);
    });

    // Attach Delete listeners
    body.querySelectorAll('.delete-btn').forEach(button => {
        button.removeEventListener('click', handleDeleteClick); 
        button.addEventListener('click', handleDeleteClick);
    });
}

async function handleToggleClick(e) {
    const button = e.target;
    const id = button.dataset.id;
    const currentStatus = button.dataset.approved === 'true';
    const newStatus = !currentStatus;
    button.disabled = true;
    button.textContent = 'Updating...';

    try {
        const res = await fetch(`/api/admin/testimonials/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ approved: newStatus }),
            credentials: 'include'
        });
        if (!res.ok) throw new Error('Update failed');

        const row = button.closest('tr');
        const statusSpan = row.querySelector('.btn-toggle:not(.toggle-btn)');
        statusSpan.textContent = newStatus ? 'Approved' : 'Pending';
        statusSpan.className = `btn-toggle ${newStatus ? 'approved' : 'unapproved'}`;
        button.textContent = newStatus ? 'Unapprove' : 'Approve';
        button.dataset.approved = newStatus;
        showToast(`Testimonial ${id} status changed to ${newStatus ? 'APPROVED' : 'PENDING'}`, 'success');
    } catch (err) {
        console.error(err);
        showToast('Failed to update status.', 'error');
    } finally {
        button.disabled = false;
    }
}

// NEW: Delete Handler Function
async function handleDeleteClick(e) {
    const button = e.target;
    const id = button.dataset.id;

    if (!confirm(`Are you sure you want to delete testimonial ID ${id}? This action is permanent.`)) {
        return;
    }
    
    button.disabled = true;
    button.textContent = 'Deleting...';

    try {
        const res = await fetch(`/api/admin/testimonials/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (!res.ok) throw new Error('Deletion failed');

        // Remove the row from the table on success
        const row = button.closest('tr');
        row.remove();
        showToast(`Testimonial ID ${id} deleted successfully.`, 'success');
        
    } catch (err) {
        console.error(err);
        showToast('Failed to delete testimonial.', 'error');
    } finally {
        button.disabled = false;
        button.textContent = 'Delete'; // Restore text in case of error
    }
}


// Add Testimonial Submission

// ... (code above remains the same)

// Add Testimonial Submission
const addTestimonialForm = document.getElementById('addTestimonialForm');
if (addTestimonialForm) {
    addTestimonialForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = addTestimonialForm.querySelector('.btn-primary');
        btn.textContent = 'Submitting...';
        btn.disabled = true;

        const formData = new FormData(addTestimonialForm);
        const object = Object.fromEntries(formData.entries());

        try {
            const res = await fetch('/api/admin/testimonials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(object),
                credentials: 'include'
            });
            if (!res.ok) throw new Error('Failed to submit testimonial');
            // const result = await res.json(); // Don't need to await the result here

            // 💡 FIX: Removed the local code block that manually inserted the row:
            /*
            const body = document.getElementById('testimonialManagementBody');
            if (body) {
                const newRow = createTestimonialRow(result.testimonial);
                newRow.classList.add('new-lead-highlight');
                body.prepend(newRow);
                attachToggleListeners();
                setTimeout(() => newRow.classList.remove('new-lead-highlight'), 3000);
            }
            */

            // The row insertion is now handled solely by the socket.on('newTestimonialAdded') event, 
            // which the server (server.js) emits upon successful database insertion.

            showToast('New Testimonial Added! Status: Pending', 'success');
            addTestimonialForm.reset();
        } catch (err) {
            console.error(err);
            showToast('Failed to add testimonial.', 'error');
        } finally { btn.textContent = 'Submit for Approval'; btn.disabled = false; }
    });
}

// ... (code below, including socket.on('newTestimonialAdded'), remains the same)

// Socket listener for new contacts
socket.on('newContact', (data) => {
    const body = document.getElementById('contactLeadsBody');
    if (!body) return;
    const newRow = createLeadRow(data);
    newRow.classList.add('new-lead-highlight');
    body.prepend(newRow);
    setTimeout(() => newRow.classList.remove('new-lead-highlight'), 3000);
    showToast(`New Lead from ${data.name}!`, 'success');
});

// Socket listener for new testimonials
socket.on('newTestimonialAdded', (t) => {
    const body = document.getElementById('testimonialManagementBody');
    if (!body) return;
    const newRow = createTestimonialRow(t);
    newRow.classList.add('new-lead-highlight');
    body.prepend(newRow);
    attachToggleListeners();
    showToast(`Another admin added a new testimonial by ${t.author}.`, 'success');
    setTimeout(() => newRow.classList.remove('new-lead-highlight'), 3000);
});

// NEW Socket listener for deleted testimonials
socket.on('testimonialDeleted', (data) => {
    const body = document.getElementById('testimonialManagementBody');
    if (!body) return;
    
    const rowToDelete = body.querySelector(`tr[data-id="${data.id}"]`);
    if (rowToDelete) {
        rowToDelete.remove();
        showToast(`Testimonial ID ${data.id} was deleted by another admin.`, 'error');
    }
});


// We define the initialization function globally so the inline script in admin.html can call it AFTER login.
window.initializeDashboard = function() {
    loadAllContacts();
    loadAllTestimonials();
}