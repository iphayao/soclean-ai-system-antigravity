# LangGraph AI Agent Workflows

This document describes the orchestration of the AI marketing agents using LangGraph in the SoClean content engine.

---

## 🎭 Agent Nodes & Tasks

The AI workflow operates as an agentic factory with 8 nodes running sequentially and conditionally:

```mermaid
graph TD
    START --> load_brand_memory[1. Load Brand Memory]
    load_brand_memory --> gen_insights[2. Generate Customer Insights]
    gen_insights --> gen_strategy[3. Generate Content Strategy]
    gen_strategy --> gen_plan[4. Generate Campaign Plan]
    gen_plan --> gen_content[5. Generate Copy Content]
    gen_content --> gen_visual[6. Generate Visual Briefs]
    gen_visual --> review_content[7. Review Content Node]
    
    review_content -- "Banned Claims / Revision" --> gen_content
    review_content -- "Approved / Max Retries" --> save_content[8. Save Content Node]
    save_content --> END
```

### 1. `load_brand_memory`
- **Role**: Context loader.
- **Task**: Pulls brand metadata (voice, target demographic, product features, and guidelines) from Postgres and populates state contexts.

### 2. `generate_customer_insights`
- **Role**: Campaign Planner.
- **Task**: Performs segmentation modeling of the target audience and shapes demographical insights.

### 3. `generate_content_strategy`
- **Role**: Content Strategist.
- **Task**: Establishes high-level messaging directives, topics, and platforms.

### 4. `generate_campaign_plan`
- **Role**: Campaign Planner.
- **Task**: Creates the publication outline detailing angles and hooks across platforms (TikTok, Facebook, LINE).

### 5. `generate_content`
- **Role**: Copywriter.
- **Task**: Writes localized Thai copy targeting hooks, body descriptions, call-to-actions, and hashtags. If receiving feedback from the reviewer, it rewrites drafts to remove risks.

### 6. `generate_visual_briefs`
- **Role**: Art Director / Visual Planner.
- **Task**: Designs graphic briefs or video assets metadata instructions matching each copywriting copy.

### 7. `review_content`
- **Role**: Editor & Compliance Auditor.
- **Task**: Evaluates drafted copy. Consists of a two-stage check:
  1. **Deterministic Claims Engine**: Scans text for banned medical, safety, or absolute assertions.
  2. **LLM Auditor**: Evaluates formatting, calls to action, fact inclusion, and general quality.
- **Conditional Routing**: If banned claims are found, the workflow triggers a conditional edge directing back to the Copywriter (`generate_content`) up to **2 retries**.

### 8. `save_content`
- **Role**: Database Sync.
- **Task**: Commits final generated platform drafts to PostgreSQL in `Pending Approval` status.

---

## 🚫 Claim Audit & Replacements

To comply with consumer protection guidelines, the deterministic review engine monitors and suggests safe alternatives for risky assertions:

| ❌ Banned Claim | 🛡️ Recommended Replacement | Severity | Deducted Score |
| :--- | :--- | :--- | :--- |
| **ไร้ฝุ่น 100%** | ฝุ่นน้อย / ไม่ฟุ้งง่าย | Absolute Claim | -20 Points |
| **ไม่ก่อภูมิแพ้** | เหมาะสำหรับใช้ในชีวิตประจำวัน | Absolute Claim | -20 Points |
| **ปลอดภัยที่สุด** | สะอาด น่าใช้ | Absolute Claim | -20 Points |
| **ฆ่าเชื้อโรค** | *Remove Claim* | Medical Claim | -30 Points |
| **medical grade** | *Remove Claim* | Medical Claim | -30 Points |
| **antibacterial** | *Remove Claim* | Medical Claim | -30 Points |
| **hypoallergenic** | *Remove Claim* | Medical Claim | -30 Points |

### Compliance Scoring Metrics:
- **Baseline**: 100 Points
- **Medical Claim Violation**: -30 Points
- **Absolute Claim Violation**: -20 Points
- **Missing Call to Action (CTA)**: -10 Points
- **Missing Product Fact**: -10 Points
- **Weak Placeholder Adjective**: -10 Points

*Resulting score maps directly to status boundaries (`ready_to_approve` (>=90) ➔ `minor_revision_suggested` (75-89) ➔ `revision_required` (60-74) ➔ `reject` (<60)).*
