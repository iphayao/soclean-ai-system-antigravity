-- Enable the pgvector extension to support embedding vectors
CREATE EXTENSION IF NOT EXISTS vector;

-- Drop tables if they exist to start fresh
DROP TABLE IF EXISTS approvals CASCADE;
DROP TABLE IF EXISTS content_items CASCADE;
DROP TABLE IF EXISTS campaigns CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS brands CASCADE;
DROP TABLE IF EXISTS agent_run_steps CASCADE;
DROP TABLE IF EXISTS agent_runs CASCADE;
DROP TABLE IF EXISTS llm_usage_logs CASCADE;
DROP TABLE IF EXISTS prompt_versions CASCADE;

-- Brands Table
CREATE TABLE brands (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    tone_of_voice TEXT NOT NULL,
    target_audience TEXT NOT NULL,
    core_values TEXT[] NOT NULL,
    brand_guidelines TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Products Table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    brand_id INTEGER REFERENCES brands(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    key_benefits TEXT[] NOT NULL,
    target_demographics VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Campaigns Table
CREATE TABLE campaigns (
    id SERIAL PRIMARY KEY,
    brand_id INTEGER REFERENCES brands(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    objective TEXT NOT NULL,
    start_date DATE,
    end_date DATE,
    status VARCHAR(50) DEFAULT 'Draft', -- Draft, Active, Completed, Paused
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Content Items Table
CREATE TABLE content_items (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    body_content TEXT NOT NULL,
    platform VARCHAR(50) NOT NULL, -- Blog, Twitter, Instagram, LinkedIn
    status VARCHAR(50) DEFAULT 'Draft', -- Draft, Pending Approval, Approved, Rejected
    embedding vector(1536), -- Vector embeddings (OpenAI standard length 1536)
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Approvals Table
CREATE TABLE approvals (
    id SERIAL PRIMARY KEY,
    content_item_id INTEGER REFERENCES content_items(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL, -- Approved, Rejected
    reviewer_feedback TEXT,
    reviewed_by VARCHAR(255) DEFAULT 'System Admin',
    reviewed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert Seed Data for SoClean Brand
INSERT INTO brands (name, tone_of_voice, target_audience, core_values, brand_guidelines) VALUES (
    'SoClean',
    'Friendly, eco-conscious, transparent, expert yet accessible, and encouraging sustainability without preachy or guilt-inducing language.',
    'Eco-minded homeowners, parents seeking safe and non-toxic cleaning options, and environmentally conscious millennials and Gen-Z consumers.',
    ARRAY['Sustainability', 'Transparency', 'Efficacy', 'Health & Safety'],
    'Always highlight plant-based ingredients and zero-waste packaging. Avoid greenwashing buzzwords (e.g., "chemical-free")—instead, explain the science simply. Keep the focus on circularity and small everyday improvements.'
);

-- Insert Seed Products for SoClean (assuming brand_id = 1)
INSERT INTO products (brand_id, name, description, key_benefits, target_demographics) VALUES 
(
    1,
    'SoClean All-Purpose Cleaner Spray',
    'A plant-derived, biodegradable spray that cuts through grease and grime on all sealed surfaces without harsh residues or artificial fragrances.',
    ARRAY['Biodegradable formula', 'Tough on kitchen grease', 'Refillable amber glass bottle included', 'Scented with organic sweet orange essential oil'],
    'Busy parents and pet-owners looking for quick, non-toxic daily cleanup'
),
(
    1,
    'SoClean Laundry Detergent Sheets',
    'Concentrated, plastic-free laundry sheets that dissolve completely in any water temperature. Highly space-saving and pre-measured.',
    ARRAY['Zero plastic waste packaging', 'Hypoallergenic and dye-free', 'Ultra-lightweight for storage & travel', 'Compatible with HE washing machines'],
    'Apartment dwellers, frequent travelers, and zero-waste lifestyle advocates'
),
(
    1,
    'SoClean Eco Dish Soap',
    'High-foaming, tough-on-grease liquid dishwashing soap made from saponified coconut oil. Gentle on skin and fully biodegradable.',
    ARRAY['Gentle on sensitive hands', 'Coconut-derived surfactant agents', '100% post-consumer recycled bottle', 'Free of synthetic sulfates and phthalates'],
    'Environmentally conscious consumers with sensitive skin'
);

-- Insert Seed Campaigns for SoClean (assuming brand_id = 1)
INSERT INTO campaigns (brand_id, name, description, objective, start_date, end_date, status) VALUES
(
    1,
    'Zero-Waste Laundry Revolution',
    'A marketing initiative highlighting the convenience, space savings, and dramatic plastic reduction of swapping bulky liquid jugs for dry laundry sheets.',
    'Drive adoption of SoClean Laundry Sheets, targeting eco-conscious consumers on social media and eco blogs.',
    '2026-06-01',
    '2026-08-31',
    'Active'
),
(
    1,
    'Clean Home, Clean Planet Starter Kit',
    'A promotional campaign designed to introduce the all-in-one SoClean Starter Kit, which bundles the cleaner spray, dish soap, and laundry sheets.',
    'Increase cross-product sales and showcase how easy it is to switch a household to green cleaning products.',
    '2026-09-01',
    '2026-10-31',
    'Draft'
);

-- Insert Seed Content Items
-- Content Item 1 (Pending Approval)
INSERT INTO content_items (campaign_id, title, body_content, platform, status, embedding) VALUES (
    1,
    'How to Ditch Plastic in the Laundry Room: A 3-Step Guide',
    'Did you know that over 700 million plastic laundry jugs end up in landfills and oceans every year? Transitioning to laundry detergent sheets is one of the easiest ways to start your zero-waste journey. In this post, we break down: 1) The hidden cost of shipping water, 2) How sheet detergent works, and 3) Why your clothes will be just as clean (and your shelves way less cluttered!). Ready to make the swap? Check out SoClean Laundry Sheets today.',
    'Blog',
    'Pending Approval',
    -- Mock 1536-dimensional float vector filled with 0s (for database skeleton verification)
    array_fill(0.0::float, ARRAY[1536])::vector
);

-- Content Item 2 (Approved, has history in approvals)
INSERT INTO content_items (campaign_id, title, body_content, platform, status, embedding) VALUES (
    1,
    'Laundry Sheet Social Post',
    'Say goodbye to bulky plastic jugs. 🌿 Our laundry detergent sheets dissolve completely, packaging and all. Compact, clean, and zero-waste! #ZeroWaste #CleanLiving #LaundrySheets',
    'Twitter',
    'Approved',
    array_fill(0.0::float, ARRAY[1536])::vector
);

-- Content Item 3 (Draft)
INSERT INTO content_items (campaign_id, title, body_content, platform, status, embedding) VALUES (
    2,
    'Sparkling Kitchen, Safe Planet',
    'A sparkling clean kitchen shouldn''t come at the cost of the planet. 🌎 Our plant-based formula cuts through grease on pots, pans, and plates, while being 100% biodegradable and gentle on your skin. Refillable, circular, and clean.',
    'Instagram',
    'Draft',
    array_fill(0.0::float, ARRAY[1536])::vector
);

-- Insert Approval History
INSERT INTO approvals (content_item_id, status, reviewer_feedback, reviewed_by, reviewed_at) VALUES (
    2,
    'Approved',
    'Captures the zero-waste tone perfectly. Emoticons and hashtags look clean. Good to publish!',
    'Senior Content Lead',
    '2026-06-02 10:30:00+00'
);

-- Agent Runs Table
CREATE TABLE agent_runs (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'Running', -- Running, Completed, Failed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Agent Run Steps Table
CREATE TABLE agent_run_steps (
    id SERIAL PRIMARY KEY,
    run_id INTEGER REFERENCES agent_runs(id) ON DELETE CASCADE,
    node_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'Completed', -- Completed, Failed
    inputs TEXT,
    outputs TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- LLM Usage Logs Table
CREATE TABLE llm_usage_logs (
    id SERIAL PRIMARY KEY,
    run_id INTEGER REFERENCES agent_runs(id) ON DELETE SET NULL,
    model_name VARCHAR(255) NOT NULL,
    prompt_tokens INTEGER DEFAULT 0,
    completion_tokens INTEGER DEFAULT 0,
    total_tokens INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Prompt Versions Table
CREATE TABLE prompt_versions (
    id SERIAL PRIMARY KEY,
    agent_name VARCHAR(255) NOT NULL,
    version INTEGER DEFAULT 1,
    prompt_template TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


