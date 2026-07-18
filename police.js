// List of 75 districts of Uttar Pradesh
const UP_DISTRICTS = [
    "Agra", "Aligarh", "Ambedkar Nagar", "Amethi", "Amroha", "Auraiya", "Ayodhya", "Azamgarh", 
    "Baghpat", "Bahraich", "Ballia", "Balrampur", "Banda", "Barabanki", "Bareilly", "Basti", 
    "Bhadohi", "Bijnor", "Budaun", "Bulandshahr", "Chandauli", "Chitrakoot", "Deoria", "Etah", 
    "Etawah", "Farrukhabad", "Fatehpur", "Firozabad", "Gautam Buddha Nagar (Noida)", "Ghaziabad", 
    "Ghazipur", "Gonda", "Gorakhpur", "Hamirpur", "Hapur", "Hardoi", "Hathras", "Jalaun", 
    "Jaunpur", "Jhansi", "Kannauj", "Kanpur Dehat", "Kanpur Nagar", "Kasganj", "Kaushambi", 
    "Kheri (Lakhimpur Kheri)", "Kushinagar", "Lalitpur", "Lucknow", "Maharajganj", "Mahoba", 
    "Mainpuri", "Mathura", "Mau", "Meerut", "Mirzapur", "Moradabad", "Muzaffarnagar", "Pilibhit", 
    "Pratapgarh", "Prayagraj", "Raebareli", "Rampur", "Saharanpur", "Sambhal", "Sant Kabir Nagar", 
    "Shahjahanpur", "Shamli", "Shravasti", "Siddharthnagar", "Sitapur", "Sonbhadra", "Sultanpur", 
    "Unnao", "Varanasi"
];

const API_URL = "";
let activeComplaint = null; // Stores currently viewed complaint details

document.addEventListener("DOMContentLoaded", () => {
    populateDistrictFilter();
    loadDashboardMetrics();
    loadComplaintsTable();
});

// Populate district options in filter list
function populateDistrictFilter() {
    const select = document.getElementById("f-district");
    if (!select) return;
    
    UP_DISTRICTS.sort().forEach(district => {
        const option = document.createElement("option");
        option.value = district;
        option.textContent = district;
        select.appendChild(option);
    });
}

// Load administrative summary counters
async function loadDashboardMetrics() {
    try {
        const response = await fetch(`${API_URL}/api/stats`);
        if (!response.ok) throw new Error("Stats load failed");
        
        const data = await response.json();
        
        document.getElementById("admin-total").textContent = data.summary.total;
        document.getElementById("admin-pending").textContent = data.summary.pending;
        document.getElementById("admin-active").textContent = data.summary.active;
        document.getElementById("admin-resolved").textContent = data.summary.resolved;
    } catch (err) {
        console.error("Dashboard stats error:", err);
    }
}

// Load list of complaints in table grid
async function loadComplaintsTable() {
    const district = document.getElementById("f-district").value;
    const category = document.getElementById("f-category").value;
    const status = document.getElementById("f-status").value;
    const search = document.getElementById("f-search").value.trim();
    
    // Construct query parameters
    const params = new URLSearchParams();
    if (district !== "All") params.append("district", district);
    if (category !== "All") params.append("category", category);
    if (status !== "All") params.append("status", status);
    if (search) params.append("search", search);
    
    const tbody = document.getElementById("complaints-tbody");
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin"></i> Retrieving cyber files...</td></tr>`;
    
    try {
        const response = await fetch(`${API_URL}/api/police/complaints?${params.toString()}`);
        if (!response.ok) throw new Error("Failed to fetch complaints");
        
        const complaints = await response.json();
        tbody.innerHTML = "";
        
        if (complaints.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding: 2rem;">No matching cyber complaints found.</td></tr>`;
            return;
        }
        
        complaints.forEach(c => {
            const tr = document.createElement("tr");
            
            // Format Loss Amount
            const lossText = c.amount ? `₹ ${c.amount.toLocaleString('en-IN')}` : "None";
            
            tr.innerHTML = `
                <td style="font-weight: 700; color: var(--primary);">${c.ref_id}</td>
                <td>
                    <div style="font-weight: 600;">${c.name}</div>
                    <div style="font-size:0.75rem; color:var(--text-muted);">${c.mobile}</div>
                </td>
                <td>${c.district}</td>
                <td>${c.category}</td>
                <td><span class="badge urgency-${c.urgency.toLowerCase()}">${c.urgency}</span></td>
                <td><span class="badge status-${getStatusClass(c.status)}">${c.status}</span></td>
                <td>
                    <button class="btn" style="padding:0.4rem 0.8rem; font-size:0.8rem;" onclick="openCaseModal('${c.id}')">
                        <i class="fa-solid fa-folder-open"></i> View
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error("Table load error:", err);
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--error); padding:2rem;">Connection failed to retrieve complaints database.</td></tr>`;
    }
}

// Convert status label to CSS class naming
function getStatusClass(status) {
    if (status === "Pending") return "pending";
    if (status === "Under Review") return "review";
    if (status === "FIR Registered") return "fir";
    if (status === "Investigation Active") return "active";
    if (status === "Closed/Resolved") return "resolved";
    return "pending";
}

// Debounce filtering on search text typing
let searchDebounceTimer;
function debounceSearch() {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
        loadComplaintsTable();
    }, 400);
}

// Open administrative case modal details
async function openCaseModal(complaintId) {
    const modal = document.getElementById("case-modal");
    
    try {
        const response = await fetch(`${API_URL}/api/complaints/${complaintId}`);
        if (!response.ok) throw new Error("Failed to fetch complaint details");
        
        const c = await response.json();
        activeComplaint = c;
        
        // Setup Modal Title
        document.getElementById("modal-case-title").innerText = `Case File: ${c.ref_id}`;
        
        // Citizen Details
        document.getElementById("m-name").innerText = c.name;
        document.getElementById("m-phone").innerText = c.mobile;
        document.getElementById("m-email").innerText = c.email || "Not Provided";
        document.getElementById("m-address").innerText = c.address;
        
        // Incident details
        document.getElementById("m-district").innerText = c.district;
        document.getElementById("m-datetime").innerText = new Date(c.date_time).toLocaleString('en-IN');
        document.getElementById("m-category").innerText = c.category;
        document.getElementById("m-amount").innerText = c.amount ? `₹ ${c.amount.toLocaleString('en-IN')}` : "Not Applicable";
        document.getElementById("m-suspect").innerText = c.suspect_details || "No explicit suspect tracks logged";
        document.getElementById("m-description").innerText = c.description;
        
        // Update form defaults
        document.getElementById("u-status").value = c.status;
        document.getElementById("u-urgency").value = c.urgency;
        document.getElementById("u-remarks").value = "";
        
        // Render history logs
        renderModalHistory(c.remarks);
        
        // Render AI Panel details
        renderAISupportPanel(c);
        
        // Show modal overlay
        modal.style.display = "flex";
    } catch (err) {
        alert("Failed to load details. Is the backend offline?");
        console.error(err);
    }
}

function closeCaseModal() {
    document.getElementById("case-modal").style.display = "none";
    activeComplaint = null;
}

// Renders the administrative log timeline inside modal
function renderModalHistory(remarks) {
    const container = document.getElementById("m-history-timeline");
    container.innerHTML = "";
    
    remarks.forEach(r => {
        const log = document.createElement("div");
        log.style.background = "rgba(0,0,0,0.15)";
        log.style.padding = "0.5rem 0.75rem";
        log.style.borderRadius = "6px";
        log.style.borderLeft = "2px solid var(--primary)";
        
        const dateSpan = document.createElement("div");
        dateSpan.style.fontSize = "0.7rem";
        dateSpan.style.color = "var(--text-muted)";
        dateSpan.innerText = new Date(r.date).toLocaleString('en-IN');
        
        const textSpan = document.createElement("div");
        textSpan.style.marginTop = "0.15rem";
        textSpan.innerText = r.text;
        
        log.appendChild(dateSpan);
        log.appendChild(textSpan);
        container.appendChild(log);
    });
}

// Renders AI Investigative details inside modal
function renderAISupportPanel(complaint) {
    const analysis = complaint.ai_analysis;
    
    // AI Urgency
    const urgSpan = document.getElementById("m-ai-urgency");
    urgSpan.innerText = `${analysis.urgency} Urgency`;
    urgSpan.className = "badge urgency-" + analysis.urgency.toLowerCase();
    
    // Extracted Trails list
    const entList = document.getElementById("m-ai-entities-list");
    entList.innerHTML = "";
    let hasEntities = false;
    
    const entities = analysis.entities;
    if (entities.phones.length > 0) {
        hasEntities = true;
        entList.innerHTML += `<div><strong>Suspect Numbers:</strong> ${entities.phones.join(", ")}</div>`;
    }
    if (entities.bank_accounts.length > 0) {
        hasEntities = true;
        entList.innerHTML += `<div><strong>Suspect Bank A/Cs:</strong> ${entities.bank_accounts.join(", ")}</div>`;
    }
    if (entities.upis.length > 0) {
        hasEntities = true;
        entList.innerHTML += `<div><strong>Suspect UPIs:</strong> ${entities.upis.join(", ")}</div>`;
    }
    if (entities.urls.length > 0) {
        hasEntities = true;
        entList.innerHTML += `<div><strong>Malicious Links:</strong> ${entities.urls.join(", ")}</div>`;
    }
    
    if (hasEntities) {
        document.getElementById("m-ai-entities").style.display = "block";
    } else {
        document.getElementById("m-ai-entities").style.display = "none";
    }
    
    // AI Steps list
    const stepsList = document.getElementById("m-ai-steps");
    stepsList.innerHTML = "";
    analysis.investigation_steps_police.forEach(step => {
        const li = document.createElement("li");
        li.textContent = step;
        stepsList.appendChild(li);
    });
    
    // Generate copyable legal letter templates
    generateNoticeTemplate(complaint);
}

// Helper to generate text directives for banks or telecom companies
function generateNoticeTemplate(complaint) {
    const box = document.getElementById("m-legal-template");
    const analysis = complaint.ai_analysis;
    const category = complaint.category;
    
    const dateStr = new Date().toLocaleDateString('en-IN');
    const districtText = complaint.district.toUpperCase();
    
    let noticeText = "";
    
    if (category === "Financial Fraud" && (analysis.entities.bank_accounts.length > 0 || analysis.entities.upis.length > 0)) {
        const target = analysis.entities.bank_accounts[0] || analysis.entities.upis[0];
        
        noticeText = `NOTICE UNDER SECTION 102 BNSS / 102 CrPC
FROM: CYBER CRIME CELL, ${districtText} POLICE, UTTAR PRADESH
DATE: ${dateStr}

TO:
THE NODAL OFFICER (FRAUD COMPLIANCE BLOCKING)
TARGET FINANCIAL INTERMEDIARY / BANK

SUBJECT: URGENT DEBIT FREEZE DIRECTIVE FOR AC/UPI ADDRESS: ${target}

Ref Case tracking ID: ${complaint.ref_id}

Sir/Madam,
During the investigation of a cyber-fraud complaint lodged by Citizen ${complaint.name} (Mobile: ${complaint.mobile}) detailing an unauthorized debit of INR ${complaint.amount ? complaint.amount.toLocaleString() : "N/A"}, it is revealed that the swindled funds have routed into the target account details: ${target}.

You are hereby directed under Section 102 BNSS / 102 CrPC to immediately FREEZE all debit transactions for the target account, and provide:
1. Complete KYC documentation of target account holder.
2. Certified account statement for date: ${complaint.date_time.slice(0, 10)}.
3. IP access logs for last 48 hours.

Send confirmation files within 24 hours to cybercell.${complaint.district.toLowerCase().replace(/[\s\(\)]/g, '')}@uppolice.gov.in.

Officer-in-Charge,
UP Cyber Crime Cell, ${complaint.district}`;
        
    } else if (analysis.entities.phones.length > 0) {
        const phone = analysis.entities.phones[0];
        
        noticeText = `NOTICE UNDER SECTION 91 CrPC / SECTION 94 BNSS
FROM: CYBER CRIME CELL, ${districtText} POLICE, UTTAR PRADESH
DATE: ${dateStr}

TO:
THE NODAL OFFICER / LAW ENFORCEMENT COMPLIANCE
TELECOM SERVICE PROVIDER

SUBJECT: REQUEST FOR CAF, CDR AND LOCATION DATA OF MOBILE: ${phone}

Ref Case tracking ID: ${complaint.ref_id}

Sir/Madam,
For the purpose of investigation of a cyber offense reported under ID: ${complaint.ref_id}, you are hereby directed under Section 91 CrPC / 94 BNSS to provide the following details associated with the suspect mobile number ${phone} active in your network:

1. Certified copy of Customer Application Form (CAF) & registration documents.
2. Photo and ID proof submitted during SIM purchase.
3. Call Detail Records (CDR) with Cell tower ID logs from date ${complaint.date_time.slice(0, 10)}.
4. Current GPRS/IP login session trails.

Kindly email details as electronic records to cybercell.${complaint.district.toLowerCase().replace(/[\s\(\)]/g, '')}@uppolice.gov.in.

Officer-in-Charge,
UP Cyber Crime Cell, ${complaint.district}`;
        
    } else {
        // Standard request for platform log notice
        noticeText = `OFFICIAL REQUEST FOR TRANSACTION AND IP ACCESS LOGS
FROM: CYBER CRIME CELL, ${districtText} POLICE, UTTAR PRADESH
DATE: ${dateStr}

TO:
THE LAW ENFORCEMENT COMPLIANCE NODAL OFFICER
SUBJECT: LOG PRESERVATION DIRECTIVE FOR COMPLAINT: ${complaint.ref_id}

Sir/Madam,
It is reported that cyber offenses relating to category "${category}" were committed using your system platforms. You are requested to:
1. Immediately preserve access logs, registration files, and linked account profiles.
2. Share logs identifying perpetrator IP addresses, MAC addresses, and transaction hashes active during: ${complaint.date_time}.

Email response to: cybercell.${complaint.district.toLowerCase().replace(/[\s\(\)]/g, '')}@uppolice.gov.in.

Officer-in-Charge,
UP Cyber Crime Cell, ${complaint.district}`;
    }
    
    box.innerText = noticeText;
}

// Copy Notice template to clipboard
function copyTemplate() {
    const text = document.getElementById("m-legal-template").innerText;
    navigator.clipboard.writeText(text).then(() => {
        alert("Legal Notice Template copied to clipboard! Ready to send to Nodal Officer.");
    });
}

// Handle administrative update submission
async function handleCaseUpdateSubmit(event) {
    event.preventDefault();
    
    if (!activeComplaint) return;
    
    const status = document.getElementById("u-status").value;
    const urgency = document.getElementById("u-urgency").value;
    const remarks = document.getElementById("u-remarks").value.trim();
    
    const payload = { status, remarks, urgency };
    
    try {
        const response = await fetch(`${API_URL}/api/police/complaints/${activeComplaint.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            alert("Failed to update case file details.");
            return;
        }
        
        closeCaseModal();
        
        // Reload dashboard stats and listing table
        loadDashboardMetrics();
        loadComplaintsTable();
        
        alert("Case file updated successfully!");
    } catch (err) {
        console.error("Update request error:", err);
        alert("Error saving updates to database.");
    }
}
