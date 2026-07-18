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

// Server API base path
const API_URL = "";

// Initialize page
document.addEventListener("DOMContentLoaded", () => {
    populateDistrictDropdown();
    loadDashboardStats();
    setupAITypingListener();
});

// Populate UP Districts dropdown
function populateDistrictDropdown() {
    const select = document.getElementById("c-district");
    if (!select) return;
    
    // Sort districts alphabetically
    UP_DISTRICTS.sort().forEach(district => {
        const option = document.createElement("option");
        option.value = district;
        option.textContent = district;
        select.appendChild(option);
    });
}

// Load statistics from backend
async function loadDashboardStats() {
    try {
        const response = await fetch(`${API_URL}/api/stats`);
        if (!response.ok) throw new Error("Failed to fetch statistics");
        
        const data = await response.json();
        
        // Update hero metrics
        document.getElementById("stat-total").textContent = data.summary.total;
        document.getElementById("stat-resolved").textContent = data.summary.resolved;
        document.getElementById("stat-active").textContent = data.summary.active;
        document.getElementById("stat-recovered").textContent = `₹ ${data.summary.amount_recovered.toLocaleString('en-IN', {minimumFractionDigits: 2})}`;
        
        // Update district statistics list
        renderDistrictStats(data.districts);
    } catch (err) {
        console.error("Stats load error:", err);
    }
}

// Render UP Districts Stats list
function renderDistrictStats(districts) {
    const container = document.getElementById("districts-container");
    if (!container) return;
    container.innerHTML = "";
    
    districts.forEach(d => {
        const row = document.createElement("div");
        row.className = "district-stat-row";
        
        const nameSpan = document.createElement("span");
        nameSpan.className = "district-name";
        nameSpan.textContent = d.name;
        
        const countSpan = document.createElement("span");
        countSpan.className = "district-count";
        countSpan.textContent = `${d.count} Cases`;
        
        row.appendChild(nameSpan);
        row.appendChild(countSpan);
        container.appendChild(row);
    });
}

// Setup real-time AI typing analysis
let typingTimer;
function setupAITypingListener() {
    const descArea = document.getElementById("c-description");
    const aiEmpty = document.getElementById("ai-draft-empty");
    const aiResults = document.getElementById("ai-draft-results");
    
    if (!descArea) return;
    
    descArea.addEventListener("input", (e) => {
        clearTimeout(typingTimer);
        const text = e.target.value.trim();
        
        if (text.length < 25) {
            aiResults.style.display = "none";
            aiEmpty.style.display = "block";
            return;
        }
        
        typingTimer = setTimeout(async () => {
            try {
                const response = await fetch(`${API_URL}/api/ai/analyze-draft`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ description: text })
                });
                
                if (!response.ok) return;
                const analysis = await response.json();
                
                // Populate AI Panel
                aiEmpty.style.display = "none";
                aiResults.style.display = "block";
                
                // Urgency & Category
                const catSpan = document.getElementById("ai-category");
                catSpan.textContent = analysis.category;
                catSpan.className = "ai-tag"; // Reset
                if (analysis.category === "Financial Fraud") catSpan.classList.add("high");
                
                const urgSpan = document.getElementById("ai-urgency");
                urgSpan.textContent = `${analysis.urgency} Urgency`;
                urgSpan.className = "ai-tag " + analysis.urgency.toLowerCase();
                
                // Show extracted entities if found
                const entPanel = document.getElementById("ai-entities-found");
                const entList = document.getElementById("ai-entities-list");
                entList.innerHTML = "";
                let hasEntities = false;
                
                const entities = analysis.entities;
                if (entities.phones.length > 0) {
                    hasEntities = true;
                    entList.innerHTML += `<div><strong>Phones:</strong> ${entities.phones.join(", ")}</div>`;
                }
                if (entities.bank_accounts.length > 0) {
                    hasEntities = true;
                    entList.innerHTML += `<div><strong>Accounts:</strong> ${entities.bank_accounts.join(", ")}</div>`;
                }
                if (entities.upis.length > 0) {
                    hasEntities = true;
                    entList.innerHTML += `<div><strong>UPIs:</strong> ${entities.upis.join(", ")}</div>`;
                }
                if (entities.urls.length > 0) {
                    hasEntities = true;
                    entList.innerHTML += `<div><strong>Links:</strong> ${entities.urls.join(", ")}</div>`;
                }
                
                if (hasEntities) {
                    entPanel.style.display = "block";
                } else {
                    entPanel.style.display = "none";
                }
                
                // Populate advice steps
                const adviceList = document.getElementById("ai-suggestions");
                adviceList.innerHTML = "";
                analysis.safety_steps_citizen.forEach(step => {
                    const li = document.createElement("li");
                    li.className = "ai-suggestion-item";
                    li.textContent = step;
                    adviceList.appendChild(li);
                });
                
            } catch (err) {
                console.error("AI live assist error:", err);
            }
        }, 500); // Debounce typing by 500ms
    });
}

// Handle switching tab panels
function switchTab(event, tabId) {
    if (event) event.preventDefault();
    
    // Switch nav link active class
    const links = document.querySelectorAll(".nav-links a");
    links.forEach(l => l.classList.remove("active"));
    if (event) {
        event.currentTarget.classList.add("active");
    } else {
        // Fallback search link highlighting
        const targetLink = Array.from(links).find(l => l.getAttribute("onclick").includes(tabId));
        if (targetLink) targetLink.classList.add("active");
    }
    
    // Show active tab panel
    const tabs = document.querySelectorAll(".tab-content");
    tabs.forEach(t => t.classList.remove("active"));
    document.getElementById(tabId).classList.add("active");
    
    // Refresh stats if opening stats tab
    if (tabId === "stats-tab") {
        loadDashboardStats();
    }
}

// Submitting complaint form
async function handleFormSubmit(event) {
    event.preventDefault();
    
    const name = document.getElementById("c-name").value.trim();
    const mobile = document.getElementById("c-mobile").value.trim();
    const email = document.getElementById("c-email").value.trim();
    const district = document.getElementById("c-district").value;
    const address = document.getElementById("c-address").value.trim();
    const category = document.getElementById("c-category").value;
    const amountVal = document.getElementById("c-amount").value.trim();
    const amount = amountVal ? parseFloat(amountVal) : null;
    const date_time = document.getElementById("c-datetime").value;
    const suspect_details = document.getElementById("c-suspect").value.trim();
    const description = document.getElementById("c-description").value.trim();
    
    const payload = {
        name, address, mobile, email, district, category, amount, date_time, suspect_details, description
    };
    
    try {
        const response = await fetch(`${API_URL}/api/complaints`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            alert(`Error: ${errorData.detail || "Failed to submit complaint."}`);
            return;
        }
        
        const complaint = await response.json();
        
        // Show success modal
        document.getElementById("success-ref-id").innerText = complaint.ref_id;
        document.getElementById("success-modal").style.display = "flex";
        
        // Reset Form & AI assist
        document.getElementById("complaint-form").reset();
        document.getElementById("ai-draft-results").style.display = "none";
        document.getElementById("ai-draft-empty").style.display = "block";
        
        // Update general stats counters
        loadDashboardStats();
        
    } catch (err) {
        console.error("Submission error:", err);
        alert("Server communication error. Check if the backend is running.");
    }
}

// Clipboard copying for Reference ID
function copyRefId() {
    const code = document.getElementById("success-ref-id").innerText;
    navigator.clipboard.writeText(code).then(() => {
        alert("Tracking Reference ID copied to clipboard!");
    });
}

function closeSuccessModal() {
    document.getElementById("success-modal").style.display = "none";
    // Navigate user to tracking tab with the newly created ID populated
    const refId = document.getElementById("success-ref-id").innerText;
    document.getElementById("track-input").value = refId;
    switchTab(null, "track-tab");
    fetchComplaintStatus();
}

// Fetching single case status for Tracking Tab
async function fetchComplaintStatus() {
    const input = document.getElementById("track-input").value.trim();
    const errDiv = document.getElementById("track-error");
    const detailsDiv = document.getElementById("tracking-details");
    
    errDiv.style.display = "none";
    
    if (!input) {
        errDiv.style.display = "block";
        errDiv.innerText = "Please enter a tracking reference code.";
        detailsDiv.style.display = "none";
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/complaints/${input}`);
        if (!response.ok) {
            errDiv.style.display = "block";
            errDiv.innerText = "Tracking number not found. Verify the code and try again.";
            detailsDiv.style.display = "none";
            return;
        }
        
        const caseData = await response.json();
        detailsDiv.style.display = "block";
        
        // Update details fields
        document.getElementById("track-ref-id").innerText = caseData.ref_id;
        document.getElementById("track-name").innerText = caseData.name;
        document.getElementById("track-district").innerText = caseData.district;
        document.getElementById("track-category").innerText = caseData.category;
        
        const amount = caseData.amount;
        document.getElementById("track-amount").innerText = amount ? `₹ ${amount.toLocaleString('en-IN')}` : "Not Applicable";
        
        // Update Status and Urgency Badges
        const statusBadge = document.getElementById("track-status-badge");
        statusBadge.innerText = caseData.status;
        statusBadge.className = "badge status-" + getStatusClass(caseData.status);
        
        const urgBadge = document.getElementById("track-urgency-badge");
        urgBadge.innerText = caseData.urgency;
        urgBadge.className = "badge urgency-" + caseData.urgency.toLowerCase();
        
        // Render Timeline Progress
        renderTimeline(caseData.remarks, caseData.status);
        
        // Render Custom AI Safety Advice
        const adviceList = document.getElementById("track-ai-advisories");
        adviceList.innerHTML = "";
        caseData.ai_analysis.safety_steps_citizen.forEach(step => {
            const li = document.createElement("li");
            li.className = "ai-suggestion-item";
            li.textContent = step;
            adviceList.appendChild(li);
        });
        
    } catch (err) {
        console.error("Tracking fetch error:", err);
        errDiv.style.display = "block";
        errDiv.innerText = "Network error. Failed to retrieve tracking updates.";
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

// Renders the timeline list
function renderTimeline(remarks, currentStatus) {
    const container = document.getElementById("track-timeline");
    container.innerHTML = "";
    
    // Core stages
    const stages = ["Pending", "Under Review", "FIR Registered", "Investigation Active", "Closed/Resolved"];
    const currentIdx = stages.indexOf(currentStatus);
    
    stages.forEach((stage, idx) => {
        const step = document.createElement("div");
        step.className = "timeline-step";
        
        // Mark as completed, active, or pending
        if (idx < currentIdx) {
            step.classList.add("completed");
        } else if (idx === currentIdx) {
            step.classList.add("active");
        }
        
        const badge = document.createElement("div");
        badge.className = "timeline-badge";
        
        const content = document.createElement("div");
        content.className = "timeline-content";
        
        const title = document.createElement("div");
        title.className = "timeline-title";
        title.innerText = stage;
        
        // Find if this stage has a corresponding remark logged
        const remarkMatch = remarks.slice().reverse().find(r => {
            if (stage === "Pending") return r.text.includes("registered");
            if (stage === "Under Review") return r.text.includes("Under Review") || r.text.includes("review pending");
            if (stage === "FIR Registered") return r.text.includes("FIR") || r.text.includes("Registered");
            if (stage === "Investigation Active") return r.text.includes("Investigation") || r.text.includes("Active") || r.text.includes("Noida Cyber Cell") || r.text.includes("assigned");
            if (stage === "Closed/Resolved") return r.text.includes("resolved") || r.text.includes("returned") || r.text.includes("closed");
            return false;
        });
        
        const bodyText = document.createElement("p");
        bodyText.style.fontSize = "0.85rem";
        bodyText.style.marginTop = "0.25rem";
        
        if (remarkMatch) {
            const dateSpan = document.createElement("div");
            dateSpan.className = "timeline-date";
            dateSpan.innerText = new Date(remarkMatch.date).toLocaleString('en-IN');
            content.appendChild(dateSpan);
            
            bodyText.innerText = remarkMatch.text;
        } else if (idx === currentIdx) {
            // General latest update remark is matched if no specific match
            const latest = remarks[remarks.length - 1];
            const dateSpan = document.createElement("div");
            dateSpan.className = "timeline-date";
            dateSpan.innerText = new Date(latest.date).toLocaleString('en-IN');
            content.appendChild(dateSpan);
            
            bodyText.innerText = latest.text;
        } else {
            bodyText.innerText = idx < currentIdx ? "Stage completed." : "Awaiting status updates.";
            bodyText.style.color = "var(--text-muted)";
        }
        
        content.appendChild(title);
        content.appendChild(bodyText);
        
        step.appendChild(badge);
        step.appendChild(content);
        container.appendChild(step);
    });
}
