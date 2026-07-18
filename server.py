# /// script
# dependencies = [
#   "fastapi",
#   "uvicorn",
#   "pydantic",
#   "aiofiles",
# ]
# ///

import os
import re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

import database

app = FastAPI(title="UP CyberShield - Cyber Crime Monitoring API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class ComplaintDraft(BaseModel):
    description: str

class ComplaintSubmit(BaseModel):
    name: str
    address: str
    mobile: str
    email: Optional[str] = ""
    district: str
    category: str
    amount: Optional[float] = None
    date_time: Optional[str] = ""
    description: str
    suspect_details: Optional[str] = ""
    urgency: Optional[str] = "Medium"

class PoliceUpdate(BaseModel):
    status: str
    remarks: str
    urgency: Optional[str] = None

# Local NLP AI analysis helper
def run_ai_analysis(description: str, category_override: Optional[str] = None, amount: Optional[float] = None) -> Dict[str, Any]:
    desc_lower = description.lower()
    
    # 1. Entity Extraction
    # Phone numbers
    phones = re.findall(r'\+?\d[\d\-\s\(\)]{8,14}\d', description)
    phones = [p.strip() for p in phones if len(re.sub(r'\D', '', p)) >= 10]
    
    # Bank accounts (typically 9 to 18 digits)
    bank_accounts = re.findall(r'\b\d{9,18}\b', description)
    
    # UPI handles
    upis = re.findall(r'\b[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}\b', description)
    
    # URLs
    urls = re.findall(r'\b(?:https?://)?(?:www\.)?[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}\b', description)
    urls = [u for u in urls if "sbi" in u.lower() or "bank" in u.lower() or "pay" in u.lower() or "giveaway" in u.lower() or "claim" in u.lower() or "apk" in u.lower() or "helper" in u.lower()]

    # Deduplicate entities
    phones = list(set(phones))
    bank_accounts = list(set(bank_accounts))
    upis = list(set(upis))
    urls = list(set(urls))

    # 2. Determine Category if not overridden
    category = "Other"
    if category_override and category_override != "Auto-Detect":
        category = category_override
    else:
        if any(w in desc_lower for w in ["atm", "otp", "debited", "bank", "card", "upi", "money", "rupees", "inr", "transfer", "paytm", "gpay", "phonepe", "customer care", "electricity", "bill", "lottery"]):
            category = "Financial Fraud"
        elif any(w in desc_lower for w in ["hacked", "instagram", "facebook", "whatsapp", "login", "password", "lockout", "compromised", "account"]):
            category = "Social Media Hijacking"
        elif any(w in desc_lower for w in ["aadhaar", "pan", "fake card", "impersonation", "identity", "unauthorized sim", "sim swap"]):
            category = "Identity Theft"
        elif any(w in desc_lower for w in ["bully", "abuse", "harass", "blackmail", "photos", "threatening", "troll", "defamation"]):
            category = "Online Harassment/Bullying"
        elif any(w in desc_lower for w in ["phishing", "fake link", "link", "url", "apk", "download"]):
            category = "Phishing"

    # 3. Determine Urgency
    urgency = "Medium"
    if category == "Financial Fraud":
        if amount and amount >= 50000:
            urgency = "High"
        elif "otp" in desc_lower or "customer care" in desc_lower:
            urgency = "High"
    elif category == "Online Harassment/Bullying" and "blackmail" in desc_lower:
        urgency = "High"
    elif "hacked" in desc_lower and "recovery" in desc_lower:
        urgency = "Medium"

    # 4. Generate Safety Steps for Citizen
    safety_steps = []
    if category == "Financial Fraud":
        safety_steps = [
            "Immediately report this incident to the National Cyber Crime Portal (helpline number: 1930) within the next hour.",
            "Contact your banking branch immediately to freeze your account/cards and raise an official charge dispute.",
            "Save screenshots of all transaction alerts, debited messages, and the UPI handles or accounts involved.",
            "If any caller claimed to be bank support, do not share any further credentials or screen shares."
        ]
    elif category == "Social Media Hijacking":
        safety_steps = [
            "Use the 'Report Hacked Account' wizard on the respective social media platform to request access restore.",
            "Inform all friends and contacts via separate communication lines not to click links or send funds to your hacked account.",
            "If you reuse the password associated with this social media account for other applications, change them immediately."
        ]
    elif category == "Identity Theft":
        safety_steps = [
            "Register a grievance with the identity issuer (UIDAI for Aadhaar, NSDL for PAN).",
            "Lock your Aadhaar biometrics online via the mAadhaar app or UIDAI web login.",
            "Request a credit report check to check if any unauthorized loans are opened under your name."
        ]
    elif category == "Online Harassment/Bullying":
        safety_steps = [
            "Do not yield to threats or transfer any funds requested by blackmailers.",
            "Take screenshots of all abusive chats, profiles, caller numbers, and save them securely as evidence.",
            "Block the offending users on the respective platform and report their profiles.",
            "Talk to family members or counsellors immediately to seek emotional support."
        ]
    elif category == "Phishing":
        safety_steps = [
            "Do not input usernames, passwords, or banking details on the suspect link.",
            "If you downloaded an APK app, uninstall it immediately and scan your phone using an anti-malware app.",
            "Clear your browser cookies and caches."
        ]
    else:
        safety_steps = [
            "Collect and preserve all digital trails, logs, screenshots, and emails as evidence.",
            "Do not follow instructions from unverified online callers or links.",
            "Contact official support networks for the affected services."
        ]

    # 5. Generate Investigation Steps for Police
    police_steps = []
    if category == "Financial Fraud":
        target_bank = "designated beneficiary bank"
        if bank_accounts:
            target_bank = f"Account: {bank_accounts[0]}"
        elif upis:
            target_bank = f"UPI Handle: {upis[0]}"
            
        police_steps = [
            f"Draft and send an urgent debit freeze notice under Section 102 BNSS / Section 102 CrPC to the bank node ({target_bank}).",
            "Request KYC details and IP access logs from the respective UPI Payment Gateway / Intermediary.",
            "Analyze cash trail on the Indian Cyber Crime Coordination Centre (I4C) portal."
        ]
    elif category == "Social Media Hijacking":
        platform = "Meta/Instagram"
        if "facebook" in desc_lower:
            platform = "Meta/Facebook"
        elif "whatsapp" in desc_lower:
            platform = "Meta/WhatsApp"
            
        police_steps = [
            f"Issue notice to {platform} Nodal Officer to preserve account registration details, email change logs, and IP history.",
            "Analyze login IP details to trace geo-location coordinates.",
            "In case of ransomware demand, trace recipient cryptocurrency or UPI node."
        ]
    elif category == "Identity Theft":
        police_steps = [
            "Issue notice to the telecom operator (Airtel/Jio/Vi) for the fraudulent SIM activation logs (CAF, Photo, and ID submitted).",
            "Verify UIDAI server authentication logs to trace the location where biometric or OTP e-KYC was triggered."
        ]
    elif category == "Online Harassment/Bullying":
        police_steps = [
            "Draft notice to WhatsApp / Platform Nodal Officer to retrieve registration details and phone MAC ID/IP of the perpetrator account.",
            "Request Call Detail Records (CDR) of the suspect phone numbers for location tracing."
        ]
    elif category == "Phishing":
        domain_name = urls[0] if urls else "the suspect domain"
        police_steps = [
            f"Request domain registrar (e.g. GoDaddy, Namecheap) to suspend/take down domain {domain_name}.",
            "Request Cloudflare or CDN providers to block site caching and reveal original hosting server IP."
        ]
    else:
        police_steps = [
            "Analyze digital footprints, IP logs, and electronic devices involved.",
            "Prepare initial case files and examine victim's details."
        ]

    return {
        "category": category,
        "urgency": urgency,
        "entities": {
            "phones": phones,
            "bank_accounts": bank_accounts,
            "upis": upis,
            "urls": urls
        },
        "safety_steps_citizen": safety_steps,
        "investigation_steps_police": police_steps
    }

# API Endpoints
@app.post("/api/ai/analyze-draft")
async def analyze_draft(draft: ComplaintDraft):
    """Provides real-time analysis of the complaint text while typing."""
    analysis = run_ai_analysis(draft.description)
    return analysis

@app.post("/api/complaints")
async def submit_complaint(complaint: ComplaintSubmit):
    """Submits a new cyber complaint and triggers AI analysis."""
    if not complaint.name or not complaint.mobile or not complaint.district or not complaint.description:
        raise HTTPException(status_code=400, detail="Missing required fields: name, mobile, district, and description are required.")
    
    # Run dynamic AI analysis on submission
    ai_analysis = run_ai_analysis(complaint.description, complaint.category, complaint.amount)
    
    complaint_data = complaint.dict()
    complaint_data["ai_analysis"] = ai_analysis
    complaint_data["category"] = ai_analysis["category"]
    complaint_data["urgency"] = ai_analysis["urgency"]
    
    new_complaint = database.add_complaint(complaint_data)
    if new_complaint:
        return new_complaint
    raise HTTPException(status_code=500, detail="Failed to save complaint to database.")

@app.get("/api/complaints/{ref_id}")
async def get_complaint_status(ref_id: str):
    """Retrieves a single complaint details for tracking."""
    complaints = database.load_complaints()
    # Search by ref_id or raw uuid id
    for c in complaints:
        if c["ref_id"].upper() == ref_id.upper() or c["id"] == ref_id:
            return c
    raise HTTPException(status_code=404, detail="Complaint reference number not found.")

@app.get("/api/police/complaints")
async def list_police_complaints(district: Optional[str] = None, category: Optional[str] = None, status: Optional[str] = None, search: Optional[str] = None):
    """Retrieves all complaints with administrative filters."""
    complaints = database.load_complaints()
    filtered = complaints
    
    if district and district != "All":
        filtered = [c for c in filtered if c["district"] == district]
        
    if category and category != "All":
        filtered = [c for c in filtered if c["category"] == category]
        
    if status and status != "All":
        filtered = [c for c in filtered if c["status"] == status]
        
    if search:
        s = search.lower()
        filtered = [
            c for c in filtered if 
            s in c["name"].lower() or 
            s in c["ref_id"].lower() or 
            s in c["description"].lower() or 
            s in c["mobile"] or 
            (c["suspect_details"] and s in c["suspect_details"].lower())
        ]
        
    return filtered

@app.put("/api/police/complaints/{id}")
async def update_complaint(id: str, update: PoliceUpdate):
    """Updates case status, log administrative remarks and priority."""
    updated = database.update_complaint_status(id, update.status, update.remarks, update.urgency)
    if updated:
        return updated
    raise HTTPException(status_code=404, detail="Complaint not found.")

@app.get("/api/stats")
async def get_stats():
    """Compiles statistics for dashboards."""
    complaints = database.load_complaints()
    
    total = len(complaints)
    resolved = sum(1 for c in complaints if c["status"] == "Closed/Resolved")
    pending = sum(1 for c in complaints if c["status"] in ["Pending", "Under Review"])
    active = sum(1 for c in complaints if c["status"] == "Investigation Active" or c["status"] == "FIR Registered")
    
    # Financial recoveries
    recovered = 0.0
    for c in complaints:
        if c["status"] == "Closed/Resolved" and c["amount"]:
            recovered += c["amount"] * 0.95  # Mock 95% recovery rate for resolved cases
            
    # Breakdown by category
    categories = {}
    for c in complaints:
        cat = c["category"]
        categories[cat] = categories.get(cat, 0) + 1
        
    # List of 75 districts with their specific complaint counts
    districts_list = [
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
    ]
    
    district_counts = {d: 0 for d in districts_list}
    for c in complaints:
        dist = c["district"]
        if dist in district_counts:
            district_counts[dist] += 1
        else:
            # Match approximate district names
            for standard_dist in districts_list:
                if standard_dist.lower() in dist.lower() or dist.lower() in standard_dist.lower():
                    district_counts[standard_dist] += 1
                    break

    # Format district stats as a sorted list of dicts
    district_stats = [{"name": d, "count": count} for d, count in district_counts.items()]
    district_stats.sort(key=lambda x: x["count"], reverse=True)
    
    return {
        "summary": {
            "total": total,
            "resolved": resolved,
            "pending": pending,
            "active": active,
            "amount_recovered": round(recovered, 2)
        },
        "categories": categories,
        "districts": district_stats
    }

# Serve static files from 'public' directory
public_dir = os.path.join(os.path.dirname(__file__), "public")
if not os.path.exists(public_dir):
    os.makedirs(public_dir)

app.mount("/", StaticFiles(directory=public_dir, html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    # Initialize database settings
    database.init_db()
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)
