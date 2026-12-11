import { sql } from 'drizzle-orm';
import { check, integer, pgTable, serial, text, uniqueIndex } from 'drizzle-orm/pg-core';

// Property names are snake_case on purpose: rows are returned to the frontend as-is,
// and it expects the same field names the original SQLite tables used.

export const adminCredentials = pgTable(
  'admin_credentials',
  {
    id: integer('id').primaryKey(),
    password_hash: text('password_hash').notNull(),
    created_at: text('created_at').notNull(),
  },
  (t) => [check('admin_credentials_singleton', sql`${t.id} = 1`)]
);

// Server-only secrets (e.g. the admin session signing key). Never exposed through the API.
export const appSecrets = pgTable('app_secrets', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const appointments = pgTable(
  'appointments',
  {
    id: serial('id').primaryKey(),
    reference_number: text('reference_number').notNull().unique(),
    patient_name: text('patient_name').notNull(),
    age: integer('age').notNull(),
    gender: text('gender').notNull().default(''),
    mobile: text('mobile').notNull(),
    email: text('email').notNull().default(''),
    reason: text('reason').notNull(),
    appointment_date: text('appointment_date').notNull(),
    time_slot: text('time_slot').notNull(),
    message: text('message').notNull().default(''),
    status: text('status').notNull().default('Pending'),
    patient_request: text('patient_request').notNull().default(''),
    is_demo: integer('is_demo').notNull().default(0),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('idx_active_appointment_slot')
      .on(t.appointment_date, t.time_slot)
      .where(sql`${t.status} <> 'Cancelled'`),
  ]
);

export const enquiries = pgTable('enquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  mobile: text('mobile').notNull(),
  email: text('email').notNull().default(''),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('New'),
  admin_reply: text('admin_reply').notNull().default(''),
  is_demo: integer('is_demo').notNull().default(0),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  illustration_key: text('illustration_key').notNull(),
  active: integer('active').notNull().default(1),
  sort_order: integer('sort_order').notNull().default(0),
});

export const faqs = pgTable('faqs', {
  id: serial('id').primaryKey(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  sort_order: integer('sort_order').notNull().default(0),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  patient_name: text('patient_name').notNull(),
  consultation_type: text('consultation_type').notNull(),
  comment: text('comment').notNull(),
  rating: integer('rating').notNull().default(5),
  published: integer('published').notNull().default(1),
  created_at: text('created_at').notNull(),
});

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  active: integer('active').notNull().default(1),
  created_at: text('created_at').notNull(),
});

export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
