import os
import json
import uuid
import datetime
from threading import Lock

DB_DIR = os.path.join(os.path.dirname(__file__), "data")
DB_FILE = os.path.join(DB_DIR, "complaints.json")
db_lock = Lock()

def init_db():
    """Initializes the data folder and seeds default mock complaints if empty."""
    with db_lock:
        if not os.path.exists(DB_DIR):
            os.makedirs(DB_DIR)
        
        needs_seeding = False
        if not os.path.exists(DB_FILE):
            needs_seeding = True
        else:
            try:
                with open(DB_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if not data:
                        needs_seeding = True
            except Exception:
                needs_seeding = True
                
        if needs_seeding:
            # Seed 4 realistic complaints in various UP districts
            seed_data = [
                {
                    "id": str(uuid.uuid4()),
                    "ref_id": "UP-CYBER-2026-1042",
                    "name": "Amit Sharma",
                    "address": "Flat 402, Sector 15A, Noida",
                    "mobile": "9876543210",
                    "email": "amit.sharma@gmail.com",
                    "district": "Gautam Buddha Nagar (Noida)",
                    "category": "Financial Fraud",
                    "amount": 45000.00,
                    "date_time": "2026-07-15T14:30",
                    "description": "I received an SMS claiming my electricity bill was unpaid and my power would be disconnected tonight. The SMS had a link to download an APK file called 'UP_Power_QuickSupport.apk'. After downloading and installing it, I filled in my credit card details. Within 10 minutes, I received three OTP messages and INR 45,000 was debited in three transactions of 15,000 each. The amount went to a UPI handle: electricitypay@ybl.",
                    "suspect_details": "SMS Sender: +91-90011-22334, UPI: electricitypay@ybl, App: UP_Power_QuickSupport.apk",
                    "status": "Investigation Active",
                    "remarks": [
                        {"date": "2026-07-16T10:00:00Z", "text": "Complaint lodged successfully. Automatically marked as Financial Fraud."},
                        {"date": "2026-07-16T14:15:00Z", "text": "Assigned to Noida Cyber Cell. Sent Section 91 CrPC notice to bank for UPI freeze."}
                    ],
                    "urgency": "High",
                    "ai_analysis": {
                        "category": "Financial Fraud",
                        "urgency": "High",
                        "entities": {
                            "phones": ["+91-90011-22334"],
                            "bank_accounts": [],
                            "upis": ["electricitypay@ybl"],
                            "urls": []
                        },
                        "safety_steps_citizen": [
                            "Immediately call 1930 National Cyber Crime helpline to block the transaction.",
                            "Contact your bank card division to temporarily block your credit card and report unauthorized charge.",
                            "Uninstall the APK file ('UP_Power_QuickSupport.apk') from your device and run an antivirus scan.",
                            "Change all your digital banking passwords immediately."
                        ],
                        "investigation_steps_police": [
                            "Send immediate transaction freeze request to PhonePe / Yes Bank (ybl UPI node).",
                            "Request nodal agency trace for the mobile number +91-90011-22334.",
                            "Extract APK file from victim's phone for sandbox analysis and command-and-control server IP retrieval."
                        ]
                    },
                    "created_at": "2026-07-16T09:45:00Z"
                },
                {
                    "id": str(uuid.uuid4()),
                    "ref_id": "UP-CYBER-2026-1043",
                    "name": "Priyanka Mishra",
                    "address": "45/A, Hazratganj, Lucknow",
                    "mobile": "8765432109",
                    "email": "priyanka.mishra2026@yahoo.com",
                    "district": "Lucknow",
                    "category": "Social Media Hijacking",
                    "amount": None,
                    "date_time": "2026-07-17T09:15",
                    "description": "My Instagram account (@priyanka_mishra_lko) was hacked yesterday. I clicked on a link received from my friend's hacked profile claiming I won a giveaway. After entering my details, I was locked out. The hacker has changed my linked recovery email to 'xyz123@protonmail.com' and recovery phone number. Now the hacker is uploading scam stories requesting money from my followers. Two of my friends have already sent INR 5,000 each thinking it was me.",
                    "suspect_details": "Phishing Link: www.instagram-giveaway-winner.claims/login, Hacker Recovery Email: xyz123@protonmail.com",
                    "status": "Under Review",
                    "remarks": [
                        {"date": "2026-07-17T11:00:00Z", "text": "Complaint registered. Awaiting manual assignment to Lucknow Cyber Cell."}
                    ],
                    "urgency": "Medium",
                    "ai_analysis": {
                        "category": "Social Media Hijacking",
                        "urgency": "Medium",
                        "entities": {
                            "phones": [],
                            "bank_accounts": [],
                            "upis": [],
                            "urls": ["www.instagram-giveaway-winner.claims/login"]
                        },
                        "safety_steps_citizen": [
                            "Submit an account compromise report directly to Instagram support using their secure portal.",
                            "Inform friends and family via other platforms to not transfer any money requested in your name.",
                            "If you used the same password on other accounts (email, banking), change them immediately."
                        ],
                        "investigation_steps_police": [
                            "Draft notice to Meta (Instagram Nodal Officer) requesting preservation of access logs, IP logs, and registration details for @priyanka_mishra_lko.",
                            "Request domain registrar (via WHOIS lookup) to suspend the phishing domain: instagram-giveaway-winner.claims."
                        ]
                    },
                    "created_at": "2026-07-17T10:45:00Z"
                },
                {
                    "id": str(uuid.uuid4()),
                    "ref_id": "UP-CYBER-2026-1044",
                    "name": "Rajesh Yadav",
                    "address": "Village Chauraha, near Station, Kanpur Nagar",
                    "mobile": "7654321098",
                    "email": "rajesh.yadav@rediffmail.com",
                    "district": "Kanpur Nagar",
                    "category": "Identity Theft",
                    "amount": None,
                    "date_time": "2026-07-10T11:00",
                    "description": "Someone has opened a fake Airtel SIM card using my Aadhaar Card details without my consent. I discovered this when I received billing alerts for a number I do not own (+91-99887-76655). I suspect my Aadhaar photocopy was leaked when I submitted it at a local mobile recharge shop last month.",
                    "suspect_details": "Aadhaar Number: XXXX-XXXX-4567, Fraudulent SIM Number: +91-99887-76655",
                    "status": "Pending",
                    "remarks": [
                        {"date": "2026-07-18T12:00:00Z", "text": "Complaint lodged by citizen. Review pending."}
                    ],
                    "urgency": "Medium",
                    "ai_analysis": {
                        "category": "Identity Theft",
                        "urgency": "Medium",
                        "entities": {
                            "phones": ["+91-99887-76655"],
                            "bank_accounts": [],
                            "upis": [],
                            "urls": []
                        },
                        "safety_steps_citizen": [
                            "Check your Aadhaar authentication history on UIDAI portal to verify unauthorized usage.",
                            "Lock your Aadhaar biometrics using the UIDAI website or mAadhaar app to prevent further misuse.",
                            "Submit a complaint with Airtel customer care to immediately block the fraudulent SIM card +91-99887-76655."
                        ],
                        "investigation_steps_police": [
                            "Issue notice to Airtel Nodal Officer to retrieve registration form, CAF (Customer Application Form), photos, and live activation logs of SIM number +91-99887-76655.",
                            "Verify recharge shop logs where Aadhaar copy was submitted."
                        ]
                    },
                    "created_at": "2026-07-18T11:55:00Z"
                },
                {
                    "id": str(uuid.uuid4()),
                    "ref_id": "UP-CYBER-2026-1045",
                    "name": "Manish Gupta",
                    "address": "Kedar Ghat, Varanasi",
                    "mobile": "6543210987",
                    "email": "manish.gupta@outlook.com",
                    "district": "Varanasi",
                    "category": "Financial Fraud",
                    "amount": 120000.00,
                    "date_time": "2026-07-14T17:00",
                    "description": "I fell victim to a customer care scam. I searched for 'SBI Credit Card customer helpline' on Google and called the number displayed in sponsored ads (+91-91234-56789). The person on the call posed as an SBI officer and said my card was locked. He asked me to share card details and dynamic PIN (OTP) for verification. Trusting him, I shared the OTP. Immediately, INR 1,20,000 was debited and credited to a bank account in ICICI Bank (A/C: 987612345600, IFSC: ICIC0001234).",
                    "suspect_details": "SBI Card Fraud helpline: +91-91234-56789, ICICI Bank account: 987612345600, IFSC: ICIC0001234",
                    "status": "Closed/Resolved",
                    "remarks": [
                        {"date": "2026-07-15T09:00:00Z", "text": "Complaint lodged. High priority assigned."},
                        {"date": "2026-07-15T15:00:00Z", "text": "Varanasi Cyber Cell contacted ICICI bank and froze the target account. Total INR 1,18,000 successfully locked."},
                        {"date": "2026-07-18T10:00:00Z", "text": "Amount returned to victim bank account. Case resolved and closed."}
                    ],
                    "urgency": "High",
                    "ai_analysis": {
                        "category": "Financial Fraud",
                        "urgency": "High",
                        "entities": {
                            "phones": ["+91-91234-56789"],
                            "bank_accounts": ["987612345600"],
                            "upis": [],
                            "urls": []
                        },
                        "safety_steps_citizen": [
                            "Report the incident immediately to 1930 for golden-hour transaction lock.",
                            "Contact SBI customer care and submit a written dispute form for the card transaction.",
                            "Never search for customer support numbers on search engine ads. Always check the official website of the company/bank."
                        ],
                        "investigation_steps_police": [
                            "Send urgent freeze directive under Sec 102 BNSS to ICICI Bank Nodal Officer for account 987612345600.",
                            "Request Google India Nodal Officer for account details and payment source of the malicious ad hosting the fraud phone number."
                        ]
                    },
                    "created_at": "2026-07-15T08:30:00Z"
                }
            ]
            with open(DB_FILE, "w", encoding="utf-8") as f:
                json.dump(seed_data, f, indent=4)

def load_complaints():
    """Loads and returns all complaints from database."""
    init_db()
    with db_lock:
        try:
            with open(DB_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return []

def save_complaints(complaints):
    """Saves complaints list to database."""
    init_db()
    with db_lock:
        try:
            with open(DB_FILE, "w", encoding="utf-8") as f:
                json.dump(complaints, f, indent=4)
            return True
        except Exception:
            return False

def add_complaint(complaint_data):
    """Generates identifiers, sets initial status/remarks and saves a new complaint."""
    complaints = load_complaints()
    
    # Generate unique ref ID
    # Format: UP-CYBER-2026-XXXX
    next_num = 1046
    for c in complaints:
        ref = c.get("ref_id", "")
        if ref.startswith("UP-CYBER-2026-"):
            try:
                num = int(ref.replace("UP-CYBER-2026-", ""))
                if num >= next_num:
                    next_num = num + 1
            except ValueError:
                pass
                
    ref_id = f"UP-CYBER-2026-{next_num}"
    new_complaint = {
        "id": str(uuid.uuid4()),
        "ref_id": ref_id,
        "name": complaint_data.get("name", "Anonymous"),
        "address": complaint_data.get("address", ""),
        "mobile": complaint_data.get("mobile", ""),
        "email": complaint_data.get("email", ""),
        "district": complaint_data.get("district", "Unknown"),
        "category": complaint_data.get("category", "Other"),
        "amount": complaint_data.get("amount"),
        "date_time": complaint_data.get("date_time", ""),
        "description": complaint_data.get("description", ""),
        "suspect_details": complaint_data.get("suspect_details", ""),
        "status": "Pending",
        "remarks": [
            {
                "date": datetime.datetime.utcnow().isoformat() + "Z",
                "text": "Complaint registered successfully. Awaiting police review."
            }
        ],
        "urgency": complaint_data.get("urgency", "Medium"),
        "ai_analysis": complaint_data.get("ai_analysis", {}),
        "created_at": datetime.datetime.utcnow().isoformat() + "Z"
    }
    
    complaints.append(new_complaint)
    if save_complaints(complaints):
        return new_complaint
    return None

def update_complaint_status(complaint_id, status, remarks_text, urgency=None):
    """Updates the status and appends a remark to a specific complaint."""
    complaints = load_complaints()
    for c in complaints:
        if c["id"] == complaint_id or c["ref_id"] == complaint_id:
            c["status"] = status
            if urgency:
                c["urgency"] = urgency
            if remarks_text:
                c["remarks"].append({
                    "date": datetime.datetime.utcnow().isoformat() + "Z",
                    "text": remarks_text
                })
            if save_complaints(complaints):
                return c
    return None
