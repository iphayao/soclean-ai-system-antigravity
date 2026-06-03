from typing import List, Dict, Any

# Medical/Safety banned claims (Deduct 30 points)
BANNED_MEDICAL_CLAIMS = [
    "ฆ่าเชื้อโรค",
    "medical grade",
    "antibacterial",
    "hypoallergenic"
]

# Absolute banned claims (Deduct 20 points)
BANNED_ABSOLUTE_CLAIMS = [
    "ไร้ฝุ่น 100%",
    "ไม่ก่อภูมิแพ้",
    "ปลอดภัยที่สุด"
]

# Combine all banned words
BANNED_CLAIMS = BANNED_MEDICAL_CLAIMS + BANNED_ABSOLUTE_CLAIMS

# Replacement maps
REPLACEMENT_MAP = {
    "ไร้ฝุ่น 100%": "ฝุ่นน้อย / ไม่ฟุ้งง่าย",
    "ไม่ก่อภูมิแพ้": "เหมาะสำหรับใช้ในชีวิตประจำวัน",
    "ฆ่าเชื้อโรค": "remove claim",
    "ปลอดภัยที่สุด": "สะอาด น่าใช้",
    "medical grade": "remove claim",
    "antibacterial": "remove claim",
    "hypoallergenic": "remove claim"
}

def detect_claim_risks(text: str) -> List[str]:
    """
    Scans the text for any case-insensitive banned safety, medical, or absolute claims.
    """
    text_lower = text.lower()
    detected = []
    
    for claim in BANNED_CLAIMS:
        if claim.lower() in text_lower:
            detected.append(claim)
            
    return detected

def suggest_replacements(text: str) -> Dict[str, str]:
    """
    Finds banned claims inside text and maps them to their preferred safe replacements.
    """
    detected = detect_claim_risks(text)
    suggestions = {}
    for item in detected:
        # Match case-insensitive key in map
        for key, val in REPLACEMENT_MAP.items():
            if key.lower() == item.lower():
                suggestions[key] = val
                break
    return suggestions

def calculate_review_score(content: Dict[str, Any]) -> int:
    """
    Calculates compliance score (starting from 100).
    Deducts points based on rules:
    - Banned medical/safety claim: -30
    - Unsupported absolute claim: -20
    - Missing CTA: -10
    - Missing product fact: -10
    - Weak quality placeholder: -10
    """
    score = 100
    text = content.get("body_content", "") or ""
    text_lower = text.lower()

    # 1. Deduct for medical/safety claims
    has_medical = any(claim.lower() in text_lower for claim in BANNED_MEDICAL_CLAIMS)
    if has_medical:
        score -= 30

    # 2. Deduct for absolute claims
    has_absolute = any(claim.lower() in text_lower for claim in BANNED_ABSOLUTE_CLAIMS)
    if has_absolute:
        score -= 20

    # 3. Deduct for missing CTA
    has_cta = False
    # Check if raw CTA parameter was passed
    if "cta" in content and content["cta"]:
        has_cta = True
    elif "cta:" in text_lower:
        parts = text_lower.split("cta:")
        if len(parts) > 1 and parts[1].strip() and not parts[1].strip().startswith("hashtags:"):
            has_cta = True
    # Look for common CTA verbs in Thai
    elif any(cta_verb in text for cta_verb in ["สั่ง", "ซื้อ", "คลิก", "สอบถาม", "แชท"]):
        has_cta = True

    if not has_cta:
        score -= 10

    # 4. Deduct for missing product facts
    product_facts = ["หนา 2 ชั้น", "180 แผ่น", "5 แพ็ค", "ยกลัง", "50 แพ็ค"]
    has_fact = any(fact in text for fact in product_facts)
    if not has_fact:
        score -= 10

    # 5. Deduct for weak quality placeholders
    weak_placeholders = ["คุณภาพดี", "ทิชชูดี", "ของดี", "กระดาษทิชชูทั่วไป"]
    has_weak = any(wp in text for wp in weak_placeholders)
    if has_weak:
        score -= 10

    # Ensure score doesn't go below 0
    return max(0, score)

def map_score_to_status(score: int) -> str:
    """
    Maps compliance score to reviewing status:
    90-100 = ready_to_approve
    75-89 = minor_revision_suggested
    60-74 = revision_required
    0-59 = reject
    """
    if score >= 90:
        return "ready_to_approve"
    elif score >= 75:
        return "minor_revision_suggested"
    elif score >= 60:
        return "revision_required"
    else:
        return "reject"
