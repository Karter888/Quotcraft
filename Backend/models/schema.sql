-- Drop tables in the correct order to avoid foreign key constraints issues
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS quotations;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS businesses;

-- Create the businesses table first
CREATE TABLE businesses (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
name VARCHAR(255) NOT NULL UNIQUE,
address VARCHAR(255),
phone_number VARCHAR(255),
email VARCHAR(255),
logo_url VARCHAR(255),
template_settings JSONB DEFAULT '{}',
default_tax_rules JSONB DEFAULT '[]',
default_payment_terms TEXT,
default_currency VARCHAR(255) DEFAULT 'ZMW',
created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create the users table, with a foreign key to businesses
CREATE TABLE users (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
first_name VARCHAR(255) NOT NULL,
last_name VARCHAR(255) NOT NULL,
email VARCHAR(255) NOT NULL UNIQUE,
password VARCHAR(255) NOT NULL,
role VARCHAR(255) DEFAULT 'Employee' CHECK (role IN ('Admin', 'Employee')),
is_2fa_enabled BOOLEAN DEFAULT FALSE,
business_id UUID REFERENCES businesses(id),
created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create the quotations table, with foreign keys to businesses and users
CREATE TABLE quotations (
id VARCHAR(255) PRIMARY KEY,
business_id UUID REFERENCES businesses(business_id),
user_id UUID REFERENCES users(id),
receiver_company VARCHAR(255) NOT NULL,
date_created TIMESTAMPTZ DEFAULT NOW(),
expiration_date TIMESTAMPTZ NOT NULL,
items JSONB DEFAULT '[]',
total_amount DECIMAL(10, 2) DEFAULT 0.00,
status VARCHAR(255) DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent', 'Accepted', 'Rejected')),
notes TEXT,
created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create the invoices table, with foreign keys to all other tables
CREATE TABLE invoices (
id VARCHAR(255) PRIMARY KEY,
quotation_id VARCHAR(255) REFERENCES quotations(id),
business_id UUID REFERENCES businesses(business_id),
user_id UUID REFERENCES users(id),
receiver_company VARCHAR(255) NOT NULL,
date_created TIMESTAMPTZ DEFAULT NOW(),
due_date TIMESTAMPTZ NOT NULL,
items JSONB DEFAULT '[]',
total_amount DECIMAL(10, 2) DEFAULT 0.00,
status VARCHAR(255) DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent', 'Paid', 'Overdue', 'Canceled')),
notes TEXT,
created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW()
);